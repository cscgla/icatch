"""Link-sized targets through the real pipeline: intent ranking, picker, zoom view.

Run:  python -m tools.zoom_sim [--model iris|cnn] [--n N] [--seed S]

A page of web links (18 px tall, 32 px line pitch, three columns - a news site or a
search result page) is offered as Chrome targets. The simulated user (same gaze model
as tools/select_sim.py) looks at one link; if the zoom view or the "Which one?" picker
opens, they look at the tile for that link. Counts: the right link clicked, a wrong
link clicked, or nothing within 15 s. Why a separate tool: the keyboard simulator has
only big tiles, and link-sized targets are where the gaze error (~150-220 px) is 10x
the target.
"""
from __future__ import annotations

import argparse
import os
import sys
import time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

from tools.select_sim import FPS, H, W, Gaze, make_controller, session_models  # noqa: E402


SETS: dict = {}   # --set name=value: Settings overrides, to compare variants
SETTLE_S = float(os.environ.get("SETTLE_S", 0.5))   # wander between links; 12 = idle long enough for idle_fps
SIZE = 18.0   # target height in px; --size: 18 = text links, 40-120 = app buttons / toolbar tiles


def page(rng) -> list:
    from gazectl.snapping import Target
    links = []
    pitch = SIZE * 32.0 / 18.0
    for col, x0 in enumerate((60, 560, 1060)):
        y = 140.0
        while y < H - 60:
            w = float(rng.integers(max(70, int(2 * SIZE)), 380))
            links.append(Target(f"l{len(links)}", x0, y, w, SIZE, label=f"link {len(links)}", source="chrome"))
            y += pitch
    return links


def run(model: str, n: int, seed: int) -> dict:
    rng = np.random.default_rng(seed)
    sessions = session_models(0.67 if model == "cnn" else 1.0)
    tmp = Path(os.environ.get("TEMP", "/tmp")) / f"zoomsim-{os.getpid()}"
    tmp.mkdir(exist_ok=True)
    os.environ["GAZECTL_HOME"] = str(tmp); os.environ["APPDATA"] = str(tmp)
    clock = [1000.0]
    time.monotonic = lambda: clock[0]
    from PyQt6.QtGui import QPixmap
    from gazectl import app as appmod
    from gazectl.gestures import Mode
    from gazectl.tracker import GazeFeatures
    st = dict(ok=0, wrong=0, miss=0, zooms=0, seconds=0.0)
    per_session = max(1, n // len(sessions))
    for si, sess in enumerate(sessions):
        gaze = Gaze(sess, rng)
        c = make_controller(gaze, model == "cnn")
        c.gest.mode = Mode.AWAKE
        for k, v in SETS.items():
            setattr(c.S, k, type(getattr(c.S, k))(v))
        k = c.S.dwell_spread_k   # read at construction: re-apply an override
        c.dwell.spread_px = k * 60.0 if k else None
        c.say = lambda *a, **k: None
        links = page(rng)
        c.bridge.targets = lambda links=links: links
        pm = QPixmap(10, 10); pm.fill()
        c._grab = lambda *a: pm
        last_lay = {}
        orig_layout = appmod.zoom_layout

        def capture(*a, **k):
            last_lay["v"] = orig_layout(*a, **k)   # to know which zoom tile is the wanted link
            return last_lay["v"]
        appmod.zoom_layout = capture
        clicked = []
        orig_select = c._select
        c._select = lambda t: clicked.append(t) if t.source != "overlay" else orig_select(t)
        for _ in range(per_session):
            want = links[rng.integers(len(links))]
            c.close_panel(); clicked.clear(); last_lay.clear()
            # settle between trials: the cursor wanders off for a moment
            p = (rng.uniform(0, W), rng.uniform(0, H))
            # a long pause = looking away from the screen (desk, room), so nothing is clicked
            gaze.aim(p if SETTLE_S <= 1 else (W / 2, 1.3 * H))
            t_settle = clock[0]
            while clock[0] - t_settle < SETTLE_S:
                clock[0] += 1 / (c.tracker.fps or FPS)
                c.on_sample(GazeFeatures(clock[0], *rng.normal(0, 0.01, 2), 0, 0, 0.5, 0.5, 0.3))
            c.close_panel(); c.dwell.reset(); clicked.clear(); last_lay.clear()
            goal = np.array(want.center, float); aim = goal.copy(); gaze.aim(aim)
            start = last_fix = clock[0]; shown = "?"; cur = want
            while not clicked and clock[0] - start < 15.0:
                clock[0] += 1 / (c.tracker.fps or FPS)
                blink = (clock[0] % 4.0) < 0.15
                c.on_sample(GazeFeatures(clock[0], *rng.normal(0, 0.01, 2), 0, 0, 0.5, 0.5, 0.05 if blink else 0.3))
                panel = c.overlay.panel
                title = panel.title if panel is not None else None
                if id(panel) != shown:   # the screen changed: look for the link in the new view
                    shown = id(panel)
                    if title == "Zoom" and last_lay.get("v") is not None:
                        st["zooms"] += 1
                        idx = next((i for i, (t, _) in enumerate(last_lay["v"].tiles) if t.id == want.id), None)
                        tgt = next((t for t in panel.targets if t.id == f"zoom:{idx}"), None) if idx is not None else None
                        tgt = tgt or next(t for t in panel.targets if t.id == "zoom:close")
                    elif title == "Which one?":
                        lab = c._pick_label(want)
                        tgt = next((t for t in panel.targets if t.label == lab), None) or \
                            next(t for t in panel.targets if t.label == "Close")
                    else:
                        tgt = want; last_lay.clear()
                    goal = np.array(tgt.center, float); aim = goal.copy(); gaze.aim(aim); last_fix = clock[0]
                    cur = tgt
                g = c.overlay.gaze
                # visual feedback, as in select_sim: drag the highlight over by looking aside
                if g is not None and clock[0] - last_fix > 0.6 and (c.snapped is None or c.snapped.id != cur.id):
                    aim = np.clip(aim + 0.6 * (goal - np.array(g)), [-0.05 * W, -0.05 * H], [1.05 * W, 1.05 * H])
                    gaze.aim(aim, same_look=True); last_fix = clock[0]
            st["seconds"] += clock[0] - start
            if not clicked:
                st["miss"] += 1
            elif clicked[0].id == want.id:
                st["ok"] += 1
            else:
                st["wrong"] += 1
        appmod.zoom_layout = orig_layout
    tot = st["ok"] + st["wrong"] + st["miss"]
    st["success"] = st["ok"] / tot
    st["wrong_rate"] = st["wrong"] / tot
    st["s_per_ok"] = st["seconds"] / max(1, st["ok"])
    return st


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="iris", choices=["iris", "cnn"])
    ap.add_argument("--n", type=int, default=40)
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--size", type=float, default=18.0)
    ap.add_argument("--set", action="append", default=[])
    a = ap.parse_args()
    global SIZE
    SIZE = a.size
    SETS.update(kv.split("=", 1) for kv in a.set)
    s = run(a.model, a.n, a.seed)
    print(f"{a.model}: links clicked right {s['success']:.0%}, wrong {s['wrong_rate']:.0%}, "
          f"{s['s_per_ok']:.1f} s per right click, zoom opened {s['zooms']}x "
          f"({s['ok']} ok / {s['wrong']} wrong / {s['miss']} none)")


if __name__ == "__main__":
    main()
