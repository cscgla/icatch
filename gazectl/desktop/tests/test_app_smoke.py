"""End-to-end smoke test of the real Controller with a fake camera and fake mouse.

It drives synthetic "eyes" through: calibration -> wake -> look at the menu dot ->
open Keyboard -> type "hi" -> Insert, and checks the OS-level calls that result.
Runs headless (QT_QPA_PLATFORM=offscreen). What it can't test: real webcam accuracy.
"""
import os
import sys
import time
import types

import numpy as np
import pytest

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")


class FakePyAutoGUI(types.ModuleType):
    def __init__(self):
        super().__init__("pyautogui")
        self.calls = []
        self.FAILSAFE = True
        self.PAUSE = 0.1

    def __getattr__(self, name):
        if name.startswith("__"):
            raise AttributeError(name)
        return lambda *a, **k: self.calls.append((name, a))


@pytest.fixture
def ctl(tmp_path, monkeypatch):
    monkeypatch.setenv("APPDATA", str(tmp_path))
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path))  # never read or write the real user data
    fake = FakePyAutoGUI()
    monkeypatch.setitem(sys.modules, "pyautogui", fake)
    from PyQt6.QtWidgets import QApplication
    app = QApplication.instance() or QApplication([])
    from gazectl import app as appmod
    monkeypatch.setattr(appmod.TrackerThread, "start", lambda self: None)  # no camera
    monkeypatch.setattr(appmod.ChromeBridge, "start", lambda self: None)   # keep port 8765 free
    monkeypatch.setattr(appmod.Speaker, "say", lambda self, text, interrupt=False: None)
    c = appmod.Controller(app)
    c._fake = fake
    return c


class Clock:
    def __init__(self):
        self.t = 1000.0


def feats_for(x, y, W, H, ear=0.3):
    """Synthetic eye model: iris ratio is a smooth function of screen position."""
    from gazectl.tracker import GazeFeatures
    h = (x / W - 0.5) * 0.3
    v = (y / H - 0.5) * 0.15
    return GazeFeatures(t=0, h=h, v=v, yaw=0, pitch=0, tx=0.5, ty=0.5, ear=ear)


def feed(c, clock, monkeypatch, x, y, secs, ear=0.3):
    rng = np.random.default_rng(int(clock.t))
    for _ in range(int(secs * 30)):
        clock.t += 1 / 30
        f = feats_for(x + rng.normal(0, 25), y + rng.normal(0, 25), c.W, c.H, ear)
        c.on_sample(f)


def test_calibrate_menu_keyboard_insert(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    # calibration (first run starts it automatically after 1.5 s; call directly)
    c.start_calibration()
    feed(c, clock, monkeypatch, *c._cal_pts[0], 3.0)     # the 3 s spoken intro
    for (x, y) in c._cal_pts:
        feed(c, clock, monkeypatch, x, y, 2.034)            # settle 0.7 + collect 1.3, +1 frame to advance
    assert c.calibrating, "the hold test follows the 9 dots"
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 5.0)
    assert c.cal is not None and not c.calibrating, "calibration should finish"
    assert c.cal.rmse_px < 80
    # The profile was measured and applied. Synthetic noise is 25 px per axis, still.
    p = c.profile
    assert p is not None and 15 < p.jitter_px < 40 and p.drift_px_s < 40, p
    assert p.hold_s > 3.5 and c.dwell.dwell_s == p.dwell_s and c.intent.sigma_px == p.sigma_px, p

    # Calibration ends on a Start gate: nothing else can be clicked until it's chosen.
    assert c.overlay.panel is not None and c.overlay.panel.title == "Ready"
    start = c.overlay.panel.targets[0]
    feed(c, clock, monkeypatch, *start.center, 0.8)
    assert c.overlay.panel is not None, "the leftover stare must not press Start during the hold-off"
    feed(c, clock, monkeypatch, *start.center, 3.0)
    assert c.overlay.panel is None
    # Look at the corner menu dot for > dwell time (+ smoothing lag and fixation settle).
    d = c.overlay.menu_dot
    feed(c, clock, monkeypatch, *d.center, 2.5)
    assert c.overlay.panel is not None and c.overlay.panel.title == "Menu"

    c.S.kb_layout = "groups"   # this test walks the two-step keyboard (one-step: see below)
    # Find the Keyboard tile and dwell on it
    kb = next(t for t in c.overlay.panel.targets if t.label == "Keyboard")
    feed(c, clock, monkeypatch, *kb.center, 3.0)    # cooldown + settle + profile dwell (>= 1.2 s)
    assert c.overlay.panel.title == "Keyboard"

    for letter in "HI":
        group = next(t for t in c.overlay.panel.targets if letter in t.label.split(" "))   # step 1: the group
        feed(c, clock, monkeypatch, *group.center, 3.0)
        key = next(t for t in c.overlay.panel.targets if t.label == letter)                # step 2: the letter
        feed(c, clock, monkeypatch, *key.center, 1.6)
        feed(c, clock, monkeypatch, *key.center, 1.6)   # dwell + cooldown; ensure one press
        feed(c, clock, monkeypatch, c.W / 2, 80, 0.8)    # look at the header (no target) to reset
    assert c.typed.lower() == "hi", c.typed
    typed = c.typed
    ins = next(t for t in c.overlay.panel.targets if t.label == "Insert")
    feed(c, clock, monkeypatch, *ins.center, 3.0)
    assert c.overlay.panel is None
    assert c.typed == ""
    assert typed  # something was typed


