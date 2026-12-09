"""Main controller: wires camera -> gaze -> gestures/dwell -> actions, plus all panels.

Threads:
  * TrackerThread: camera + MediaPipe (blocking I/O and ~10 ms inference per frame)
  * ChromeBridge / UiaTargets: element discovery, each in its own thread
  * AI / TTS / STT / emergency: short-lived worker threads
  * GUI thread (here): all state changes and painting. Worker results are marshalled
    back with a Qt signal, because touching Qt objects from other threads crashes.
"""
from __future__ import annotations

import math
import sys
import threading
import time
from typing import Callable

import numpy as np
from PyQt6.QtCore import QObject, QThread, QTimer, pyqtSignal
from PyQt6.QtGui import QAction, QColor, QIcon, QPainter, QPixmap
from PyQt6.QtWidgets import QApplication, QMenu, QSystemTrayIcon

from . import emergency
from .bridge import ChromeBridge
from .calibration import Calibration, hold_offset, nine_points, robust_samples
from .config import Settings, data_dir
from .filters import Median2D, OneEuro2D
from .personal import CAL_PER_DOT, PersonalHead
from .reading import ReadingScroller
from .lowlight import LowLight
from .recal import OnlineCorrection, cal_fingerprint
from .fixation import FixationFilter
from .headpointer import HeadPointer
from .zoom import zoom_layout
from .gestures import FaceClick, Frame, Gestures, Mode
from .metrics import Metrics
from .overlay import Item, Overlay, Panel
from .predict import Predictor
from .intent import AMOUNT_FIELD, Context, IntentModel, pick
from .profile import Profile, measure
from .safety import FaceGuard, RiskScorer
from .snapping import DwellEvent, DwellSelector, Target, snap
from .speech import Listener, Speaker
from .uia_targets import UiaTargets

PHRASES = ["I'm in pain", "Water please", "Call the nurse", "Yes", "No", "Thank you",
           "I need the toilet", "Please turn me", "I'm too hot", "I'm too cold", "Wait a moment", "I love you"]
UNDO_LABELS = ("Close", "Back", "Cancel", "⌫")
KB_SLOW, KB_SLOW_STEP, KB_SLOW_MAX = 1.6, 0.5, 3.0   # letter-prior dwell factors (see open_keyboard)
KEY_ROWS = ["abcdefg", "hijklmn", "opqrstu", "vwxyz'?"]
# Two-step keyboard (setting kb_layout = "groups"): letters grouped by English frequency
KEY_GROUPS = ["etaoi", "nshrd", "lcumw", "fgypb", "vkjxq", "z'?"]  # alphabetical: easier to scan than QWERTY for new users


class TrackerThread(QThread):
    sample = pyqtSignal(object)   # GazeFeatures | None
    failed = pyqtSignal(str)

    def __init__(self, camera_index: int, appearance: bool = True) -> None:
        super().__init__()
        self.camera_index = camera_index
        self.appearance = appearance
        self.fps = 5
        self._running = True

    def run(self) -> None:
        from .tracker import Tracker
        try:
            tr = Tracker(self.camera_index, self.appearance)
        except Exception as e:
            self.failed.emit(str(e))
            return
        fails = 0
        while self._running:
            t0 = time.monotonic()
            try:
                f = tr.read()
                fails = 0
            except Exception as e:  # noqa: BLE001
                # Watchdog (docs/IMPROVEMENTS.md #18): an exception here used to end the
                # thread, and with it all control until someone restarted the app.
                # Reopen the camera and models instead, backing off up to 5 s.
                fails += 1
                print(f"tracker error, restarting ({fails}): {e}", file=sys.stderr)
                self.sample.emit(None)
                try:
                    tr.close()
                except Exception:  # noqa: BLE001
                    pass
                time.sleep(min(5.0, 0.5 * fails))
                try:
                    tr = Tracker(self.camera_index, self.appearance)
                except Exception as e2:  # noqa: BLE001
                    print(f"tracker restart failed: {e2}", file=sys.stderr)
                continue
            self.sample.emit(f)
            # Tiered tracking: in sleep we only need "is someone looking?", so 5 fps
            # cuts CPU (and battery) ~6x versus the 30 fps used for control.
            time.sleep(max(0.0, 1.0 / self.fps - (time.monotonic() - t0)))
        tr.close()

    def stop(self) -> None:
        self._running = False


class MouseThread(QThread):
    """Test/demo mode: the mouse pointer stands in for the eyes.

    Lets anyone (judges, teammates, CI) exercise every gesture and menu without a
    webcam or calibration, and is the fallback if lighting kills tracking on demo day.
    Hold F8 = eyes closed (needs pynput). Pushing the pointer against the left/right
    screen edge counts as looking off that edge.
    """
    sample = pyqtSignal(object)
    failed = pyqtSignal(str)

    def __init__(self, w: int, h: int) -> None:
        super().__init__()
        self.w, self.h, self.fps, self._running, self.closed = w, h, 30, True, False
        try:
            from pynput import keyboard

            def on(k, down):
                if k == keyboard.Key.f8:
                    self.closed = down
            keyboard.Listener(on_press=lambda k: on(k, True), on_release=lambda k: on(k, False), daemon=True).start()
        except Exception as e:
            print("[mouse mode] pynput unavailable, blink gestures disabled:", e)

    def run(self) -> None:
        from PyQt6.QtGui import QCursor
        from .tracker import GazeFeatures
        while self._running:
            p = QCursor.pos()
            x = -150.0 if p.x() <= 0 else (self.w + 150.0 if p.x() >= self.w - 1 else float(p.x()))
            self.sample.emit(GazeFeatures(time.monotonic(), x, float(p.y()), 0, 0, 0.5, 0.5, 0.05 if self.closed else 0.3))
            time.sleep(1 / 30)

    def stop(self) -> None:
        self._running = False


class IdentityCal:
    """Calibration stand-in for mouse mode: features already are screen pixels."""
    ear_open = 0.3
    rmse_px = 0.0
    cv_px = 0.0
    mean = np.array([0, 0, 0, 0, 0.5, 0.5])

    def predict(self, f):
        return float(f[0]), float(f[1])


class UiCall(QObject):
    """Run a callable on the GUI thread from any worker thread."""
    call = pyqtSignal(object)

    def __init__(self) -> None:
        super().__init__()
        self.call.connect(lambda fn: fn())


