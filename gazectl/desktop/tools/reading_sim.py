"""Reading a long page with the eyes, simulated (docs/IMPROVEMENTS.md #11).

A reader goes down the page line by line (LINE_S per line, lines LINE_PX apart) with
the webcam gaze error of the bench sessions (tools/select_sim.py's model), smoothed
like the app's pointer. When the next line is below the screen they must scroll:
  strip  : one trip to the Scroll strip, measured at ~14.9 s per screen (scroll_sim)
  reading: gazectl/reading.py scrolls by itself
Reports seconds of not-reading per screen of text, lines pushed off the top before
they were read, and scrolls fired while the reader was not in the bottom third.

Run:  python -m tools.reading_sim [--mode reading|strip] [--lines 120] [--seed 0]
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.select_sim import FPS, H, W, Gaze, session_models  # noqa: E402

LINE_PX, LINE_S, TOP = 32.0, 2.4, 60.0
STRIP_S = 14.9   # tools/scroll_sim.py --panel --px 600: menu + strip + Done, per screen


def run(mode: str, lines: int, seed: int) -> dict:
    from gazectl.filters import Median2D, OneEuro2D
    from gazectl.reading import ReadingScroller
    rng = np.random.default_rng(seed)
    sess = session_models(0.67)
    st = dict(idle=0.0, lost=0, early=0, screens=0)
    gaze = Gaze(sess[seed % len(sess)], rng)
    med, smooth = Median2D(), OneEuro2D(min_cutoff=0.6, beta=0.01)
    rs = ReadingScroller(H); rs.on = mode == "reading"
    scroll, t, line, read = 0.0, 0.0, 0, set()
    while line < lines:
        y = TOP + line * LINE_PX - scroll
        if y > H - 20:   # the next line is off the bottom: the reader needs a scroll
            if mode == "strip":
                t += STRIP_S; st["idle"] += STRIP_S
                scroll += H - 2 * TOP; st["screens"] += 1
                continue
            y = H - 30   # waits, eyes at the bottom
            waiting = True
        else:
            waiting = False
        if y < 0:
            st["lost"] += 1; line += 1; continue
        x0 = 200 + rng.uniform(-20, 20)
        steps = int((0.3 if waiting else LINE_S) * FPS)
        for k in range(steps):
            t += 1 / FPS
            gaze.aim((x0 + (W - 400) * k / steps, y), same_look=k > 0)
            gx, gy = smooth(*med(*gaze.next(), t), t)
            if waiting:
                st["idle"] += 1 / FPS
            d = rs.update(t, gy)
            if d:
                if y < H * rs.BOTTOM:
                    st["early"] += 1
                scroll += d; st["screens"] += d / (H - 2 * TOP)
                for j in range(line):
                    pass
                # unread lines above the reader that left the top are lost
                st["lost"] += sum(1 for j in range(line + 1, lines) if TOP + j * LINE_PX - scroll < 0 and j not in read)
                break
        if not waiting:
            read.add(line); line += 1
    st["idle_per_screen"] = st["idle"] / max(1, st["screens"])
    st["minutes"] = t / 60
    return st


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", default="reading", choices=["reading", "strip"])
    ap.add_argument("--lines", type=int, default=120)
    ap.add_argument("--seed", type=int, default=0)
    a = ap.parse_args()
    s = run(a.mode, a.lines, a.seed)
    print(f"{a.mode}: {s['minutes']:.1f} min for {a.lines} lines, {s['idle_per_screen']:.1f} s not reading per screen, "
          f"{s['lost']} lines lost, {s['early']} early scrolls")


if __name__ == "__main__":
    main()