def test_back_gesture_presses_alt_left(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.calibration import Calibration
    feats, tg = [], []
    for (x, y) in c._cal_pts:
        for _ in range(30):
            feats.append(feats_for(x, y, c.W, c.H).vector() + np.random.normal(0, 0.001, 12))
            tg.append((x, y))
    c.cal = Calibration.fit(feats, tg, [0.3] * len(feats))
    c.gest.edges["left"] = True   # edge gestures are opt-in now (Settings.edge_back)
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 2.5)  # wake
    assert c.gest.mode.value == "awake"
    feed(c, clock, monkeypatch, -150, c.H / 2, 2.5)
    assert ("hotkey", ("alt", "left")) in c._fake.calls


def test_edge_gestures_are_off_by_default(ctl, monkeypatch):
    # Round 2 live test: gaze landing on the edges fired ~20 scrolls, 3 Backs and the
    # emergency alert twice. By default, looking off any edge does nothing.
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    _fit_identity(c)
    assert not (c.S.edge_back or c.S.edge_scroll or c.S.edge_emergency)
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 2.5)  # wake
    for x, y in ((-150, c.H / 2), (c.W + 150, c.H / 2), (c.W / 2, 5), (c.W / 2, c.H - 5)):
        feed(c, clock, monkeypatch, x, y, 4.0)
    assert not [k for k in c._fake.calls if k[0] in ("hotkey", "scroll")], c._fake.calls
    assert c.gest.emergency_deadline is None


def test_menu_emergency_needs_confirm_then_counts_down(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    fired = []
    monkeypatch.setattr(c, "fire_emergency", lambda: fired.append(1))
    c.open_menu()
    em = next(t for t in c.overlay.panel.targets if t.label == "EMERGENCY")
    assert em.risky, "the tile only arms; a long blink confirms"
    c.arm_emergency()                     # what the confirmed tile does
    assert c.gest.emergency_deadline is not None and not fired, "a countdown first, so it can be cancelled"


def test_drift_correction_learns_offset(ctl, monkeypatch):
    """Calibration is off by +120 px in x; after a few selections the bias should absorb it."""
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.calibration import Calibration
    feats, tg = [], []
    for (x, y) in c._cal_pts:
        for _ in range(30):
            feats.append(feats_for(x, y, c.W, c.H).vector() + np.random.normal(0, 0.001, 12))
            tg.append((x - 120, y))          # calibration learned a mapping shifted 120 px left
    c.cal = Calibration.fit(feats, tg, [0.3] * len(feats))
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 2.5)  # wake
    from gazectl.snapping import Target
    tgt = Target("b", 800, 500, 80, 40, source="uia")
    monkeypatch.setattr(c.uia, "targets", lambda: [tgt])
    for _ in range(8):
        feed(c, clock, monkeypatch, 840, 520, 1.9)       # user looks at the button's centre
        feed(c, clock, monkeypatch, 840, 900, 0.5)       # and away
    assert 70 < c.bias[0] < 170, c.bias


