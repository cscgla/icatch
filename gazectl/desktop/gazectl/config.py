"""User-tunable settings and where gazectl keeps its files.

Everything a caregiver might need to adjust lives here, because ALS / stroke users
differ hugely in how long they can hold a fixation or a blink, and a wrong default
either makes the tool unusable (too slow) or dangerous (accidental clicks).

All files (settings, calibration, user profile, word history, metrics, downloaded
models, logs) live in ONE folder, by default ``desktop/data`` next to the code, so the
whole product is self-contained: copy the folder and you have moved everything.
Set ``GAZECTL_HOME`` to put the data somewhere else (tests use this).
"""
from __future__ import annotations

import json
import logging
import os
import sys
import shutil
from dataclasses import asdict, dataclass, field
from pathlib import Path

log = logging.getLogger("gazectl")

# Dev runs (python -m gazectl): desktop/data next to the code, as before.
# Installed app (PyInstaller build, sys.frozen): %LOCALAPPDATA%\gazectl, because the
# program folder is read-only under Program Files and is replaced on every update.
if getattr(sys, "frozen", False):
    DEFAULT_HOME = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "gazectl"
else:
    DEFAULT_HOME = Path(__file__).resolve().parents[1] / "data"
_migrated = False


def _legacy_dir() -> Path | None:
    base = os.environ.get("APPDATA")
    return Path(base) / "gazectl" if base else None


def data_dir() -> Path:
    global _migrated
    env = os.environ.get("GAZECTL_HOME")
    p = Path(env) if env else DEFAULT_HOME
    p.mkdir(parents=True, exist_ok=True)
    if not env and not _migrated:
        _migrated = True
        _migrate_legacy(p)
    return p


def models_dir() -> Path:
    p = data_dir() / "models"
    p.mkdir(parents=True, exist_ok=True)
    return p


def _migrate_legacy(dst: Path) -> None:
    """Older versions kept data in %APPDATA%/gazectl. Copy it in once so a user's
    calibration and word history survive the move; the old folder is left untouched."""
    old = _legacy_dir()
    if old is None or not old.is_dir() or old.resolve() == dst.resolve():
        return
    for f in old.iterdir():
        target = (dst / "models" / f.name) if f.suffix == ".task" else dst / f.name
        if f.is_file() and not target.exists():
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, target)
            log.info("migrated %s -> %s", f, target)


def read_json(path: Path, default):
    """Load JSON, surviving a corrupt file (power cut mid-write, hand edit gone wrong).
    The bad file is kept as *.corrupt for the caregiver instead of crashing the app,
    which for this user would mean losing their only way to use the computer."""
    if not path.exists() and not _backups(path):
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        log.error("could not read %s (%s); trying backups", path, e)
        if path.exists():
            try:
                path.replace(path.with_suffix(path.suffix + ".corrupt"))
            except OSError:
                pass
        # The newest backup that reads (docs/IMPROVEMENTS.md #18): a corrupt calibration
        # would otherwise mean recalibrating before the user can do anything at all.
        for b in _backups(path):
            try:
                data = json.loads(b.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            log.warning("restored %s from %s", path.name, b.name)
            return data
        return default


BACKUPS = 3


def _backups(path: Path) -> list[Path]:
    return [b for b in (path.with_suffix(path.suffix + f".bak{i}") for i in range(1, BACKUPS + 1)) if b.exists()]


def write_json(path: Path, data, indent: int | None = None, backup: bool = False) -> None:
    """Atomic write: temp file + rename, so a crash never leaves half a file."""
    tmp = path.with_suffix(path.suffix + ".tmp")
    text = json.dumps(data, indent=indent)
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)
    if backup:
        # The last BACKUPS distinct versions, .bak1 = this one: a file corrupted later
        # (disk error, hand edit) comes back as it was last written.
        b1 = path.with_suffix(path.suffix + ".bak1")
        try:
            same = b1.exists() and b1.read_text(encoding="utf-8") == text
        except OSError:
            same = False
        if not same:
            for i in range(BACKUPS, 1, -1):
                prev = path.with_suffix(path.suffix + f".bak{i - 1}")
                if prev.exists():
                    os.replace(prev, path.with_suffix(path.suffix + f".bak{i}"))
            b1.write_text(text, encoding="utf-8")


