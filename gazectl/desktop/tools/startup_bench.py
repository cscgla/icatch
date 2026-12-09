"""Time from launch to the first tracked frame, without a camera (docs/IMPROVEMENTS.md #17).

Starts gazectl the way main() does (import, QApplication, Controller), with the camera
replaced by recorded MPIIFaceGaze frames, and reports when the first frame with a face
reaches the Controller. Run each variant several times: the first run warms the disk.

Run:  python -m tools.startup_bench <MPIIFaceGaze dir>
"""
from __future__ import annotations

import os
import sys
import tempfile
import time

T0 = time.perf_counter()
from pathlib import Path  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def main() -> None:
    real_models = None
    try:
        from gazectl.config import data_dir
        real_models = data_dir() / "models"
    except Exception:
        pass
    os.environ["GAZECTL_HOME"] = tempfile.mkdtemp()
    if real_models is not None and (real_models / "face_landmarker.task").exists():
        # the installed app ships this model (assets/); without it the first run downloads
        import shutil
        from gazectl.config import data_dir
        (data_dir() / "models").mkdir(parents=True, exist_ok=True)
        shutil.copy(real_models / "face_landmarker.task", data_dir() / "models")
    import cv2
    img = cv2.resize(cv2.imread(str(next((Path(sys.argv[1]) / "p00" / "day01").glob("*.jpg")))), (640, 480))

    class Cap:
        def __init__(self, *a, **k): pass
        def set(self, *a): return True
        def isOpened(self): return True
        def read(self): return True, img.copy()
        def release(self): pass
    cv2.VideoCapture = Cap
    import gazectl.app as appmod
    t_import = time.perf_counter() - T0
    from PyQt6.QtWidgets import QApplication
    app = QApplication([])
    appmod.ChromeBridge.start = lambda self: None
    c = appmod.Controller(app)
    t_ctl = time.perf_counter() - T0
    first, anyf = [], []
    c.tracker.sample.connect(lambda f: (anyf.append(time.perf_counter() - T0) if not anyf else None,
                                        first.append(time.perf_counter() - T0) if f is not None and not first else None))
    while not first and time.perf_counter() - T0 < 30:
        app.processEvents()
        time.sleep(0.005)
    c.tracker.stop() if hasattr(c.tracker, "stop") else None
    print(f"import {t_import:.2f} s, window {t_ctl:.2f} s, first frame {anyf[0] if anyf else float('nan'):.2f} s, first face frame {first[0] if first else float('nan'):.2f} s", flush=True)
    os._exit(0)


if __name__ == "__main__":
    main()