def test_mouse_mode_opens_menu(tmp_path, monkeypatch):
    monkeypatch.setenv("APPDATA", str(tmp_path))
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path))  # never read or write the real user data
    monkeypatch.setitem(sys.modules, "pyautogui", FakePyAutoGUI())
    from PyQt6.QtWidgets import QApplication
    app = QApplication.instance() or QApplication([])
    from gazectl import app as appmod
    from gazectl.tracker import GazeFeatures
    monkeypatch.setattr(appmod.MouseThread, "start", lambda self: None)
    monkeypatch.setattr(appmod.ChromeBridge, "start", lambda self: None)
    c = appmod.Controller(app, mouse_mode=True)
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)

    def hold(x, y, secs, closed=False):
        for _ in range(int(secs * 30)):
            clock.t += 1 / 30
            c.on_sample(GazeFeatures(clock.t, x, y, 0, 0, 0.5, 0.5, 0.05 if closed else 0.3))
    hold(500, 500, 2.5)                       # wake
    hold(*c.overlay.menu_dot.center, 2.5)     # smoothing lag + settle + 1.6 s default dwell
    assert c.overlay.panel is not None and c.overlay.panel.title == "Menu"
    c.gest.edges["left"] = True               # edge Back is opt-in (Settings.edge_back)
    hold(-150, 500, 2.3)                      # off left edge = Back = close panel
    assert c.overlay.panel is None


def test_dense_links_open_picker_then_click_choice(ctl, monkeypatch):
    """Wikipedia-style: four 18 px links stacked within the gaze error. Dwelling must
    open the "Which one?" picker (not click a guess), and picking a tile must click
    exactly that element through the Chrome bridge."""
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.calibration import Calibration
    from gazectl.snapping import Target
    feats, tg = [], []
    for (x, y) in c._cal_pts:
        for _ in range(30):
            feats.append(feats_for(x, y, c.W, c.H).vector() + np.random.normal(0, 0.001, 12))
            tg.append((x, y))
    c.cal = Calibration.fit(feats, tg, [0.3] * len(feats))
    links = [Target(f"c{i}", 600, 400 + i * 22, 120, 18, label=f"link {i}", source="chrome") for i in range(4)]
    clicked = []
    monkeypatch.setattr(c.bridge, "targets", lambda: links)
    monkeypatch.setattr(c.bridge, "click", lambda tid: clicked.append(tid) or True)
    c.S.zoom_view = False   # this test covers the text-picker fallback; zoom has its own test
    feed(c, clock, monkeypatch, c.W / 2, c.H - 200, 2.5)   # wake, away from the links
    feed(c, clock, monkeypatch, 660, 444, 2.4)              # dwell in the middle (lag + settle + dwell)
    assert clicked == [], "an ambiguous dwell must not click a guess"
    assert c.overlay.panel is not None and c.overlay.panel.title == "Which one?"
    tile = next(t for t in c.overlay.panel.targets if t.label == "link 3")
    feed(c, clock, monkeypatch, *tile.center, 3.0)   # cooldown + smoothing lag + settle + dwell
    assert clicked == ["c3"], clicked and c.overlay.panel is None


