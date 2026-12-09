"""Scrolling a page with the eyes, simulated (docs/IMPROVEMENTS.md #10).

Task: move the page down by --px pixels (a section further down an article), then
carry on reading. Old way: menu dot -> menu -> "Scroll down" (300 px), repeated.
--panel: menu dot -> menu -> "Scroll..." -> Page down while a whole screen is left,
then the repeating arrow, then Done. Reports seconds per task, unintended selections
and how far off the final position is. Same gaze model as tools/select_sim.py.

Run:  python -m tools.scroll_sim --model cnn [--panel] [--px 2500] [--n 8] [--seed 0]
"""
from __future__ import annotations

import argparse
import os
import sys
import time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.select_sim import FPS, H, W, Gaze, make_controller, session_models  # noqa: E402


def run(model: str, panel: bool, px: int, n: int, seed: int) -> dict:
    rng = np.random.default_rng(seed)
    sessions = session_models(0.67 if model == "cnn" else 1.0)
    tmp = Path(os.environ.get("TEMP", "/tmp")) / f"scrollsim-{os.getpid()}"
    tmp.mkdir(exist_ok=True)
    os.environ["GAZECTL_HOME"] = str(tmp); os.environ["APPDATA"] = str(tmp)
    clock = [1000.0]
    time.monotonic = lambda: clock[0]
    from PyQt6.QtCore import QTimer
    real_shot = QTimer.singleShot
    from gazectl.gestures import Mode
    from gazectl.tracker import GazeFeatures
    st = dict(seconds=0.0, stray=0, off=0.0, done=0)
    for i in range(n):
        gaze = Gaze(sessions[i % len(sessions)], rng)
        QTimer.singleShot = real_shot   # start-up timers stay timers (they would recalibrate)
        c = make_controller(gaze, model == "cnn")
        QTimer.singleShot = staticmethod(lambda ms, fn: fn())   # the menu's 250 ms delay: run now
        c.S.scroll_panel = panel
        c.gest.mode = Mode.AWAKE
        c.say = lambda *a, **k: None
        c.open_ai_tiles = lambda: None   # no network from a stray look
        c.max_cols = 0   # the default 6-tile menu
        moved = [0]
        c.bridge._clients = [object()]   # "connected"
        c.bridge.targets = lambda: [c.overlay.menu_dot]   # a page with nothing else to click
        c.bridge.scroll = lambda d: (moved.__setitem__(0, moved[0] + d), True)[1]
        t0 = clock[0]
        while clock[0] - t0 < 180:
            left = px - moved[0]
            p = c.overlay.panel
            title = p.title if p is not None else None
            if title is None:
                if left < 150:
                    break
                want = "menu"
            elif title == "Menu":
                want = "Scroll…" if panel else "Scroll down"
            elif title == "Scroll":
                has_pg = any(t.label == "Page down" for t in c._targets())
                want = "Page down" if has_pg and left >= 0.85 * H else "▼" if left >= 150 else "Done"
            elif title == "Ready":
                want = "Start"
            else:
                want = "Close"
            tgts = c._targets()
            tgt = next((t for t in tgts if (t.id == "menu" if want == "menu" else t.label == want)), None)
            if tgt is None:   # a paged menu: turn the page
                tgt = next((t for t in tgts if t.label.startswith("More")), None)
            if tgt is None:
                print("no", want, title, [t.label for t in tgts], file=sys.stderr); break
            gaze.aim(tgt.center); aim = np.array(tgt.center, float); last_fix = clock[0]
            fired = []
            orig = c._select
            c._select = lambda t, orig=orig: (fired.append(t), orig(t))
            start = clock[0]
            while not fired and clock[0] - start < 10:
                clock[0] += 1 / FPS
                c.on_sample(GazeFeatures(clock[0], *rng.normal(0, 0.01, 2), 0, 0, 0.5, 0.5, 0.3))
                g = c.overlay.gaze
                if g is not None and clock[0] - last_fix > 0.6 and (c.snapped is None or c.snapped.id != tgt.id):
                    aim = np.clip(aim + 0.6 * (np.array(tgt.center) - np.array(g)), [-0.05 * W, -0.05 * H], [1.05 * W, 1.05 * H])
                    gaze.aim(aim, same_look=True); last_fix = clock[0]
            c._select = orig
            if fired and fired[0].id != tgt.id:
                st["stray"] += 1
        st["seconds"] += clock[0] - t0
        st["off"] += abs(px - moved[0])
        st["done"] += abs(px - moved[0]) < 300
    return {k: v / n for k, v in st.items()}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="cnn", choices=["iris", "cnn"])
    ap.add_argument("--panel", action="store_true")
    ap.add_argument("--px", type=int, default=2500)
    ap.add_argument("--n", type=int, default=8)
    ap.add_argument("--seed", type=int, default=0)
    a = ap.parse_args()
    s = run(a.model, a.panel, a.px, a.n, a.seed)
    print(f"{'panel' if a.panel else 'menu'}: {s['seconds']:.1f} s per task, {s['stray']:.2f} stray selections, "
          f"{s['off']:.0f} px off, {s['done']:.0%} within 300 px")


if __name__ == "__main__":
    main()