class Controller(QObject):
    def __init__(self, app: QApplication, mouse_mode: bool = False) -> None:
        super().__init__()
        self.app = app
        self.S = Settings.load()
        scr = app.primaryScreen()
        geo = scr.geometry()
        self.W, self.H = geo.width(), geo.height()
        self.scale = scr.devicePixelRatio()
        self.ui = UiCall()
        Overlay.text_scale = 1.3 if self.S.large_text else 1.0
        self.overlay = Overlay(geo)
        self.overlay.high_contrast = self.S.high_contrast
        self.overlay.show()

        from .actions import Actions
        self.act = Actions(self.scale)
        self.speaker = Speaker(self.S.tts_enabled)
        self.listener = Listener(self.S.stt_enabled)
        self.metrics = Metrics(self.S.log_metrics)
        self.predictor = Predictor()
        self.bridge = ChromeBridge(self.S.bridge_port)
        self.bridge.start()
        self.stream = None
        self._stream_cal = False
        if self.S.gaze_stream:
            from .gazestream import GazeStream
            self.stream = GazeStream(self.S.gaze_stream_port, self.S.gaze_stream_origins)
            # runs on the stream's thread: only set flags, the GUI thread acts on them
            self._stream_pause = None
            def cmd(name, p):
                if name == "calibrate":
                    self._stream_cal = True
                elif name == "pause":
                    self._stream_pause = bool(p.get("paused", True))
            self.stream.on_command = cmd
            self.stream.status_fn = lambda: {
                "calibrated": self.cal is not None, "cv_px": round(self.cal.cv_px) if self.cal is not None else None,
                "screen": {"w": self.W, "h": self.H, "dpr": self.scale}}
            self.stream.start()
        self.uia = UiaTargets(self.scale)
        self.uia.start()
        self._ai = None

        self.mouse_mode = mouse_mode
        self.cal = IdentityCal() if mouse_mode else Calibration.load()
        # Silent recalibration (see recal.py): gain + offset learned from confirmed
        # selections, on top of the 9-dot fit. Survives restarts for the same calibration.
        self.recal = OnlineCorrection(self.W, self.H)
        if isinstance(self.cal, Calibration):
            self.recal = OnlineCorrection.load(self.W, self.H, cal_fingerprint(self.cal)) or self.recal
            self.recal.fingerprint = cal_fingerprint(self.cal)
        # Per-user eye-model head on top of recal (see personal.py), same lifetime.
        self.personal = PersonalHead.load(cal_fingerprint(self.cal)) if isinstance(self.cal, Calibration) else PersonalHead()
        self.personal.refit(self.recal)
        self._last_h = None                  # BlazeGaze hidden layer of the last frame
        self._fix_h: list = []               # ... on the frames of the current fixation
        self._last_raw: tuple[float, float] | None = None
        self._fix_pts: list[tuple[float, float]] = []
        self._refresh = None                       # one-dot re-aim in progress (see _refresh_step)
        self._refresh_pose = None
        self._refresh_since = None
        self._refresh_next = 0.0
        self._fix_raw: list[tuple[float, float]] = []   # raw model output on the same frames
        self._head_warn_until = 0.0
        self._head_turn_warn_until = 0.0
        self._nan_frames = 0
        S = self.S
        self.smooth = OneEuro2D(min_cutoff=S.smooth_min_cutoff, beta=S.smooth_beta)
        self.median = Median2D(S.smooth_median_n)
        self.fix = FixationFilter(S.fixation_radius_px, S.fixation_min_s, S.glide_s)
        # Head / hybrid pointer (see headpointer.py). The nose position is lightly
        # smoothed first; the dead zone absorbs what is left of the landmark noise.
        self.head = HeadPointer(self.W, self.H, S.head_dead_zone, S.head_max_px_s, S.head_speed)
        self.nose_smooth = OneEuro2D(min_cutoff=1.5, beta=0.0)
        # Head cursor counts as "resting" (dwell may run) when it stays within 30 px.
        self.head_rest = FixationFilter(30.0, S.fixation_min_s, 0.0)
        self._hybrid_jumped: tuple[float, float] | None = None
        self._zoom_away_since: float | None = None
        # Head pose the guard compares against: starts at the calibration pose and moves
        # a third of the way to the pose of every confirmed selection - a pose the user
        # just selected from works, so the user who settles into a new posture is
        # followed rather than locked out.
        self._pose_ref: tuple | None = None
        self.face_click = FaceClick()
        self._tile_cache: dict[str, tuple] = {}   # screen title -> last AI tiles for it
        self._pose_now: tuple | None = None
        self._pose_t: float | None = None
        self.gest = Gestures(S.timings, self.W, self.H, S.edge_band_frac,
                             S.edge_back, S.edge_scroll, S.edge_emergency)
        self.dwell = DwellSelector(S.dwell_override_s or S.timings.dwell_s, S.timings.action_cooldown_s)
        # 60 px = the profile's default jitter, until a calibration measures this user's.
        self.dwell.spread_px = S.dwell_spread_k * 60.0 if S.dwell_spread_k else None
        self.max_cols = 0
        self.reader = ReadingScroller(self.H)
        self.lowlight = LowLight()
        self.snapped: Target | None = None
        self.confidence = 0.0
        # Target prediction (the core AI): learned routine + flow prior + per-user noise.
        self.intent = IntentModel.load(data_dir() / "intent.json")
        self.intent.use_prior = self.S.intent_prior
        self.prev_label = ""
        self._prev_site = ""
        self._typed_at = -1e9
        self._ranked: list = []
        # Safety: face lock / liveness, and payment risk scoring.
        self.guard = FaceGuard(enabled=not mouse_mode)
        self.risk = RiskScorer(data_dir() / "payments.json", self.S.big_payment)
        self._guard_state = "ok"
        self.slider: dict | None = None
        self.profile: Profile | None = None if mouse_mode else Profile.load()
        if self.profile:
            self._apply_profile(self.profile)
        self.typed = ""
        self.captions: list[str] = []
        self._last_cursor = (0.0, 0.0)
        self._toast_until = 0.0

        # calibration state
        self.calibrating = False
        self._cal_i = 0
        self._cal_t0 = 0.0
        self._cal_buf: list[np.ndarray] = []
        self._cal_feats: list[np.ndarray] = []
        self._kb_seq: list[str] = []     # one-step keyboard: letter groups of the current word
        self._kb_spelling = False        # ...or this word is being spelled two-step
        self._cal_targets: list[tuple[int, int]] = []
        self._cal_ears: list[float] = []
        self._cal_raw: list = []          # per dot: (target, [(t, features)]) for the profile
        self._cal_raw_cur: list = []
        self._hold_raw: list = []
        self._cal_bad_since: float | None = None
        # 3 columns x 4 rows: the extra row covers the vertical axis, the weak one.
        # MPIIFaceGaze, 15 people, after moving: 3.0 -> 2.9 deg, vertical 1.56 -> 1.49 cm
        # (CNN model); ~7 s longer than 3x3. 4x4 gained nothing more for 4 more dots.
        self._cal_pts = nine_points(self.W, self.H, cols=3, rows=4)

        self.tracker = MouseThread(self.W, self.H) if mouse_mode else TrackerThread(self.S.camera_index, self.S.appearance_model)
        self.tracker.sample.connect(self.on_sample)
        self.tracker.failed.connect(lambda m: self.toast(f"Camera error: {m}", 30))
        self.tracker.start()

        self._make_tray()
        if self.cal is None and self.S.pointer_mode != "head":   # head pointing needs no calibration
            QTimer.singleShot(1500, self.start_calibration)
        if mouse_mode:
            self.toast("TEST MODE: mouse = gaze, hold F8 = eyes closed", 8)
        repaint = QTimer(self)
        repaint.timeout.connect(self._tick)
        repaint.start(33)

    # ------------------------------------------------------------------ helpers
    def toast(self, text: str, secs: float = 3.0) -> None:
        self.overlay.toast = text
        self._toast_until = time.monotonic() + secs

    def say(self, text: str, interrupt: bool = False) -> None:
        self.speaker.say(text, interrupt)

    def in_bg(self, fn: Callable, done: Callable[[object], None], err_msg: str) -> None:
        def run():
            try:
                res = fn()
                self.ui.call.emit(lambda: done(res))
            except Exception as e:
                # Say it as well as show it: the user may not be able to read a toast
                # in time, and a silent failure looks like the app froze.
                txt = str(e)
                if "api_key" in txt.lower() or "auth" in type(e).__name__.lower() or "401" in txt:
                    msg, spoken = "AI not set up: run 'ant auth login' or set ANTHROPIC_API_KEY", "AI is not set up"
                else:
                    msg, spoken = f"{err_msg}: {txt[:120]}", err_msg
                self.ui.call.emit(lambda: (self.toast(msg, 8), self.say(spoken, interrupt=True)))
        threading.Thread(target=run, daemon=True).start()

    @property
    def ai(self):
        if self._ai is None:
            from .ai_tiles import AIClient
            self._ai = AIClient(self.S.ai_model)
        return self._ai

    def _tick(self) -> None:
        if self.overlay.toast and time.monotonic() > self._toast_until:
            self.overlay.toast = ""
        dl = self.gest.emergency_deadline
        self.overlay.emergency_left = None if dl is None else max(0.0, dl - time.monotonic())
        self.overlay.update()

    # ------------------------------------------------------------------ per frame
    def on_sample(self, f) -> None:
        t = time.monotonic()
        if self.calibrating and not self.mouse_mode:
            self._calib_step(f, t)
            return
        pmode = self.S.pointer_mode
        if self.cal is None and pmode != "head":
            return
        ear_closed = self.cal.ear_open * 0.65 if self.cal is not None and self.cal.ear_open else self.S.ear_closed
        face = f is not None
        closed = face and f.ear < ear_closed
        x = y = None
        fixating = True   # may the dwell ring advance this frame? (see fixation.py)
        if face and not closed:
            x, y, fixating = self._pointer(f, t, pmode)
            if pmode != "head" and self._head_turned(f, t):
                fixating = False   # cursor still shown, but nothing may be selected
        if self._refresh is not None:
            self._refresh_step(t, x, y)
            return   # nothing is selectable while the re-aim dot is up
        state = self.guard.update(t, f.n_faces if face else 0, f.ear if face else None, ear_closed,
                                  f.h if face else None, f.v if face else None,
                                  math.degrees(f.yaw) if face else 0.0, math.degrees(f.pitch) if face else 0.0)
        self._on_guard(state)
        if state != "ok":
            x = y = None    # locked / not live / looking away: no gaze, so nothing can ever click
        self.intent.push(x, y)
        if self.stream is not None:
            self.stream.mode = self.gest.mode.value
            self.stream.publish(x, y, self.W, self.H, fixating, self.confidence, state)
            if self._stream_pause is not None:
                p, self._stream_pause = self._stream_pause, None
                if p:
                    self._pause()
                else:
                    self.gest.mode = Mode.AWAKE
            if self._stream_cal:
                self._stream_cal = False
                self.start_calibration()
                return
        targets = self._targets()
        snapped, self.confidence, self._ranked = None, 0.0, []
        if x is not None and 0 <= x <= self.W and 0 <= y <= self.H:
            if self.overlay.panel is not None:
                # Our own tiles are sized above the gaze error: plain nearest-tile snapping.
                # In the payment slider only a look *inside* a segment counts.
                radius = 0.0 if self.slider is not None else self.S.snap_radius_px
                snapped = snap(x, y, targets, radius, current=self.snapped)
                self.confidence = 1.0 if snapped else 0.0
            else:
                self._ranked = self.intent.rank(targets, self._context(targets), self.S.snap_radius_px)
                best = pick(self._ranked, self.snapped)
                if best is not None:
                    snapped, self.confidence = best.target, best.p
        self._zoom_watch(x, y, t)
        if snapped is None or self.snapped is None or snapped.id != self.snapped.id:
            self._fix_pts, self._fix_raw, self._fix_h = [], [], []
        if snapped is not None:
            self._fix_pts.append((x, y))
            if self._last_raw is not None:
                self._fix_raw.append(self._last_raw)
                self._fix_h.append(self._last_h)
        if self.recal.tick(t) | self.personal.tick(t):
            self.personal.refit(self.recal)
            self.personal.save()
            self.recal.save()
            self.metrics.log("recal", self.recal.summary())
        self.snapped = snapped
        if self.slider is not None:
            self._slider_tick(t, snapped)

        events = self.gest.update(Frame(t, face, closed, x, y, on_target=snapped is not None))
        mode = self.gest.mode
        self.tracker.fps = self.S.sleep_fps if mode == Mode.SLEEP else self.S.awake_fps
        for e in events:
            self._on_gesture(e, t)

        if face and self.lowlight.update(t, getattr(f, "lum", None)):
            self.metrics.log("lowlight", f"{f.lum:.0f}")
            self.toast("It's dark here: a lamp in front of you makes tracking more accurate", 8)
            self.say("It is dark. A light in front of you helps the tracking.")
        if mode == Mode.AWAKE and self.overlay.panel is None and self.reader.on:
            d = self.reader.update(t, y)
            if d and not (self.bridge.connected and self.bridge.targets() and self.bridge.scroll(d)):
                self.act.scroll(-max(1, round(d / 100)), self.W / 2, self.H / 2)
        if mode == Mode.AWAKE:
            # Payments don't arm here: they go to the slider in _select, which is stricter
            # than a long blink. Other risky things (send, delete) arm + long blink.
            needs_confirm = bool(snapped and not self._is_payment(snapped) and (snapped.risky or (
                snapped.source != "overlay" and snapped.id != "menu" and self.S.external_dwell_needs_confirm)))
            ev = self.dwell.update(t, snapped, needs_confirm, (x, y) if x is not None else None,
                                   paused=not fixating) if self.S.click_method != "gesture" else None
            if (self.S.click_method in ("gesture", "both") and face and
                    self.face_click.update(t, f.jaw_open, f.brow_up) and snapped is not None and fixating):
                # Facial-gesture click (gestures.FaceClick): selects what the gaze is on now.
                self.dwell.reset()
                ev = DwellEvent("armed" if needs_confirm else "select", snapped)
                if needs_confirm:
                    self.dwell.armed, self.dwell.armed_at = snapped, t
            if ev and ev.kind == "select":
                # Learn drift only from unambiguous selections; an ambiguous one learns
                # later, from the tile the user actually picks.
                if not self._maybe_pick(ev.target):
                    self._learn_drift(ev.target)
                    self._select(ev.target)
            elif ev and ev.kind == "armed":
                self.say(f"Blink long to confirm {ev.target.label}", interrupt=True)
            # Move the real OS cursor along (hover menus, tooltips) - but only when it
            # moved meaningfully, so the cursor doesn't buzz and fight a caregiver's mouse.
            if not self.mouse_mode and x is not None and self.overlay.panel is None and 0 <= x <= self.W and 0 <= y <= self.H:
                cx, cy = snapped.center if snapped is not None else (x, y)
                if abs(cx - self._last_cursor[0]) + abs(cy - self._last_cursor[1]) > 25:
                    self.act.move(cx, cy)
                    self._last_cursor = (cx, cy)
        else:
            self.dwell.reset()

        o = self.overlay
        o.gaze = (x, y) if x is not None else None
        o.snapped, o.progress, o.armed = snapped, self.dwell.progress, self.dwell.armed
        o.confidence = self.confidence if snapped is not None and snapped.source != "overlay" else None
        o.mode = mode.value
        o.zone = self.gest.zone_progress(t)
        if o.show_targets:
            o.debug_targets = targets

    def _pointer(self, f, t: float, pmode: str) -> tuple[float, float, bool]:
        """Cursor position for this frame and whether it is resting (dwell may run)."""
        gx = gy = None
        if pmode in ("gaze", "hybrid") and self.cal is not None:
            rx, ry = self.cal.predict(f.vector())
            if math.isfinite(rx) and math.isfinite(ry):   # NaN: the CNN had no output this frame
                self._last_raw, self._last_h = (rx, ry), f.cnn_h
                cx, cy = self.recal.apply(rx, ry)
                px, py = self.personal.apply(f.cnn_h)
                gx, gy = self.smooth(*self.median(cx + px, cy + py, t), t)
                self._nan_frames = 0
            else:
                # A calibration made with the CNN is useless if the CNN stops producing
                # output (onnxruntime missing after an update, setting turned off): rather
                # than a dead cursor, recalibrate - the new fit falls back to the iris model.
                self._nan_frames += 1
                if self._nan_frames == 90 and not self.calibrating:
                    self.toast("Eye model unavailable - recalibrating without it", 6)
                    self.metrics.log("guard", "cnn_missing_recalibrate")
                    QTimer.singleShot(500, self.start_calibration)
            self._check_head(f, t)
        if pmode == "gaze":
            if gx is None:
                return None, None, False   # skip the frame rather than jump
            if not self.S.fixation_filter:
                return gx, gy, True
            x, y = self.fix.update(gx, gy, t)
            return x, y, self.fix.fixating
        if pmode == "hybrid" and gx is not None:
            # The eyes get the cursor to the right AREA (one jump per new fixation, only
            # if it is far from the cursor); the head does the fine aiming from there.
            self.fix.update(gx, gy, t)
            c = self.fix.centre if self.fix.fixating else None
            if c is not None and (self._hybrid_jumped is None or
                                  math.hypot(c[0] - self._hybrid_jumped[0], c[1] - self._hybrid_jumped[1]) > self.fix.radius):
                self._hybrid_jumped = c
                if math.hypot(c[0] - self.head.pos[0], c[1] - self.head.pos[1]) > self.S.hybrid_jump_px:
                    self.head.jump(*c)
        nx, ny = self.nose_smooth(f.tx, f.ty, t)
        x, y = self.head.update(nx, ny, t)
        self.head_rest.update(x, y, t)
        return x, y, self.head_rest.fixating

    def set_pointer_mode(self, mode: str) -> None:
        self.close_panel()
        self.S.pointer_mode = mode
        self.S.save()
        self.head.neutral = None          # the next frame's head pose becomes neutral
        self.fix.reset(); self.head_rest.reset(); self._hybrid_jumped = None
        if mode != "head" and self.cal is None:
            QTimer.singleShot(1500, self.start_calibration)
        words = {"gaze": "Eye pointer", "head": "Head pointer. Keep your head still, then turn it a little to move.",
                 "hybrid": "Eyes and head. Look to jump near, turn your head a little to aim."}
        self.toast(words[mode], 5)
        self.say(words[mode], interrupt=True)

    def _cycle_pointer(self) -> None:
        order = ["gaze", "head", "hybrid"]
        self.set_pointer_mode(order[(order.index(self.S.pointer_mode) + 1) % 3] if self.S.pointer_mode in order else "gaze")

    def recentre_head(self) -> None:
        self.close_panel()
        self.head.neutral = None
        self.toast("Head recentred", 2)
        self.say("Centred")

    def _learn_drift(self, tgt: Target, raw: list[tuple[float, float]] | None = None, hs: list | None = None) -> None:
        """Implicit recalibration: a completed selection tells us where the user was
        *really* looking (the target's centre). Queued in recal.py, which commits it
        after a few seconds without Back/Close and refits gain + offset."""
        raw = self._fix_raw if raw is None else raw
        hs = self._fix_h if hs is None else hs
        if self.mouse_mode or not isinstance(self.cal, Calibration):
            return
        if tgt.label in UNDO_LABELS or tgt.id == "zoom:close":
            # Undoing the previous pick: it was probably the wrong key, so forget it -
            # but the undo key itself was looked at on purpose, so it IS learned below.
            # (Before: a wrong letter fixed with backspace taught recal the wrong
            # target, found with tools/select_sim.py.)
            self.recal.cancel(time.monotonic())
            self.personal.cancel(time.monotonic())
        self.recal.add(list(raw), tgt.center, (tgt.w, tgt.h), time.monotonic())
        H = [h for h in hs if h is not None]
        if raw and H:
            self.personal.add(np.mean(H, axis=0), tuple(np.mean(np.asarray(raw, float), axis=0)), tgt.center, time.monotonic())
        ref = self._pose_ref or getattr(self.cal, "ref_pose", None)
        if self._pose_now is not None and ref is not None and all(math.isfinite(v) for v in ref):
            self._pose_ref = tuple(r + (n - r) / 3 for r, n in zip(ref, self._pose_now))

    @property
    def bias(self) -> list[float]:
        """Current offset at the screen centre (kept for logs and tests)."""
        return list(self.recal.a)

    def _context(self, targets: list[Target]) -> Context:
        site = ""
        if targets and any(tt.source == "chrome" for tt in targets):
            from urllib.parse import urlparse
            site = urlparse(self.bridge.page().get("url", "")).netloc
        if site != self._prev_site:
            self.prev_label, self._prev_site = "", site   # the routine is per site
        amount = any(tt.payload.get("editable") and AMOUNT_FIELD.search(tt.label or "") for tt in targets)
        return Context(site=site, prev_label=self.prev_label,
                       typed_recently=time.monotonic() - self._typed_at < 20, amount_screen=amount)

    def _maybe_pick(self, tgt: Target) -> bool:
        """If the model isn't sure which element the user meant when the dwell completes,
        show the likely ones as big tiles instead of clicking a guess. Returns True if the
        picker opened. The bar is the posterior, so a steady look at one link on a dense
        page clicks straight through, while a look that straddles two links asks."""
        if not self.S.zoom_picker or tgt.source == "overlay" or tgt.id == "menu":
            return False
        cands = [r for r in self._ranked if r.p >= 0.08 and r.target.id != "menu"][:6]
        top = next((r.p for r in self._ranked if r.target.id == tgt.id), 1.0)
        pts = list(self._fix_pts)
        raw = list(self._fix_raw)
        hs = list(self._fix_h)
        sure = top >= self.S.confirm_below or len(cands) < 2
        if sure and self.S.precise_cursor:
            return False
        if self._direct_ok(tgt, top):
            return False

        def choose(c: Target) -> None:
            # The pick tells us exactly which target the eyes were on: the best drift
            # signal we get, since it comes precisely from the cases where aim was off.
            self._learn_drift(c, raw, hs)
            self.close_panel()
            self._select(c)

        if self.S.zoom_view and self._open_zoom(tgt, pts, choose):
            return True
        if sure:
            return False   # nothing else nearby to confuse it with: click directly
        self.metrics.log("select", "picker")   # the dwell that opened it was a look too

        items = [Item(self._pick_label(r.target), (lambda c=r.target: choose(c)), risky=r.target.risky,
                      color="#1f4d5c") for r in cands]
        rows = [items[i:i + 3] for i in range(0, len(items), 3)]
        rows.append([Item("Close", self.close_panel, color="#444")])
        self.show_panel(Panel("Which one?", rows))
        self.say("Which one?", interrupt=True)
        return True

    def _direct_ok(self, tgt: Target, top: float) -> bool:
        """Confidence-gated direct click: skip the zoom step for a target that is both
        clearly the one meant (posterior) and big compared with this user's gaze error,
        so the eyes cannot have been on a neighbour. Never for risky targets."""
        if self.S.direct_select_p >= 1.0 or tgt.risky:
            return False
        err = float(getattr(self.cal, "cv_px", 0.0) or 0.0)
        return top >= self.S.direct_select_p and min(tgt.w, tgt.h) >= self.S.direct_select_size * err

    ZOOM_AWAY_S = 1.0

    def _open_zoom(self, tgt: Target, pts: list[tuple[float, float]], choose, level: int = 1) -> bool:
        """Magnified view of the area around the look (see zoom.py). False -> caller
        falls back to the text picker (screenshot failed, or nothing to disambiguate)."""
        if pts:
            cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        else:
            cx, cy = tgt.center
        if level == 1 and self._ranked and 0 < float(getattr(self.cal, "cv_px", 0) or 0) <= self.S.zoom_center_posterior_px:
            top = [r for r in self._ranked if r.target.id != "menu" and r.target.source != "overlay"][:6]
            sp = sum(r.p for r in top)
            if sp > 0:
                cx = sum(r.p * r.target.center[0] for r in top) / sp
                cy = sum(r.p * r.target.center[1] for r in top) / sp
        real = [t for t in self._page_targets() if t.id != "menu" and t.source != "overlay"]
        lay = zoom_layout(cx, cy, self.W, self.H, real, **({"frac": 1 / 8} if level == 2 else {}))
        if len(lay.tiles) < 2:
            self.metrics.log("zoom_skip", f"{len(lay.tiles)} targets in the area")
            return False
        try:
            pix = self._grab(*(int(v) for v in lay.src))
        except Exception as e:
            self.metrics.log("zoom_skip", f"grab failed: {e}"[:120])
            return False
        if pix is None or pix.isNull():
            self.metrics.log("zoom_skip", "empty screenshot")
            return False
        self.metrics.log("select", "zoom")   # the dwell that opened it was a look too
        panel = Panel("Zoom", [], header="Look at what you want. Look away to close.", reflow=False)
        panel.zoom = (pix, lay.dst)
        for i, (t, (mx, my, mw, mh)) in enumerate(lay.tiles):
            tid = f"zoom:{i}"
            panel.targets.append(Target(tid, mx, my, mw, mh, label=self._pick_label(t), source="overlay", risky=t.risky))
            # Dense area: tiles still smaller than the gaze error can't be told apart by
            # looking, so picking one zooms again (2x more) around it instead of clicking.
            dense = level == 1 and self.cal is not None and min(mw, mh) < self.cal.cv_px and len(lay.tiles) > 2
            act = (lambda c=t: self._open_zoom(c, [c.center], choose, 2) or choose(c)) if dense else (lambda c=t: choose(c))
            panel.items_by_id[tid] = Item(self._pick_label(t), act, risky=t.risky)
        panel.targets.append(Target("zoom:close", self.W - 230, 10, 210, 70, label="Close", source="overlay"))
        panel.items_by_id["zoom:close"] = Item("Close", self.close_panel, color="#444")
        self.overlay.panel = panel
        self.snapped = None
        self.dwell.reset()
        self._zoom_away_since = None
        self.say("Zoomed in", interrupt=True)
        return True

    def _grab(self, x: int, y: int, w: int, h: int):
        return self.app.primaryScreen().grabWindow(0, x, y, w, h)

    def _zoom_watch(self, x, y, t: float) -> None:
        """Close the zoom view when the gaze stays off it for ZOOM_AWAY_S."""
        panel = self.overlay.panel
        if panel is None or getattr(panel, "zoom", None) is None:
            self._zoom_away_since = None
            return
        dx, dy, dw, dh = panel.zoom[1]
        m = 40
        inside = x is not None and dx - m <= x <= dx + dw + m and dy - m <= y <= dy + dh + m
        on_close = x is not None and x >= self.W - 240 and y <= 90
        if inside or on_close:
            self._zoom_away_since = None
        elif self._zoom_away_since is None:
            self._zoom_away_since = t
        elif t - self._zoom_away_since >= self.ZOOM_AWAY_S:
            self.close_panel()
            self._zoom_away_since = None

    def _pick_label(self, t: Target) -> str:
        """Tile text for a picker candidate. Many Windows controls have no accessible
        name; the round 2 live test showed a picker of two tiles both reading
        "unlabelled", which the user cannot choose between. Fall back to the control
        type and where it sits on screen ("Button, top right")."""
        if t.label:
            return t.label
        kind = (t.payload.get("role") or t.payload.get("type") or "item").removesuffix("Control") or "item"
        cx, cy = t.center
        v = "top" if cy < self.H / 3 else "bottom" if cy > 2 * self.H / 3 else "middle"
        h = "left" if cx < self.W / 3 else "right" if cx > 2 * self.W / 3 else "centre"
        return f"{kind}, {v} {h}"

    # ------------------------------------------------------------------ safety
    def _on_guard(self, state: str) -> None:
        if state == self._guard_state:
            return
        self._guard_state = state
        self.overlay.lock = {"multi_face": "Locked: more than one face in view",
                             "not_live": "Paused: blink to show it's you",
                             "away": ""}.get(state, "")
        self.metrics.log("guard", state)
        if state == "multi_face":
            self.dwell.reset()
            self.say("Locked. Someone else is in view.", interrupt=True)
            if self.slider is not None:
                self._slider_cancel("Payment cancelled: another face appeared")
        elif state == "not_live":
            self.dwell.reset()
            self.say("Paused. Please blink.", interrupt=True)

    def _is_payment(self, tgt: Target) -> bool:
        return tgt.source != "overlay" and self.risk.is_payment(tgt.label)

    def _payment_flow(self, tgt: Target) -> None:
        site = self._context([tgt]).site
        r = self.risk.score(tgt.label, tgt.payload.get("ctx", ""), site)
        high = r.level == "high"
        self.metrics.log("payment_check", r.level + ": " + "; ".join(r.reasons))
        steps = 6 if high else 4
        hold = 5.0 if high else 0.0
        warn = ("Check before you pay. " + ". ".join(r.reasons) + ". Scammers often rush you.") if high else ""
        amount = f"${r.amount:,.2f}" if r.amount is not None else "this amount"
        self.slider = {"tgt": tgt, "risk": r, "site": site, "steps": steps, "step": 0,
                       "ready_at": time.monotonic() + hold, "lost_since": None}
        # Segments are quick looks (0.35 s each); the left-to-right order and the restart
        # on a look-away are what make the slide deliberate. Cancel keeps the normal dwell
        # and must be looked at directly, so a glance can't cancel by accident.
        segs = [Item("›" * (i + 1), (lambda i=i: self._slider_step(i)), color="#2b5a3a", dwell_s=0.35)
                for i in range(steps)]
        header = (f"Pay {amount}" + (f" to {r.recipient}" if r.recipient else "") +
                  " - look along the arrows left to right" + (f"\n⚠ {warn}" if high else ""))
        self.show_panel(Panel("Slide to pay" if not high else "⚠ Unusual payment", [segs,
                              [Item("Cancel", lambda: self._slider_cancel("Payment cancelled"), color="#7a2b2b")]],
                              header=header, top=260 if high else 120, reflow=False))
        self.dwell.cooldown_s = 0.05     # back-to-back segment looks; restored in _slider_end
        self.say(warn if high else f"Slide to pay {amount}", interrupt=True)

    def _slider_targets(self) -> list[Target]:
        sl, panel = self.slider, self.overlay.panel
        cancel = [tt for tt in panel.targets if tt.id.startswith("panel:1:")]
        if time.monotonic() < sl["ready_at"]:
            return cancel      # high risk: a forced pause to read the warning
        nxt = [tt for tt in panel.targets if tt.id == f"panel:0:{sl['step']}"]
        return nxt + cancel

    def _slider_tick(self, t: float, snapped: Target | None) -> None:
        sl = self.slider
        if sl["step"] == 0:
            sl["lost_since"] = None
            return
        if snapped is None:
            sl["lost_since"] = sl["lost_since"] or t
            if t - sl["lost_since"] > 0.8:
                sl["step"] = 0          # looked away mid-slide: start again, like a released slider
                self.overlay.slider_step = 0
        else:
            sl["lost_since"] = None

    def _slider_step(self, i: int) -> None:
        sl = self.slider
        if sl is None or i != sl["step"]:
            return
        sl["step"] += 1
        self.overlay.slider_step = sl["step"]
        if sl["step"] < sl["steps"]:
            return
        tgt, r, site = sl["tgt"], sl["risk"], sl["site"]
        self._slider_end()
        self.risk.record(r, site)
        self.metrics.log("payment_confirmed", r.level)
        if not (tgt.source == "chrome" and self.bridge.click(tgt.id)):
            self.act.click(*tgt.center)
        self.say("Confirmed", interrupt=True)

    def _slider_cancel(self, msg: str) -> None:
        self._slider_end()
        self.metrics.log("payment_cancelled")
        self.say(msg, interrupt=True)

    def _slider_end(self) -> None:
        self.slider = None
        self.overlay.slider_step = 0
        self.dwell.cooldown_s = self.S.timings.action_cooldown_s
        self.close_panel()

    # ------------------------------------------------------------------ profile
    def _apply_profile(self, p: Profile) -> None:
        self.dwell.dwell_s = self.S.dwell_override_s or p.dwell_s
        self.S.snap_radius_px = p.snap_radius_px
        self.intent.sigma_px = p.sigma_px
        # The settings' heavier smoothing is the floor; a tremor profile may go heavier still.
        self.smooth = OneEuro2D(min_cutoff=min(p.smooth_min_cutoff, self.S.smooth_min_cutoff), beta=self.S.smooth_beta)
        # Fixation radius follows this user's measured shake, so their own jitter never
        # reads as "the eyes moved" (which would freeze the dwell ring).
        self.fix.radius = max(self.S.fixation_radius_px, 1.5 * p.jitter_px)
        self.dwell.spread_px = self.S.dwell_spread_k * p.jitter_px if self.S.dwell_spread_k else None
        self.max_cols = p.max_cols

    # 25, not 15: in the round-4 live test the user's normal posture changes sat 15-18 deg
    # off the calibration pose, and at 15 the guard paused selection every ~15 s and, from
    # minute 3, blocked it completely. Silent recalibration covers that range.
    HEAD_TURN_DEG = 25.0

    def _head_turned(self, f, t: float) -> bool:
        """Head turned far from where it was during calibration: gaze error there is
        much larger (MPIIFaceGaze, 15 people, calibrate once, later days: frames with the
        head >15 deg off the calibration pose - 2.7% of them - had 4.9 deg median error
        vs 3.1 elsewhere with the CNN, 7.8 vs 5.1 with the iris model; past 20 deg the
        old model reached 9 deg). So the dwell pauses there instead of clicking a
        neighbour, and we say why."""
        ref = self._pose_ref or getattr(self.cal, "ref_pose", None)
        if ref is None or not all(math.isfinite(v) for v in ref):
            return False
        self._pose_now = (f.yaw, f.pitch)
        # The reference also follows the head slowly (20 s time constant). Round-5 live
        # test: the user sat 25-33 deg from the calibration pose for minutes; with the
        # reference moving only on selections - which the pause itself prevented - that
        # was a lockout. Now a lasting posture is accepted within ~half a minute, while a
        # quick turn away (to talk to someone) still pauses selection.
        dt = min(0.2, t - self._pose_t) if self._pose_t is not None else 0.0
        self._pose_t = t
        self._pose_ref = ref = tuple(r + (n - r) * dt / 20.0 for r, n in zip(ref, self._pose_now))
        off = max(abs(math.degrees(f.yaw - ref[0])), abs(math.degrees(f.pitch - ref[1])))
        if off <= self.HEAD_TURN_DEG:
            return False
        if t >= self._head_turn_warn_until:
            self._head_turn_warn_until = t + 15
            self.toast("Head turned away - face the screen to select", 3)
            self.metrics.log("guard", f"head_turned {off:.0f}deg")
        return True

    # One-dot re-aim (see _refresh_step). MPIIFaceGaze, later days, eye model (offline,
    # Dec 2026): one centre dot, half its offset applied: mean 3.45 -> 3.20 deg overall,
    # 4.42 -> 4.24 deg on frames with the head >10 deg off; the full offset only got 3.33
    # (one dot is noisy). Five dots would get 3.11 but take ~10 s instead of ~2.5 s.
    REFRESH_DEG = 10.0       # head pose this far from the last calibration / re-aim...
    REFRESH_HOLD_S = 3.0     # ...for this long (a glance aside must not trigger it)
    REFRESH_COOLDOWN_S = 120.0
    REFRESH_SETTLE_S, REFRESH_END_S, REFRESH_GAIN = 0.7, 2.5, 0.5

    def _check_head(self, f, t: float) -> None:
        # The calibration only holds near the head position it was made in. After a
        # lasting posture change, re-aim with one dot (2.5 s) instead of a full
        # recalibration; only between tasks, never over an open panel.
        if self.mouse_mode or self.calibrating:
            return
        ref = self._refresh_pose or getattr(self.cal, "ref_pose", None)
        if self.S.auto_reaim and ref is not None and all(math.isfinite(v) for v in ref):
            off = math.degrees(max(abs(f.yaw - ref[0]), abs(f.pitch - ref[1])))
            if off < self.REFRESH_DEG or self.overlay.panel is not None:
                self._refresh_since = None
            elif self._refresh_since is None:
                self._refresh_since = t
            elif t - self._refresh_since > self.REFRESH_HOLD_S and t > self._refresh_next:
                self._refresh_since, self._refresh_next = None, t + self.REFRESH_COOLDOWN_S
                self._refresh_pose = (f.yaw, f.pitch)
                self._refresh = {"t0": t, "pts": []}
                self.overlay.calib_point = (self.W // 2, self.H // 2)
                self.say("You moved. Look at the dot")
                self.metrics.log("reaim", "start")
                return
        if t < self._head_warn_until:
            return
        dx, dy = f.tx - self.cal.ref_t[0], f.ty - self.cal.ref_t[1]
        if (dx * dx + dy * dy) ** 0.5 > 0.12:
            self._head_warn_until = t + 20
            self.toast("Head has moved since calibration. Move back, or Menu > Recalibrate", 6)

    def _refresh_step(self, t: float, x, y) -> None:
        r = self._refresh
        if t - r["t0"] > self.REFRESH_SETTLE_S and self._last_raw is not None and x is not None:
            # the corrected (pre-smoothing) gaze: what the cursor would do without filters
            r["pts"].append(self.recal.apply(*self._last_raw))
        if t - r["t0"] < self.REFRESH_END_S:
            return
        self._refresh = None
        self.overlay.calib_point = None
        if len(r["pts"]) >= 8:
            mx, my = np.median(np.asarray(r["pts"], float), axis=0)
            ox, oy = (self.W / 2 - mx) * self.REFRESH_GAIN, (self.H / 2 - my) * self.REFRESH_GAIN
            self.recal.prior = (self.recal.prior[0] + ox, self.recal.prior[1] + oy)
            self.recal.refit(); self.recal.save()
            self.personal.refit(self.recal)
            self.metrics.log("reaim", f"offset {ox:+.0f},{oy:+.0f}")
            self.toast("Re-aimed", 2)

    def _targets(self) -> list[Target]:
        if self.overlay.panel is not None:
            if self.slider is not None:
                return self._slider_targets()
            return self.overlay.panel.targets   # a panel is modal: only its tiles are selectable
        return self._page_targets()

    def _page_targets(self) -> list[Target]:
        """The web page's / app's own targets, whatever panel is open over them."""
        ts = [self.overlay.menu_dot]
        ts += self.bridge.targets()
        if not ts[1:]:
            ts += self.uia.targets()
        return ts

    def _on_gesture(self, e: str, t: float) -> None:
        self.metrics.log("gesture", e)
        if e == "wake":
            self.say("Ready")
        elif e == "sleep":
            self.close_panel()
        elif e == "pause":
            self.close_panel()
            self.say("Paused", interrupt=True)
        elif e == "resume":
            self.say("Resumed", interrupt=True)
        elif e == "long_blink":
            ev = self.dwell.confirm(t)
            if ev:
                self._select(ev.target)
            elif self.reader.on and self.overlay.panel is None:
                self.reader.toggle_pause()   # reading mode: a long blink pauses / resumes it
                self.say("Reading paused" if self.reader.paused else "Reading", interrupt=True)
            elif self.S.pointer_mode != "gaze" and self.overlay.panel is None:
                self.recentre_head()   # nothing to confirm: a long blink re-centres the head pointer
        elif e == "back":
            self.recal.cancel(time.monotonic())   # an undone selection was probably the wrong target
            self.personal.cancel(time.monotonic())
            if self.overlay.panel is not None:
                self.close_panel()   # Back inside our own panels means "close", never navigate the app underneath
            else:
                self.act.back()
            self.toast("Back", 1)
        elif e in ("scroll_up", "scroll_down"):
            if self.overlay.panel is None:
                self._scroll(-1 if e == "scroll_up" else 1)
        elif e == "emergency_armed":
            self.say("Emergency alert in 5 seconds. Blink long to cancel.", interrupt=True)
        elif e == "emergency_cancel":
            self.say("Emergency cancelled", interrupt=True)
        elif e == "emergency_fire":
            self.fire_emergency()

    def _scroll(self, dy: int) -> None:
        if not (self.bridge.connected and self.bridge.targets() and self.bridge.scroll(dy * 300)):
            self.act.scroll(-dy * 3, self.W / 2, self.H / 2)

    def arm_emergency(self) -> None:
        """Menu EMERGENCY tile (after its long-blink confirm): start the same 5 s
        countdown the old right-edge gesture used, so a mistaken confirm can still be
        cancelled with another long blink before anyone is alerted."""
        self.close_panel()
        self.gest.emergency_deadline = time.monotonic() + self.S.timings.emergency_cancel_s
        self.metrics.log("gesture", "emergency_armed")
        self.say("Emergency alert in 5 seconds. Blink long to cancel.", interrupt=True)

    # ------------------------------------------------------------------ selection
    def _select(self, tgt: Target) -> None:
        self.metrics.log("select", tgt.label)
        if tgt.id == "menu":
            self.open_menu()
            return
        if tgt.source == "overlay" and self.overlay.panel is not None:
            item = self.overlay.panel.items_by_id.get(tgt.id)
            if item and self.S.speak_selections and self.overlay.panel.title != "Keyboard":
                # Spoken feedback: hear what was chosen without having to look for it.
                # Not on the keyboard, where it would talk over every letter group.
                self.say(item.label.strip("“”"), interrupt=True)
            if item:
                item.action()
            return
        # Real UI element. Learn the routine first (label + what came before it).
        ctx = self._context([tgt])
        self.intent.learn(ctx, tgt.label)
        self.prev_label = tgt.label
        if self._is_payment(tgt):
            self._payment_flow(tgt)     # never fires on a dwell alone
            return
        if tgt.source == "chrome" and self.bridge.click(tgt.id):
            pass  # the extension clicks the element itself: immune to small coordinate errors
        else:
            self.act.click(*tgt.center)
        editable = tgt.payload.get("editable") or tgt.payload.get("type") in ("EditControl", "ComboBoxControl")
        if editable:
            # Selecting a text box means "I want to write" - open the keyboard straight
            # away instead of making the user go Menu -> Keyboard (2 extra looks).
            QTimer.singleShot(300, lambda: self.open_keyboard(target=tgt))

    # ------------------------------------------------------------------ panels
    def show_panel(self, panel: Panel) -> None:
        # Shakier gaze -> fewer, bigger tiles per row (from the calibration profile). The
        # keyboard keeps its rows: splitting QWERTY rows would make it unusable.
        if panel.reflow and self.max_cols:
            panel = self._paginate(panel)
        panel.layout(self.W, self.H)
        self.overlay.panel = panel
        self.snapped = None
        self.dwell.reset()

    def _paginate(self, panel: Panel, page: int = 0) -> Panel:
        """Shaky gaze needs bigger tiles, so fewer per screen: at most cols x cols tiles,
        with a "More" tile to page. (Just re-flowing into more rows would shrink each
        tile's height and defeat the point.)"""
        cols = self.max_cols
        items = [it for row in panel.rows for it in row]
        cap = cols * cols
        if len(items) <= cap:
            pages = [items]
        else:
            per = cap - 1
            pages = [items[i:i + per] for i in range(0, len(items), per)]
        cur = list(pages[page % len(pages)])
        if len(pages) > 1:
            nxt = (page + 1) % len(pages)
            cur.append(Item(f"More ({nxt + 1}/{len(pages)}) ›",
                            lambda: self._show_page(panel, nxt), color="#444"))
        out = Panel(panel.title, [cur[i:i + cols] for i in range(0, len(cur), cols)],
                    header=panel.header, top=panel.top, reflow=False)
        return out

    def _show_page(self, panel: Panel, page: int) -> None:
        p = self._paginate(panel, page)
        p.layout(self.W, self.H)
        self.overlay.panel = p
        self.snapped = None
        self.dwell.reset()

    def close_panel(self) -> None:
        self.overlay.panel = None
        self.dwell.reset()

    def open_menu(self, full: bool = False) -> None:
        I = Item
        if not full:
            # Suggested actions the AI gave for this same screen earlier come first: one
            # look instead of "AI: what next?" + wait + look (no new AI call, so it is
            # instant and offline; the fixed tiles below are the fallback).
            cached = self._tile_cache.get(self._screen_key())
            ai_row = [I(t.label, (lambda t=t: self._run_tile(t, cached[1])), risky=t.risky, color="#4a2b7a")
                      for t in cached[0][:3]] if cached else []
            # First page: 6 big tiles for what people do most (round-4 live test: the 22-tile
            # menu's tiles were small enough to miss). Everything else is one look away.
            self.show_panel(Panel("Menu", ([ai_row] if ai_row else []) + [
                [I("AI: what next?", self.open_ai_tiles, color="#4a2b7a"), I("Keyboard", self.open_keyboard),
                 I("Speak phrases", self.open_phrases)],
                [I("Back", self._do(self.act.back)),
                 I("Scroll…", self.open_scroll) if self.S.scroll_panel else I("Scroll down", self._do(lambda: self._scroll(1))),
                 I("More…", lambda: self.open_menu(full=True), color="#2b5a5a")],
                [I("Close", self.close_panel, color="#444"), I("EMERGENCY", self.arm_emergency, risky=True)],
            ]))
            return
        task_item = (I("Task done", self._end_task, color="#3d5a3d") if self.metrics.task
                     else I("Start task", self._start_task, color="#3d5a3d"))
        rows = [
            [I("AI: what next?", self.open_ai_tiles, color="#4a2b7a"), I("Keyboard", self.open_keyboard),
             I("Speak phrases", self.open_phrases), I("Close", self.close_panel, color="#444")],
            [I("Home", self._do(self.act.home)), I("Recent apps", self._do(self.act.recents)),
             I("Notifications", self._do(self.act.notifications)), I("Call carer", self.call_carer, color="#7a5a2b")],
            [I("Say a command", self.voice_command, color="#4a2b7a"), I("Mic: dictate", self.dictate),
             I("Captions on/off", self.toggle_captions),
             I("Read screen aloud", self.read_screen), I("Recalibrate", self.start_calibration)],
            [I("Pause", self._pause), task_item, I("Back", self._do(self.act.back)),
             I("EMERGENCY", self.arm_emergency, risky=True)],
            # Edge gestures are off by default (Settings.edge_*), so these live here.
            [I("Scroll up", self._do(lambda: self._scroll(-1))), I("Scroll down", self._do(lambda: self._scroll(1))),
             I(f"Pointer: {self.S.pointer_mode}", self._cycle_pointer, color="#2b5a5a"),
             I("Recentre head", self.recentre_head, color="#2b5a5a"),
             I("Reading mode: " + ("on" if self.reader.on else "off"), self._toggle_reading, color="#2b5a5a")],
        ]
        self.show_panel(Panel("Menu", rows))

    def _toggle_reading(self) -> None:
        self.reader.on, self.reader.paused = not self.reader.on, False
        self.close_panel()
        self.say("Reading mode on. The page scrolls when you read near the bottom. Blink long to pause."
                 if self.reader.on else "Reading mode off", interrupt=True)

    def open_scroll(self) -> None:
        """Scroll strip at the right edge (docs/IMPROVEMENTS.md #10): the page stays
        visible and an arrow keeps scrolling while the gaze stays on it (REPEAT_S in
        snapping.py), so one trip through the menu covers any distance.
        tools/scroll_sim.py, 2500 px: 66.6 -> 31.7 s, stray selections 1.8 -> 0.
        A "Page down" tile was dropped: next to the arrows it fired again while the eyes
        moved on, overshooting by thousands of px."""
        I = Item
        self.show_panel(Panel("Scroll", [
            [I("▲", lambda: self._scroll(-1), repeat=True)], [I("▼", lambda: self._scroll(1), repeat=True)],
            [I("Done", self.close_panel, color="#444")]], header=" ", top=10, reflow=False, side=420))

    def _do(self, fn: Callable[[], None]) -> Callable[[], None]:
        def run():
            self.close_panel()
            QTimer.singleShot(250, fn)  # let the overlay clear before the OS reacts
        return run

    def _pause(self) -> None:
        self.close_panel()
        self.gest.mode = Mode.PAUSED
        self.say("Paused. Close your eyes for 3 seconds to resume.")

    def _start_task(self) -> None:
        items = [Item(n, (lambda n=n: self._begin_task(n)), color="#3d5a3d") for n in self.S.demo_tasks]
        rows = [items[i:i + 3] for i in range(0, len(items), 3)] + [[Item("Back to menu", self.open_menu, color="#444")]]
        self.show_panel(Panel("Which task?", rows))

    def _begin_task(self, name: str) -> None:
        self.metrics.start_task(name)
        self.say("Task started")
        self.close_panel()

    def _end_task(self) -> None:
        self.metrics.end_task()
        self.say("Task done")
        self.close_panel()

    def open_phrases(self) -> None:
        items = [Item(p, (lambda p=p: self.say(p, interrupt=True)), color="#1f4d5c") for p in PHRASES]
        rows = [items[i:i + 4] for i in range(0, 12, 4)] + [[Item("Back to menu", self.open_menu, color="#444"),
                                                              Item("Close", self.close_panel, color="#444")]]
        self.show_panel(Panel("Speak", rows))

    # ---------- keyboard ----------
    def open_keyboard(self, target: Target | None = None, replies: list[str] | None = None) -> None:
        self._kb_target = target or getattr(self, "_kb_target", None)
        if replies:
            pred_row = [Item(r, (lambda r=r: self._kb_accept(r, full=True)), color="#4a2b7a", small=True)
                        for r in replies]
        else:
            # Whole remembered phrases first (one look = a whole sentence), then words.
            seq = self._kb_seq if self._kb_onestep() else []
            phrases = [] if seq else self.predictor.suggest_phrases(self.typed)
            words = (self.predictor.decode(self.typed, seq) if seq else
                     self.predictor.suggest(self.typed, n=4 - len(phrases)))
            pred_row = ([Item("“" + p + "”", (lambda p=p: self._kb_accept(p, full=True)), color="#1f4d5c", small=True)
                         for p in phrases] +
                        [Item(w, (lambda w=w: self._kb_accept(w)), color="#2b5a3a", small=True) for w in words])
        # A second, easier backspace at the end of the prediction row. The bottom row is the
        # hardest to reach (webcam gaze is pulled toward the screen middle), and a missed
        # backspace types the letter above it, so mistakes snowballed ('ivwwwww...').
        # tools/select_sim.py, CNN model: 12.5 -> 10.6 false selections/min on its own.
        pred_row = pred_row + [Item("⌫", self._kb_back, small=True)]
        pred_row = pred_row or [Item("…", lambda: None, color="#333")]
        rows = [pred_row]
        partial = "" if not self.typed or self.typed.endswith(" ") else self.typed.rsplit(" ", 1)[-1].lower()
        # Letter priors: a letter that makes the current word something no known word
        # starts with needs a longer look (x1.6, rising by half for every such letter
        # already typed, max x3). Unknown words (names) still work, just slower; a stray
        # letter while the eyes travel no longer fires. Measured with tools/select_sim.py
        # (8 phrases): false selections/min 12.5 -> 4.5 (CNN) and 15.8 -> 6.0 (iris), and
        # time per correct selection 12.4 -> 7.3 s, because fewer slips need undoing.
        vocab = self.predictor.vocabulary()
        ok = max(i for i in range(len(partial) + 1) if any(w.startswith(partial[:i]) for w in vocab))
        slow = min(KB_SLOW_MAX, KB_SLOW * (1 + KB_SLOW_STEP * (len(partial) - ok)))
        key = lambda c: Item(c.upper(), (lambda c=c: self._kb_key(c)), small=self.S.kb_layout != "groups",
                             dwell_s=(self.dwell.dwell_s * slow if not any(
                                 w.startswith(partial + c) for w in vocab) else None))
        group = getattr(self, "_kb_group", None)
        if self.S.kb_layout in ("groups", "onestep") and group is not None:
            # Step 2: the chosen group's letters as big tiles across the screen.
            rows.append([key(c) for c in group])
            rows.append([Item("Back", self._kb_ungroup, color="#444"), Item("⌫", self._kb_back)])
            self.show_panel(Panel("Keyboard", rows, header=(self.typed or "Type with your eyes…") + "▏", reflow=False))
            return
        if self._kb_onestep():
            # One-step: a group tile adds the group to the word; the word is decoded from
            # the group sequence (predict.decode), as on an old phone keypad.
            # Same letter-prior idea as the two-step keys: a group after which no known
            # word fits needs a longer look, so a stray glance there doesn't fire.
            tiles = [Item(" ".join(g.upper()), (lambda g=g: self._kb_seq_add(g)),
                          dwell_s=(None if self.predictor.decode(self.typed, self._kb_seq + [g], 1)
                                   else self.dwell.dwell_s * KB_SLOW_MAX))
                     for g in KEY_GROUPS]
            rows += [tiles[:3], tiles[3:]]
        elif self.S.kb_layout in ("groups", "onestep"):
            # Step 1: 6 big groups (most frequent letters first), 2 rows of 3.
            tiles = [Item(" ".join(g.upper()), (lambda g=g: self._kb_open_group(g))) for g in KEY_GROUPS]
            rows += [tiles[:3], tiles[3:]]
        else:
            for r in KEY_ROWS:
                rows.append([key(c) for c in r])
        spell = [Item("Spell…", self._kb_spell_word, color="#444", small=True)] if self._kb_onestep() else []
        rows.append([Item("space", lambda: self._kb_key(" "), small=True),
                     Item("⌫", self._kb_back, small=True)] + spell + [
                     Item("AI replies", self._kb_ai, color="#4a2b7a", small=True),
                     Item("Speak", lambda: self.say(self.typed, True), color="#1f4d5c", small=True),
                     Item("Insert", self._kb_insert, color="#2b5a3a", small=True),
                     Item("Send ⏎", self._kb_send, risky=True, small=True),
                     Item("Close", self.close_panel, color="#444", small=True)])
        head = self.typed
        if self._kb_onestep() and self._kb_seq:
            best = self.predictor.decode(self.typed, self._kb_seq, 1)
            head += best[0] if best else "?" * len(self._kb_seq)
        self.show_panel(Panel("Keyboard", rows, header=(head or "Type with your eyes…") + "▏", reflow=False))

    def _kb_onestep(self) -> bool:
        """One-step group typing is on (kb_layout "onestep") and this word isn't being spelled."""
        return self.S.kb_layout == "onestep" and not self._kb_spelling

    def _kb_seq_add(self, g: str) -> None:
        self.metrics.log("kb_letter")
        self._kb_seq.append(g)
        self._kb_refresh()

    def _kb_spell_word(self) -> None:
        """A word the decoder doesn't know (a name): spell it with the two-step groups."""
        self._kb_seq, self._kb_spelling = [], True
        self._kb_refresh()

    def _kb_refresh(self) -> None:
        self.open_keyboard()

    def _kb_open_group(self, g: str) -> None:
        self._kb_group = g
        self._kb_refresh()

    def _kb_ungroup(self) -> None:
        self._kb_group = None
        self._kb_refresh()

    def _kb_key(self, c: str) -> None:
        self.metrics.log("kb_letter")
        self._kb_group = None
        if c == " " and self._kb_seq:
            # space after a group sequence takes the top decoded word
            best = self.predictor.decode(self.typed, self._kb_seq, 1)
            self._kb_seq = []
            if best:
                self._kb_accept(best[0])
                return
        if c == " ":
            self._kb_spelling = False
        self.typed += c
        self._kb_refresh()

    def _kb_back(self) -> None:
        self._kb_group = None
        if self._kb_seq:
            self._kb_seq.pop()
        else:
            self.typed = self.typed[:-1]
        self._kb_refresh()

    def _kb_accept(self, word: str, full: bool = False) -> None:
        before = self.typed
        # A chosen word ends the pending group sequence (it is not in self.typed, so the
        # replace below appends the word) or the two-step spelling of this word.
        self._kb_seq, self._kb_spelling = [], False
        if full:
            self.typed = word
        else:
            parts = self.typed.rsplit(" ", 1)
            self.typed = (parts[0] + " " if len(parts) == 2 else "") + word + " "
        # Letters the user did NOT have to dwell on: the evidence for "less typing".
        self.metrics.log("kb_saved", str(max(0, len(self.typed) - len(before))))
        self._kb_refresh()

    def _kb_ai(self) -> None:
        self.toast("Thinking…", 15)
        conv = self.bridge.page().get("title", "")
        self.in_bg(lambda: self.ai.suggest_replies(conv, self.typed, self.captions),
                   lambda rs: (self.toast("", 0), self.open_keyboard(replies=rs)), "AI replies failed")

    def _kb_insert(self) -> None:
        text = self.typed
        if not text:
            return
        self._typed_at = time.monotonic()   # flow prior: the submit button is likely next
        self.predictor.learn(text)
        tgt = self._kb_target
        self.close_panel()
        if tgt is not None and tgt.source == "chrome" and self.bridge.set_text(tgt.id, text):
            pass
        else:
            QTimer.singleShot(250, lambda: self.act.type_text(text))  # paste into whatever has focus
        self.typed = ""

    def _kb_send(self) -> None:
        self._kb_insert()
        QTimer.singleShot(600, lambda: self.act.key("enter"))

    # ---------- AI tiles ----------
    def open_ai_tiles(self) -> None:
        self.metrics.log("ai_tiles_opened")
        self.close_panel()
        self.toast("Looking at your screen…", 20)
        targets = self.bridge.targets() or self.uia.targets()
        page = self.bridge.page() if self.bridge.targets() else {"title": self.uia.foreground_name}
        # Close the panel first and grab after a beat so the screenshot shows the app, not our menu.
        QTimer.singleShot(350, lambda: self.in_bg(
            lambda: self.ai.suggest_tiles(targets, page, self.captions, self.typed),
            lambda tiles: self._show_tiles(tiles, {t.id: t for t in targets}, self._screen_key()), "AI tiles failed"))

    def _screen_key(self) -> str:
        return (self.bridge.page().get("title", "") if self.bridge.targets() else self.uia.foreground_name) or ""

    def _show_tiles(self, tiles, by_id: dict[str, Target], key: str = "") -> None:
        self.toast("", 0)
        if not tiles:
            self.say("No suggestions")
            return
        if key:
            self._tile_cache[key] = (tiles, by_id)   # offered again on the menu's first page
        items = [Item(t.label, (lambda t=t: self._run_tile(t, by_id)), risky=t.risky, color="#4a2b7a") for t in tiles]
        rows = [items[i:i + 3] for i in range(0, len(items), 3)]
        rows.append([Item("Back to menu", self.open_menu, color="#444"), Item("Close", self.close_panel, color="#444")])
        self.show_panel(Panel("Suggested actions", rows))
        self.say(", ".join(t.label for t in tiles[:4]))

    def _run_tile(self, tile, by_id: dict[str, Target]) -> None:
        self.metrics.log("tile", tile.label)
        self.close_panel()
        el = by_id.get(tile.element_id)

        def go():
            if tile.action == "click" and el:
                if not (el.source == "chrome" and self.bridge.click(el.id)):
                    self.act.click(*el.center)
            elif tile.action == "type" and el:
                if not (el.source == "chrome" and self.bridge.set_text(el.id, tile.text)):
                    self.act.click(*el.center)
                    QTimer.singleShot(300, lambda: self.act.type_text(tile.text))
            elif tile.action in ("scroll_down", "scroll_up"):
                self._on_gesture(tile.action, time.monotonic())
            elif tile.action == "back":
                self.act.back()
            elif tile.action == "speak":
                self.say(tile.text, interrupt=True)
        QTimer.singleShot(250, go)

    # ---------- speech ----------
    def dictate(self) -> None:
        self.close_panel()
        if not self.listener.available:
            self.toast("Microphone/STT not available", 4)
            return
        self.say("Listening")
        self.listener.dictate(lambda txt: self.ui.call.emit(lambda: self._dictated(txt)))

    # ---------- voice command (optional: many stroke survivors have aphasia) ----------
    def voice_command(self) -> None:
        self.close_panel()
        if not self.listener.available:
            self.toast("Microphone/STT not available", 4)
            return
        self.say("Say what you want to do")
        self.listener.dictate(lambda txt: self.ui.call.emit(lambda: self._plan_command(txt)), seconds=6.0)

    def _plan_command(self, said: str) -> None:
        if not said:
            self.say("I didn't catch that")
            return
        targets = self.bridge.targets() or self.uia.targets()
        page = self.bridge.page() if self.bridge.targets() else {"title": self.uia.foreground_name}
        self.metrics.log("voice_command")
        self.toast(f"“{said}” - working it out…", 20)
        self.in_bg(lambda: self.ai.plan_command(said, targets, page),
                   lambda plan: self._show_plan(said, plan, {t.id: t for t in targets}), "Voice command failed")

    def _show_plan(self, said: str, plan: dict, by_id: dict[str, Target]) -> None:
        self.toast("", 0)
        if not plan.get("possible") or not plan.get("steps"):
            self.say(plan.get("summary") or "I can't do that on this screen", interrupt=True)
            return
        summary = plan["summary"]
        rows = [[Item("Do it: " + summary, lambda: self._run_plan(plan["steps"], by_id), color="#2b5a3a")],
                [Item("Cancel", self.close_panel, color="#444")]]
        self.show_panel(Panel("Voice command", rows, header=f"You said: “{said}”"))
        self.say(summary + ". Look at Do it to confirm.", interrupt=True)

    def _run_plan(self, steps: list[dict], by_id: dict[str, Target]) -> None:
        self.close_panel()

        def step(i: int) -> None:
            if i >= len(steps):
                return
            st, el = steps[i], by_id.get(steps[i]["element_id"])
            if el is None:
                return
            if st["action"] == "type":
                if not (el.source == "chrome" and self.bridge.set_text(el.id, st["text"])):
                    self.act.click(*el.center)
                    QTimer.singleShot(250, lambda: self.act.type_text(st["text"]))
                self._typed_at = time.monotonic()
            elif self._is_payment(el) or el.risky:
                # The plan stops at the irreversible click: payments go to the slider,
                # send/delete to the normal blink confirm. Voice never pays on its own.
                if self._is_payment(el):
                    self._payment_flow(el)
                else:
                    self.dwell.armed, self.dwell.armed_at = el, time.monotonic()
                    self.say(f"Blink long to confirm {el.label}", interrupt=True)
                return
            else:
                if not (el.source == "chrome" and self.bridge.click(el.id)):
                    self.act.click(*el.center)
            QTimer.singleShot(450, lambda: step(i + 1))   # let the page react between steps
        QTimer.singleShot(250, lambda: step(0))

    def _dictated(self, txt: str) -> None:
        if txt:
            self.metrics.log("kb_saved", str(len(txt)))
            self.typed = (self.typed + " " + txt).strip()
            self.open_keyboard()  # land in the keyboard so the user can fix errors before inserting

    def toggle_captions(self) -> None:
        self.close_panel()
        if self.listener.active:
            self.listener.stop()
            self.overlay.captions = ""
            self.say("Captions off")
            return
        if not self.listener.available:
            self.toast("Microphone/STT not available", 4)
            return
        self.say("Captions on")

        def got(txt: str) -> None:
            def ui():
                self.captions = (self.captions + [txt])[-10:]
                self.overlay.captions = txt
            self.ui.call.emit(ui)
        self.listener.captions(got)

    def read_screen(self) -> None:
        self.close_panel()
        title = self.bridge.page().get("title") or self.uia.foreground_name
        self.say(f"You are on {title}" if title else "I can't read this screen")

    # ---------- emergency / carer ----------
    def fire_emergency(self) -> None:
        self.close_panel()
        self.gest.cancel_emergency()
        self.metrics.log("emergency")
        self.toast("EMERGENCY ALERT SENT", 15)
        emergency.fire(self.S.emergency_webhook, self.S.emergency_message, self.say,
                       lambda res: self.ui.call.emit(lambda: self.toast(res, 15)))

    def call_carer(self) -> None:
        self.close_panel()
        self.say("Calling my carer")
        msg = "Your eye-control user is asking for you (not an emergency)."
        self.in_bg(lambda: emergency.send_alert(self.S.emergency_webhook, msg), lambda r: self.toast(r, 5),
                   "Call failed")

    # ------------------------------------------------------------------ calibration
    def start_calibration(self) -> None:
        if self.mouse_mode:
            self.toast("No calibration in mouse test mode", 3)
            return
        if self.stream is not None:
            self.stream.event({"type": "calibration", "state": "started"})
        self.close_panel()
        self.calibrating = True
        self.tracker.fps = 30
        self._cal_i, self._cal_t0 = 0, time.monotonic()
        self._cal_buf, self._cal_feats, self._cal_targets, self._cal_ears = [], [], [], []
        self._cal_raw, self._hold_raw, self._cal_raw_cur = [], [], []
        self._cal_bad_since = None
        self.overlay.calib_point = self._cal_pts[0]
        self.say("Calibration. Follow the yellow dot with your eyes. Keep your head still.")
        self._cal_t0 += 3.0  # give the voice prompt time before the first dot

    CAL_BAD_GRACE_S = 0.5
    CAL_MIN_DOT_SAMPLES = 12   # robust_samples keeps 70% -> 8, the "usable dot" minimum
    CAL_MAX_COLLECT_S = 4.0
    HOLD_S = 4.0   # final "keep looking at the centre" test: measures steady-hold time

    def _calib_step(self, f, t: float) -> None:
        SETTLE, COLLECT = 0.7, 1.3   # eyes need ~200 ms to saccade + users react late; ignore the first 0.7 s
        dt = t - self._cal_t0
        holding = self._cal_i >= len(self._cal_pts)
        span = self.HOLD_S + SETTLE if holding else SETTLE + COLLECT
        self.overlay.calib_phase = min(1.0, max(0.0, dt / span))
        if dt < 0:
            return
        if holding:
            if f is not None and dt >= SETTLE and f.ear > 0.12:
                self._hold_raw.append((t, f.vector()))
            if dt >= span:
                self._finish_calibration()
            return
        # No face, or face at the edge of the picture: hold this dot (its settle phase
        # restarts) instead of letting the clock run through dots with no usable data.
        # The webcam image is not mirrored: a face on the image's right means the user
        # must move to THEIR right.
        # Hold the dot only for no face or a face CUT OFF by the picture edge, not for one
        # that is merely off-centre (see tracker.is_clipped); the cv gate at the end still
        # rejects a bad calibration. And only after CAL_BAD_GRACE_S of continuous trouble:
        # a single dropped frame used to restart the dot, which on a flaky camera
        # (emulator: face in 9 of 14 frames) left calibration stuck on dot 1.
        if f is None or f.clipped:
            if self._cal_bad_since is None:
                self._cal_bad_since = t
            if t - self._cal_bad_since < self.CAL_BAD_GRACE_S:
                return
            self._cal_t0 = t
            self._cal_buf, self._cal_raw_cur = [], []
            self.toast("I can't see your face. Face the camera, with light on your face." if f is None else
                       f"Move a little to your {'right' if f.tx > 0.5 else 'left'}, into the middle of the camera", 2)
            return
        self._cal_bad_since = None
        if not (0.25 <= f.tx <= 0.75):   # off-centre but usable: advice only, never blocks
            self.toast(f"Move a little to your {'right' if f.tx > 0.5 else 'left'}, into the middle of the camera", 2)
        if dt >= SETTLE and f.ear > 0.12:
            self._cal_buf.append(f.vector())
            self._cal_ears.append(f.ear)
            self._cal_raw_cur.append((t, f.vector(), f.cnn_h))
        # Collect for COLLECT s AND until CAL_MIN_DOT_SAMPLES frames (up to CAL_MAX_COLLECT_S):
        # on a slow camera (the Android emulator analysed ~5.5 frames/s) a fixed window
        # left every dot below the quality gate's 8 samples and calibration always failed.
        if dt < SETTLE + COLLECT or (len(self._cal_buf) < self.CAL_MIN_DOT_SAMPLES
                                     and dt < SETTLE + self.CAL_MAX_COLLECT_S):
            return
        pt = self._cal_pts[self._cal_i]
        for smp in robust_samples(self._cal_buf):
            self._cal_feats.append(smp)
            self._cal_targets.append(pt)
        self._cal_raw.append((pt, self._cal_raw_cur))
        self._cal_buf, self._cal_raw_cur = [], []
        self._cal_i += 1
        self._cal_t0 = t
        if self._cal_i < len(self._cal_pts):
            self.overlay.calib_point = self._cal_pts[self._cal_i]
            return
        # Last dot done: hold test at the centre.
        self.overlay.calib_point = (self.W // 2, self.H // 2)
        self.say("Now keep looking at the dot")

    def _finish_calibration(self) -> None:
        self.overlay.calib_point = None
        self.calibrating = False
        try:
            # The CNN model when every calibration frame has CNN output (see appearance.py
            # and tools/dataset_eval.py: 4.9 -> 3.3 deg on people it never saw).
            F = np.asarray(self._cal_feats, dtype=float)
            model = "geo+cnn" if self.S.appearance_model and len(F) and np.isfinite(F[:, 9:11]).all() else "axis"
            # + upper-eyelid height for y (see calibration.phi_y), when every frame has it
            if len(F) and F.shape[1] > 11 and np.isfinite(F[:, 11]).all():
                model += "+lu"
            new = Calibration.fit(self._cal_feats, self._cal_targets, self._cal_ears, model=model)
            good_dots = sum(1 for _, raw in self._cal_raw if len(raw) >= 8)
            if new.cv_px > 0.6 * min(self.W, self.H) or good_dots < 2 * len(self._cal_pts) // 3:
                # Too rough to aim with: it would click at random (seen on the emulator:
                # ~1000 px error opened Settings > Games). Keep the old one and retry.
                raise ValueError(f"too rough (~{new.cv_px:.0f} px, {good_dots}/{len(self._cal_pts)} dots usable). "
                                 "Face the camera with light on your face")
            self.cal = new
            if self.stream is not None:
                self.stream.event({"type": "calibration", "state": "done", "cv_px": round(new.cv_px)})
            self._pose_ref = None   # the guard follows from the new calibration pose
            self._refresh_pose = None
        except ValueError as e:
            self.toast(f"Calibration failed: {e}", 8)
            if self.stream is not None:
                self.stream.event({"type": "calibration", "state": "failed", "reason": str(e)})
            self.say("Calibration failed. Trying again.")
            QTimer.singleShot(3000, self.start_calibration)
            return
        self.cal.save()
        # Seed drift correction from the centre hold (see hold_offset): the fit alone
        # sat ~150-300 px too low on most bench sessions.
        self.recal.reset(hold_offset(self.cal, [v for _, v in self._hold_raw], (self.W / 2, self.H / 2)),
                         cal_fingerprint(self.cal))
        self.recal.save()
        # The personal head starts from this calibration's frames (see personal.py):
        # CAL_PER_DOT per dot, spread over the dot, because its ridge strength was
        # tuned with that many (more frames would silently weaken the regularisation).
        samples = []
        for pt, raw in self._cal_raw:
            raw = [s_ for s_ in raw if s_[2] is not None]
            for k in np.linspace(0, len(raw) - 1, min(len(raw), CAL_PER_DOT)).astype(int) if raw else []:
                samples.append((np.asarray(raw[k][2], float), *self.cal.predict(raw[k][1]), *pt))
        self.personal.set_calibration(samples, cal_fingerprint(self.cal))
        self.personal.save()

        def mapped(samples):
            ts = np.array([s_[0] for s_ in samples], dtype=float)
            xy = np.array([self.cal.predict(s_[1]) for s_ in samples], dtype=float).reshape(-1, 2)
            return ts, xy
        pts = [(pt, *mapped(raw)) for pt, raw in self._cal_raw if raw]
        hold = mapped(self._hold_raw) if self._hold_raw else None
        # cv_px (leave-one-dot-out), not the in-sample rmse: on the laptop webcam rmse said
        # ~30 px while the real error was ~230-410 px, which shrank the snap radius below
        # the real error. Jitter/tremor/hold above are bias-free, so the full model is fine there.
        self.profile = measure(pts, hold, self.cal.cv_px, self.S.timings.dwell_s)
        self.profile.save()
        self._apply_profile(self.profile)
        self.smooth.reset()
        self.median.reset()
        self.fix.reset()
        self.metrics.log("profile", self.profile.summary())
        cv = self.cal.cv_px
        quality = ("good" if cv < 150 else "usable - buttons will be snapped" if cv < 300
                   else "rough - add light on your face and recalibrate")
        self.toast(f"Calibrated ~{cv:.0f}px ({quality}). {self.profile.summary()}", 10)
        self.metrics.log("calibrated", f"cv={cv:.0f} rmse={self.cal.rmse_px:.0f} lam={self.cal.lam} "
                         f"hold_bias={self.bias[0]:+.0f},{self.bias[1]:+.0f}")
        self.say(f"Calibration done. Dwell time set to {self.profile.dwell_s:.1f} seconds. Look at Start to begin.")
        self.gest.mode = Mode.AWAKE
        # Gate: right after calibration the eyes are still wandering the screen. In the
        # first emulator run they "pressed" 3 things in 6 s that the user never meant.
        # Nothing outside this tile is selectable until the user looks at Start.
        self.show_panel(Panel("Ready", [[Item("Start", self.close_panel, color="#2b5a3a")]],
                              header="Calibrated. Look at Start when you're ready.", reflow=False))
        # The hold test ends with the eyes on the centre, where Start appears: without a
        # short hold-off the leftover stare would "press" Start before the user decides.
        self.dwell.hold_off(time.monotonic() + 1.0)

    # ------------------------------------------------------------------ tray
    def _make_tray(self) -> None:
        pm = QPixmap(64, 64)
        pm.fill(QColor(0, 0, 0, 0))
        p = QPainter(pm)
        p.setBrush(QColor("#3c82ff"))
        p.drawEllipse(4, 16, 56, 32)
        p.setBrush(QColor("white"))
        p.drawEllipse(22, 22, 20, 20)
        p.end()
        self.tray = QSystemTrayIcon(QIcon(pm), self.app)
        m = QMenu()
        for label, fn in [("Recalibrate", self.start_calibration), ("Open menu", self.open_menu),
                          ("Pointer: eyes", lambda: self.set_pointer_mode("gaze")),
                          ("Pointer: head", lambda: self.set_pointer_mode("head")),
                          ("Pointer: eyes + head", lambda: self.set_pointer_mode("hybrid")),
                          ("Recentre head", self.recentre_head),
                          ("Caregiver settings…", self._open_caregiver),
                          ("Open settings folder", self._open_settings),
                          ("Show/hide targets", self._toggle_targets),
                          ("AI target prediction on/off (A/B test)", self._toggle_prediction),
                          ("Start with Windows on/off", self._toggle_autostart), ("Quit", self.quit)]:
            a = QAction(label, m)
            a.triggered.connect(fn)
            m.addAction(a)
        self.tray.setContextMenu(m)
        self.tray.setToolTip("gazectl - eye control")
        self.tray.show()
        self._tray_menu = m

    def _toggle_prediction(self) -> None:
        """AI-off baseline for the evaluation: nearest-target snapping, no learned
        routine, no flow prior, no picker. Logged so metrics can split the runs."""
        on = not self.intent.use_prior
        self.intent.use_prior = on
        self.S.zoom_picker = on
        self.metrics.prediction = on
        self.toast(f"AI target prediction {'ON' if on else 'OFF (baseline)'}", 4)

    def _toggle_autostart(self) -> None:
        from . import autostart
        if autostart.is_installed():
            autostart.remove(); self.toast("gazectl will no longer start with Windows", 4)
        else:
            autostart.install(); self.toast("gazectl will start when you sign in to Windows", 4)

    def _toggle_targets(self) -> None:
        self.overlay.show_targets = not self.overlay.show_targets

    def _open_caregiver(self) -> None:
        from .caregiver import make_dialog
        self._care = make_dialog(self.S, on_saved=lambda: self.toast("Settings saved; restart gazectl to apply all", 5))
        self._care.show()

    def _open_settings(self) -> None:
        import os
        import subprocess
        path = str(data_dir())
        if sys.platform == "win32":
            os.startfile(path)  # noqa
        else:
            subprocess.Popen(["xdg-open" if sys.platform.startswith("linux") else "open", path])

    def quit(self) -> None:
        self.tracker.stop()
        self.tracker.wait(2000)
        self.app.quit()


def selftest() -> int:
    """Packaging check (installer CI and after install): the bundled models load and run."""
    import numpy as np
    import mediapipe as mp
    from mediapipe.tasks import python as mp_python
    from mediapipe.tasks.python import vision
    from .tracker import ensure_model
    opts = vision.FaceLandmarkerOptions(base_options=mp_python.BaseOptions(model_asset_path=str(ensure_model())),
                                        output_face_blendshapes=True)
    with vision.FaceLandmarker.create_from_options(opts) as lm:
        lm.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.zeros((480, 640, 3), np.uint8)))
    from .appearance import BlazeGaze
    BlazeGaze()
    print(f"gazectl selftest OK (data folder {data_dir()})")
    return 0


def main() -> None:
    if sys.platform == "win32":
        # Per-monitor DPI awareness before anything creates a window, so Qt, UIA and
        # pyautogui all agree on what a pixel is.
        try:
            import ctypes
            ctypes.windll.shcore.SetProcessDpiAwareness(2)
        except Exception:
            pass
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)   # it's a tray app; closing a panel must not exit
    import argparse
    ap = argparse.ArgumentParser(prog="gazectl")
    ap.add_argument("--mouse", action="store_true", help="test mode: mouse pointer acts as gaze, hold F8 = eyes closed")
    ap.add_argument("--selftest", action="store_true",
                    help="load the face and eye models on a blank picture, print OK and exit (no camera, no window)")
    args = ap.parse_args()
    if args.selftest:
        sys.exit(selftest())
    # One instance only: two copies would fight over the camera and both click.
    from PyQt6.QtCore import QLockFile
    lock = QLockFile(str(data_dir() / "gazectl.lock"))
    lock.setStaleLockTime(0)
    if not lock.tryLock(100):
        print("gazectl is already running", file=sys.stderr)
        sys.exit(0)
    ctl = Controller(app, mouse_mode=args.mouse)  # noqa: F841  (kept alive by the reference)
    sys.exit(app.exec())