def test_isolated_link_clicks_without_picker(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.calibration import Calibration
    from gazectl.snapping import Target
    feats, tg = [], []
    for (x, y) in c._cal_pts:
        for _ in range(30):
            feats.append(feats_for(x, y, c.W, c.H).vector() + np.random.normal(0, 0.001, 12))
            tg.append((x, y))
    c.cal = Calibration.fit(feats, tg, [0.3] * len(feats))
    links = [Target("a", 600, 400, 120, 18, label="alone", source="chrome"),
             Target("b", 1200, 900, 120, 18, label="far", source="chrome")]
    clicked = []
    monkeypatch.setattr(c.bridge, "targets", lambda: links)
    monkeypatch.setattr(c.bridge, "click", lambda tid: clicked.append(tid) or True)
    feed(c, clock, monkeypatch, c.W / 2, c.H - 100, 2.5)
    feed(c, clock, monkeypatch, 660, 409, 2.6)
    assert clicked == ["a"] and c.overlay.panel is None


def _fit_identity(c):
    from gazectl.calibration import Calibration
    feats, tg = [], []
    for (x, y) in c._cal_pts:
        for _ in range(30):
            feats.append(feats_for(x, y, c.W, c.H).vector() + np.random.normal(0, 0.001, 12))
            tg.append((x, y))
    c.cal = Calibration.fit(feats, tg, [0.3] * len(feats))


def test_payment_needs_the_slider_never_a_dwell(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.snapping import Target
    _fit_identity(c)
    pay = Target("p1", 300, 300, 140, 50, label="Pay", source="chrome", risky=True,
                 payload={"ctx": "Pay to Mum. Amount $20"})
    c.risk.history = [{"site": "", "amount": 25, "recipient": "Mum"}]   # Mum is a known payee
    clicked = []
    monkeypatch.setattr(c.bridge, "targets", lambda: [pay])
    monkeypatch.setattr(c.bridge, "click", lambda tid: clicked.append(tid) or True)
    feed(c, clock, monkeypatch, 400, 600, 2.5)            # wake
    feed(c, clock, monkeypatch, *pay.center, 3.0)         # long dwell on Pay
    assert clicked == [], "a dwell alone must never pay"
    assert c.slider is not None and c.overlay.panel.title == "Slide to pay"
    segs = sorted((t for t in c.overlay.panel.targets if t.id.startswith("panel:0:")), key=lambda t: t.x)
    feed(c, clock, monkeypatch, *segs[0].center, 0.8)
    feed(c, clock, monkeypatch, *segs[1].center, 0.8)
    feed(c, clock, monkeypatch, 400, 60, 1.2)             # looks away (header) mid-slide -> slider resets
    assert c.slider["step"] == 0 and clicked == []
    for sg in segs:
        feed(c, clock, monkeypatch, *sg.center, 0.8)
    assert clicked == ["p1"] and c.slider is None
    assert c.risk.history and c.risk.history[-1]["amount"] == 20.0


def test_unusual_payment_gets_warning_and_forced_pause(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.snapping import Target
    _fit_identity(c)
    pay = Target("p2", 300, 300, 140, 50, label="Transfer", source="chrome", risky=True,
                 payload={"ctx": "URGENT police case. Transfer to Officer Lim. Amount S$4,800"})
    monkeypatch.setattr(c.bridge, "targets", lambda: [pay])
    monkeypatch.setattr(c.bridge, "click", lambda tid: True)
    feed(c, clock, monkeypatch, 400, 600, 2.5)
    feed(c, clock, monkeypatch, *pay.center, 3.0)
    assert c.slider is not None and c.slider["risk"].level == "high" and c.slider["steps"] == 6
    assert "Unusual" in c.overlay.panel.title
    # During the forced pause only Cancel is selectable.
    assert all(t.id.startswith("panel:1:") for t in c._targets())


def test_second_face_blocks_clicks(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.snapping import Target
    _fit_identity(c)
    btn = Target("b", 300, 300, 140, 50, label="Open", source="chrome")
    clicked = []
    monkeypatch.setattr(c.bridge, "targets", lambda: [btn])
    monkeypatch.setattr(c.bridge, "click", lambda tid: clicked.append(tid) or True)
    feed(c, clock, monkeypatch, 400, 600, 2.5)
    orig = feats_for

    def two_faces(*a, **k):
        f = orig(*a, **k)
        f.n_faces = 2
        return f
    monkeypatch.setitem(globals(), "feats_for", two_faces)
    feed(c, clock, monkeypatch, *btn.center, 3.0)
    assert clicked == [] and "more than one face" in c.overlay.lock
    monkeypatch.setitem(globals(), "feats_for", orig)
    feed(c, clock, monkeypatch, *btn.center, 3.0)
    assert clicked == ["b"] and c.overlay.lock == ""



def test_voice_plan_types_then_stops_at_payment_slider(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from PyQt6.QtCore import QTimer
    from gazectl.snapping import Target
    monkeypatch.setattr(QTimer, "singleShot", lambda ms, fn: fn())   # run the step chain synchronously
    amt = Target("amt", 100, 100, 200, 40, label="Amount", source="chrome", payload={"editable": True})
    pay = Target("pay", 100, 200, 120, 40, label="Pay", source="chrome", risky=True, payload={"ctx": "Amount $20"})
    typed, clicked = [], []
    monkeypatch.setattr(c.bridge, "set_text", lambda tid, txt: typed.append((tid, txt)) or True)
    monkeypatch.setattr(c.bridge, "click", lambda tid: clicked.append(tid) or True)
    plan = {"summary": "Pay Mum $20", "possible": True,
            "steps": [{"action": "type", "element_id": "amt", "text": "20"},
                      {"action": "click", "element_id": "pay", "text": ""}]}
    c._show_plan("pay mum 20 dollars", plan, {"amt": amt, "pay": pay})
    do_it = next(i for i in c.overlay.panel.items_by_id.values() if i.label.startswith("Do it"))
    do_it.action()
    assert typed == [("amt", "20")] and clicked == [], "voice must never press Pay itself"
    assert c.slider is not None and c.slider["tgt"].id == "pay"


def test_shaky_profile_pages_the_menu_with_big_tiles(ctl):
    c = ctl
    c.max_cols = 2
    c.open_menu()
    p = c.overlay.panel
    assert len(p.targets) == 4 and min(t.h for t in p.targets) > c.H / 3     # 2x2, big tiles
    more = next(i for i in p.items_by_id.values() if i.label.startswith("More"))
    more.action()
    assert c.overlay.panel is not p and len(c.overlay.panel.targets) == 4


def test_picker_names_unlabelled_controls_by_type_and_place(ctl):
    # Round 2 live test: a picker of two tiles that both read "unlabelled" cannot be answered.
    from gazectl.snapping import Target
    c = ctl
    assert c._pick_label(Target("a", 10, 10, 40, 20, label="Save")) == "Save"
    t = Target("b", c.W - 60, 10, 40, 20, source="uia", payload={"type": "ButtonControl"})
    assert c._pick_label(t) == "Button, top right"
    assert c._pick_label(Target("c", c.W / 2, c.H / 2, 10, 10)) == "item, middle centre"


def test_dense_links_open_zoom_then_click_choice(ctl, monkeypatch):
    """Same dense links, default settings: the zoom view opens (magnified picture,
    links outlined where they are), and looking at one clicks that real element."""
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from PyQt6.QtGui import QPixmap
    from gazectl.snapping import Target
    _fit_identity(c)
    links = [Target(f"c{i}", 600, 400 + i * 22, 120, 18, label=f"link {i}", source="chrome") for i in range(4)]
    clicked = []
    monkeypatch.setattr(c.bridge, "targets", lambda: links)
    monkeypatch.setattr(c.bridge, "click", lambda tid: clicked.append(tid) or True)
    monkeypatch.setattr(c, "_grab", lambda x, y, w, h: QPixmap(w, h))
    feed(c, clock, monkeypatch, c.W / 2, c.H - 200, 2.5)
    feed(c, clock, monkeypatch, 660, 444, 2.4)
    assert clicked == [] and c.overlay.panel is not None and c.overlay.panel.zoom is not None
    tile = next(t for t in c.overlay.panel.targets if t.label == "link 3")
    assert tile.h >= 70, "a 18 px link becomes a tile bigger than the gaze error"
    feed(c, clock, monkeypatch, *tile.center, 3.0)
    assert clicked == ["c3"] and c.overlay.panel is None


def test_zoom_closes_when_looking_away(ctl, monkeypatch):
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from PyQt6.QtGui import QPixmap
    from gazectl.snapping import Target
    _fit_identity(c)
    links = [Target(f"c{i}", 600, 400 + i * 22, 120, 18, label=f"link {i}", source="chrome") for i in range(4)]
    monkeypatch.setattr(c.bridge, "targets", lambda: links)
    monkeypatch.setattr(c.bridge, "click", lambda tid: True)
    monkeypatch.setattr(c, "_grab", lambda x, y, w, h: QPixmap(w, h))
    feed(c, clock, monkeypatch, c.W / 2, c.H - 200, 2.5)
    feed(c, clock, monkeypatch, 660, 444, 2.4)
    assert c.overlay.panel is not None and c.overlay.panel.zoom is not None
    dx, dy, dw, dh = c.overlay.panel.zoom[1]
    feed(c, clock, monkeypatch, c.W / 2, dy + dh + 80 if dy + dh + 80 < c.H else 5, 2.5)   # off the picture
    assert c.overlay.panel is None


def test_head_pointer_mode_steers_to_the_menu_without_calibration(ctl, monkeypatch):
    """Head mode: no calibration needed; turning the head moves the cursor, holding
    still at neutral lets the dwell complete."""
    from gazectl.tracker import GazeFeatures
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    c.cal = None
    c.S.pointer_mode = "head"

    def head(tx, ty, secs):
        for _ in range(int(secs * 30)):
            clock.t += 1 / 30
            c.on_sample(GazeFeatures(clock.t, 0, 0, 0, 0, tx, ty, 0.3))
    head(0.5, 0.5, 2.5)                       # neutral captured, wakes
    assert c.gest.mode.value == "awake"
    head(0.43, 0.43, 2.5)                     # nose to image-left + up = cursor right + up
    x, y = c.head.pos
    assert x > c.W - 120 and y < 120, c.head.pos
    head(0.5, 0.5, 2.5)                       # back to neutral: cursor rests on the menu dot
    assert c.overlay.panel is not None and c.overlay.panel.title == "Menu"


def test_head_turned_far_from_calibration_pauses_selection(ctl, monkeypatch):
    """With the head >25 deg off the calibration pose the gaze estimate is much worse
    (see Controller._head_turned), so the dwell must not complete there."""
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.calibration import Calibration
    feats, tg = [], []
    for (x, y) in c._cal_pts:
        for _ in range(30):
            feats.append(feats_for(x, y, c.W, c.H).vector() + np.random.normal(0, 0.001, 12))
            tg.append((x, y))
    c.cal = Calibration.fit(feats, tg, [0.3] * len(feats))
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 2.5)  # wake
    from gazectl.snapping import Target
    tgt = Target("b", c.W * 0.4, c.H * 0.4, 80, 40, source="uia")
    monkeypatch.setattr(c.uia, "targets", lambda: [tgt])
    selected = []
    orig = c._select
    monkeypatch.setattr(c, "_select", lambda t: (selected.append(t.id), orig(t)))
    clicks = lambda: [s for s in selected if s == "b"]
    ref = c._pose_ref or c.cal.ref_pose
    c._pose_ref = (ref[0] - 0.6, ref[1])               # head suddenly 34 deg off the reference pose
    feed(c, clock, monkeypatch, *tgt.center, 4.0)
    assert not clicks()
    c._pose_ref = ref                                  # facing the screen again
    feed(c, clock, monkeypatch, *tgt.center, 4.0)
    assert clicks()
    # a lasting new posture is accepted after a while instead of locking the user out
    c._pose_ref = (ref[0] - 0.6, ref[1])
    selected.clear()
    feed(c, clock, monkeypatch, c.W * 0.2, c.H * 0.2, 40.0)
    feed(c, clock, monkeypatch, *tgt.center, 4.0)
    assert clicks()


def test_cnn_calibration_without_cnn_output_recalibrates(ctl, monkeypatch):
    """Calibrated with the CNN, then the CNN stops producing output: recalibrate
    (falls back to the iris model) instead of leaving the user with no cursor."""
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.calibration import Calibration
    feats, tg = [], []
    for (x, y) in c._cal_pts:
        for _ in range(30):
            f = feats_for(x, y, c.W, c.H).vector()
            f[9], f[10] = x / c.W, y / c.H
            feats.append(f + np.random.normal(0, 0.001, 12)); tg.append((x, y))
    c.cal = Calibration.fit(feats, tg, [0.3] * len(feats), model="geo+cnn")
    started = []
    from gazectl import app as appmod
    monkeypatch.setattr(appmod.QTimer, "singleShot", lambda ms, fn: started.append(fn))
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 3.5)   # frames without CNN output (NaN)
    assert c.overlay.gaze is None
    assert any(getattr(fn, "__name__", "") == "start_calibration" for fn in started)


def test_menu_first_page_offers_earlier_ai_tiles_for_this_screen(ctl, monkeypatch):
    from gazectl.ai_tiles import Tile
    c = ctl
    # The screen key is the real foreground window's name, which changes under a test run
    # on a live desktop (another window takes focus): pin it.
    monkeypatch.setattr(c, "_screen_key", lambda: "Chat - Mum")
    c._show_tiles([Tile("Reply to Mum", "click", "x", "", False)], {}, c._screen_key())
    c.open_menu()
    labels = [t.label for t in c.overlay.panel.targets]
    assert labels[0] == "Reply to Mum" and "Keyboard" in labels


def test_lasting_head_move_triggers_one_dot_reaim(ctl, monkeypatch):
    """After a lasting posture change a single centre dot re-aims the cursor (half of
    its measured offset goes into recal's prior), instead of a full recalibration."""
    c = ctl
    clock = Clock()
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    from gazectl.calibration import Calibration
    feats, tg = [], []
    for (x, y) in c._cal_pts:
        for _ in range(30):
            feats.append(feats_for(x, y, c.W, c.H).vector() + np.random.normal(0, 0.001, 12))
            tg.append((x, y))
    c.cal = Calibration.fit(feats, tg, [0.3] * len(feats))
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 2.5)
    assert c._refresh is None and c.overlay.calib_point is None
    ref = c.cal.ref_pose
    c._refresh_pose = (ref[0] - 0.3, ref[1])            # the head is now 17 deg off
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 3.5)
    assert c._refresh is not None and c.overlay.calib_point == (c.W // 2, c.H // 2)
    prior = c.recal.prior
    feed(c, clock, monkeypatch, c.W / 2 + 200, c.H / 2, 3.0)   # the gaze now lands 200 px right
    assert c._refresh is None and c.overlay.calib_point is None
    assert c.recal.prior[0] - prior[0] < -50             # shifted left, toward the dot
    feed(c, clock, monkeypatch, c.W / 2, c.H / 2, 5.0)
    assert c._refresh is None                            # the new pose is the reference now


def test_onestep_keyboard_decodes_words_and_spells_unknown_ones(ctl):
    c = ctl
    c.S.kb_layout = "onestep"
    c.typed = ""
    c.open_keyboard()
    from gazectl.app import KEY_GROUPS
    grp = lambda ch: next(g for g in KEY_GROUPS if ch in g)
    for ch in "need":
        c._kb_seq_add(grp(ch))
    labels = [t.label for t in c.overlay.panel.targets]
    assert "need" in labels and c.typed == ""                 # decoded, not yet typed
    assert c.overlay.panel.header.startswith("need")
    c._kb_key(" ")                                            # space takes the top word
    assert c.typed == "need " and c._kb_seq == []
    c._kb_seq_add(grp("w")); c._kb_seq_add(grp("q"))
    c._kb_back()                                              # ⌫ drops the last group only
    assert c._kb_seq == [grp("w")] and c.typed == "need "
    c._kb_spell_word()                                        # a name: spell it two-step
    assert not c._kb_onestep() and c._kb_seq == []
    c._kb_key("z"); c._kb_key("o"); c._kb_key(" ")
    assert c.typed == "need zo " and c._kb_onestep()          # spelling ends with the word
