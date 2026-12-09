"""CPU cost of the tracking pipeline per frame, on recorded frames (no camera).

Runs gazectl.tracker.Tracker.process (MediaPipe face landmarks + the eye model) on a
few hundred MPIIFaceGaze frames of one person, in VIDEO mode as the app does, and
reports CPU seconds per frame -> CPU % of one core at a given frame rate. Used for
docs/IMPROVEMENTS.md #16 (idle frame rate) and #17 (start-up time).

Run:  python -m tools.cpu_bench <MPIIFaceGaze dir> [--subject p00] [--n 300]
"""
from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("images", type=Path)
    ap.add_argument("--subject", default="p00")
    ap.add_argument("--n", type=int, default=300)
    a = ap.parse_args()
    import cv2
    files = sorted((a.images / a.subject).glob("day01/*.jpg"))[: a.n]
    frames = [cv2.resize(cv2.imread(str(f)), (640, 480)) for f in files]   # the app's capture size
    t0, c0 = time.perf_counter(), time.process_time()
    import gazectl.tracker as tm
    real = cv2.VideoCapture
    cv2.VideoCapture = lambda *a_, **k: type("Cap", (), {"set": lambda *x: True, "isOpened": lambda s: True,
                                                          "release": lambda s: None})()
    tr = tm.Tracker(0, True)
    cv2.VideoCapture = real
    print(f"start-up: {time.perf_counter() - t0:.2f} s wall, {time.process_time() - c0:.2f} s CPU")
    for i in range(10):   # warm-up
        tr.process(frames[i], 0.033 * i)
    c0, w0 = time.process_time(), time.perf_counter()
    for i, fr in enumerate(frames):
        tr.process(fr, 1.0 + 0.033 * i)
    cpu = (time.process_time() - c0) / len(frames)
    wall = (time.perf_counter() - w0) / len(frames)
    print(f"per frame: {1000 * cpu:.1f} ms CPU, {1000 * wall:.1f} ms wall; "
          f"30 fps = {100 * 30 * cpu:.0f}% of a core, 15 fps = {100 * 15 * cpu:.0f}%, 5 fps = {100 * 5 * cpu:.0f}%")


if __name__ == "__main__":
    main()