@dataclass
class Timings:
    wake_s: float = 2.0            # look at screen this long to wake from sleep
    # Fixation on a target this long = tap. 1.6 s, not 1.0: in the round 2 live test the
    # user could not react before things fired. The calibration profile tunes it within
    # 1.2-2.2 s; Settings.dwell_override_s pins it.
    dwell_s: float = 1.6
    long_blink_min_s: float = 0.5  # shorter closures are natural blinks and must be ignored
    long_blink_max_s: float = 1.5  # longer than this is "eyes resting", not a confirm
    back_s: float = 1.0            # look off the left edge this long = Back
    scroll_s: float = 0.6          # look at top/bottom band this long to start scrolling
    scroll_repeat_s: float = 0.45
    pause_s: float = 3.0           # eyes closed this long toggles pause
    emergency_s: float = 2.0       # look off the right edge this long = start emergency countdown
    emergency_cancel_s: float = 5.0
    sleep_after_s: float = 30.0    # no face this long -> back to low-power sleep
    action_cooldown_s: float = 0.8  # after any action, ignore dwell briefly (prevents double taps)


@dataclass
class Settings:
    timings: Timings = field(default_factory=Timings)
    camera_index: int = 0
    awake_fps: int = 30
    sleep_fps: int = 5
    snap_radius_px: int = 160          # webcam gaze error is ~100-200 px; snapping hides that
    edge_band_frac: float = 0.05       # top/bottom 5% of the screen are scroll zones
    ear_closed: float = 0.18           # eye aspect ratio below this = eye closed (re-tuned at calibration)
    external_dwell_needs_confirm: bool = False  # True = dwell only arms, long blink fires (safest)
    zoom_picker: bool = True           # ask (big tiles) when the model isn't sure which target is meant
    confirm_below: float = 0.6         # ...i.e. when the top target's probability is below this
    # Confidence-gated direct click (app._direct_ok), measured with tools/zoom_sim.py --size:
    # 96 px buttons 4.9 -> 4.1 s per click, wrong 0% -> 0% (eye model); links and 64 px unchanged.
    # 0.9 skipped almost nothing; size 0.3 let 64 px through and doubled wrong clicks.
    # Confidence-gated direct click (app._direct_ok), measured with tools/zoom_sim.py --size:
    # 96 px buttons 4.9 -> 4.1 s per click, wrong 0% both (eye model); links and 64 px
    # unchanged. p 0.9 skipped almost nothing; size 0.3 let 64 px through and doubled wrong.
    dwell_spread_k: float = 1.5        # ring restarts when gaze strays k x jitter during a dwell (0 = off); docs/IMPROVEMENTS.md #1
    scroll_panel: bool = True          # menu Scroll… opens a side strip with repeating arrows (IMPROVEMENTS #10)
    high_contrast: bool = False        # black / white / yellow tiles (IMPROVEMENTS #19)
    large_text: bool = False           # labels 1.3x
    speak_selections: bool = False     # say each tile's name as it is selected
    direct_select_p: float = 0.8       # skip the zoom when the top target is this likely... (1.0 = never)
    direct_select_size: float = 0.5    # ...and at least this many times the gaze error (cal.cv_px) tall and wide
    intent_prior: bool = True          # False = AI-off baseline (nearest target, no learned flow)
    big_payment: float = 500.0         # first payments at/above this get the slow, warned confirm
    tts_enabled: bool = True
    stt_enabled: bool = True
    ai_model: str = "claude-opus-5-5"
    emergency_webhook: str = ""        # e.g. https://ntfy.sh/<your-secret-topic>
    emergency_message: str = "EMERGENCY: gazectl user needs help now."
    bridge_port: int = 8765
    # Local gaze stream for web apps (gazestream.py): off by default; only these page
    # origins get samples (shell-style wildcards).
    gaze_stream: bool = False
    gaze_stream_port: int = 8766
    gaze_stream_origins: list = field(default_factory=lambda: ["http://localhost:*", "http://127.0.0.1:*"])
    log_metrics: bool = True
    # --- calm cursor (see fixation.py): the cursor moves only when the gaze settles ---
    fixation_filter: bool = True
    fixation_radius_px: float = 90.0   # minimum; the profile raises it to 1.5 x the user's shake
    fixation_min_s: float = 0.10
    glide_s: float = 0.08
    # Light One Euro pre-smoothing; the fixation filter does the calming.
    # Measured (Dec 2026 round 3, tools/gaze_diag.py + a sweep on 4 bench recordings):
    # the old 0.25 Hz / 0.001 cutoff (a ~0.6 s time constant) plus 0.15 s onset and
    # 0.15 s glide made the cursor arrive ~360 ms (p90 400-690 ms) after the eyes, so it
    # trailed the user's look. 2.0 / 0.01 with 0.10 s onset, 0.08 s glide and a 90 px
    # radius floor: 250 ms (p90 281 ms), cursor shake while staring unchanged (~2-3 px).
    # The radius floor rises from 60 to 90 px because the lighter smoothing leaves more
    # raw webcam noise, which must not read as "the eyes moved".
    smooth_min_cutoff: float = 2.0
    smooth_beta: float = 0.01
    smooth_median_n: int = 5          # outlier-rejecting median before One Euro (filters.Median2D); 1 = off
    dwell_override_s: float = 0.0      # > 0 pins the dwell; 0 = from the calibration profile
    # --- edge gestures: OFF by default. In the round 2 live test the gaze kept landing
    # on the screen edges: ~20 unwanted scrolls, 3 Backs and 2 emergency alerts. Back,
    # Scroll and Emergency are tiles in the blue-dot menu instead. ---
    edge_back: bool = False
    edge_scroll: bool = False
    edge_emergency: bool = False
    # --- zoom view instead of the "Which one?" text picker (see zoom.py) ---
    zoom_view: bool = True
    auto_reaim: bool = True            # one-dot re-aim after a lasting head-pose change (app._check_head)
    # Centre the zoom on the intent-weighted mean of the likely targets, for users whose
    # gaze error (cal.cv_px) is at most this. tools/zoom_sim.py, 18 px links, 120 trials:
    # eye model (cv 150) 85 -> 92% right, wrong 2 -> 0%; iris model (cv 220) 62 -> 45%,
    # because with a large error the probability spreads over too many links.
    zoom_center_posterior_px: float = 180.0
    # Off (default): every look at a web/app target with others nearby goes through the
    # zoom view first (look, zoom, pick a big tile). On: old behaviour, a confident look
    # clicks straight through. See Controller._maybe_pick.
    precise_cursor: bool = False
    click_method: str = "dwell"   # "dwell", "gesture" (open mouth / raise eyebrows) or "both"
    # "groups" (default): pick one of 6 big letter groups, then the letter from a row of
    # 5 big tiles (OptiKey-style two-step). tools/select_sim.py, CNN error level, 8
    # phrases: wrong selections 4.5 -> 0.5 per min, 1.27 -> 1.82 words/min vs "grid"
    # (7x4 letters on one screen): two big looks beat one small one.
    # "onestep" (default): each group look adds the group to the word and the word is
    # decoded from the sequence (predict.decode); "Spell…" falls back to two-step for
    # unknown words. select_sim, held-out sentences, 6 seeds: 3.28 -> 4.30 words/min,
    # timeouts 45 -> 2, false selections 0.8 -> 1.5 per min (each costs one ⌫).
    kb_layout: str = "onestep"
    # --- pointer: "gaze" (eyes), "head" (head joystick, see headpointer.py) or
    # "hybrid" (a gaze fixation jumps the cursor near the target, the head fine-tunes) ---
    # Pretrained eye-appearance CNN as extra calibration inputs (appearance.py). Measured
    # on MPIIFaceGaze people it was never trained on: 4.9 -> 3.3 deg after moving,
    # 4.6 -> 2.9 deg same session (tools/dataset_eval.py). ~3 ms/frame on CPU.
    appearance_model: bool = True
    pointer_mode: str = "gaze"
    head_speed: float = 1.0            # multiplier; raise as the user gets comfortable
    head_max_px_s: float = 500.0
    head_dead_zone: float = 0.015      # fraction of the camera frame
    hybrid_jump_px: float = 250.0      # gaze fixation this far from the cursor -> jump there
    # Named tasks for the with/without-AI comparison. The same name must be run both
    # ways or the comparison is apples to oranges; timestamps can't pair runs up.
    demo_tasks: list = field(default_factory=lambda: [
        "Reply on WhatsApp", "Search YouTube", "Open an email", "Find bus times", "Other task"])

    @classmethod
    def load(cls) -> "Settings":
        f = data_dir() / "settings.json"
        raw = read_json(f, None)   # a hand edit gone wrong used to crash the app at start
        if not isinstance(raw, dict):
            s = cls()
            s.save()  # write defaults so the caregiver has a file to edit
            return s
        t = Timings(**{k: v for k, v in raw.pop("timings", {}).items() if k in Timings.__dataclass_fields__})
        s = cls(**{k: v for k, v in raw.items() if k in cls.__dataclass_fields__})
        s.timings = t
        return s

    def save(self) -> None:
        write_json(data_dir() / "settings.json", asdict(self), indent=2, backup=True)
