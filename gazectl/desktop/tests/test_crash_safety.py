"""Fault injection for docs/IMPROVEMENTS.md #18."""
import time

import numpy as np


def test_corrupt_settings_do_not_crash(tmp_path, monkeypatch):
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path))
    from gazectl.config import Settings, data_dir
    s = Settings.load(); s.dwell_override_s = 1.3; s.save()
    (data_dir() / "settings.json").write_text("{ not json", encoding="utf-8")
    s2 = Settings.load()
    assert s2.dwell_override_s == 1.3          # restored from the backup


def test_corrupt_calibration_restored_from_backup(tmp_path, monkeypatch):
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path))
    from gazectl.calibration import Calibration
    from gazectl.config import data_dir
    cal = Calibration(np.zeros(3), np.zeros(3), np.zeros(4), np.ones(4), 0.3, 100.0, 150.0)
    cal.ref_pose = (0.0, 0.0)
    for v in (101.0, 102.0, 103.0, 104.0):
        cal.rmse_px = v; cal.save()
    assert len(list(data_dir().glob("calibration.json.bak*"))) == 3
    (data_dir() / "calibration.json").write_text("garbage", encoding="utf-8")
    back = Calibration.load()
    assert back is not None and back.rmse_px == 104.0


def test_tracker_thread_survives_an_exception(monkeypatch, qapp=None):
    from PyQt6.QtWidgets import QApplication
    app = QApplication.instance() or QApplication([])
    import gazectl.tracker as tm
    from gazectl.app import TrackerThread
    state = {"n": 0}

    class Fake:
        def __init__(self, *a, **k): pass
        def read(self):
            state["n"] += 1
            if state["n"] == 3:
                raise RuntimeError("camera unplugged")
            return object()
        def close(self): pass
    monkeypatch.setattr(tm, "Tracker", Fake)
    th = TrackerThread(0, False); th.fps = 100
    got = []
    th.sample.connect(lambda f: got.append(f))
    th.start()
    t0 = time.monotonic()
    while sum(g is not None for g in got) < 6 and time.monotonic() - t0 < 5:
        app.processEvents(); time.sleep(0.01)
    th._running = False; th.wait(2000)
    assert sum(g is not None for g in got) >= 6   # frames kept coming after the error
