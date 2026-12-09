"""Camera self-check for the facial-gesture click (click_method = gesture | both).

Run:  python -m tools.gesture_check      (from desktop/, venv active; Ctrl+C to stop)

Prints the live jawOpen / browInnerUp scores, the resting level FaceClick has learned
for you, and CLICK whenever the gesture would click. Use it to see whether your own
mouth-open or eyebrow-raise clears the threshold (FaceClick.THRESH above rest, held
FaceClick.HOLD_S) while talking or blinking does not.
"""
from __future__ import annotations

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from gazectl.gestures import FaceClick  # noqa: E402
from gazectl.tracker import Tracker  # noqa: E402


def main() -> None:
    tr = Tracker(appearance=False)
    fc = FaceClick()
    last = 0.0
    try:
        while True:
            f = tr.read()
            t = time.monotonic()
            if f is None:
                continue
            click = fc.update(t, f.jaw_open, f.brow_up)
            if click or t - last > 0.25:
                last = t
                print(f"jaw {f.jaw_open:.2f} (rest {fc.rest['jaw']:.2f})  brow {f.brow_up:.2f} "
                      f"(rest {fc.rest['brow']:.2f})  need +{FaceClick.THRESH:.2f}" + ("   CLICK" if click else ""),
                      flush=True)
    except KeyboardInterrupt:
        pass
    finally:
        tr.close()


if __name__ == "__main__":
    main()
