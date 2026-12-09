"""Gaze accuracy bench: measures how well gazectl knows where you are looking.

Run:  python -m tools.gaze_bench [--hd]     (from desktop/, with the venv active; --hd = 1280x720 camera)

A full-screen dot test, about 70 s:
  1. 9 calibration dots          -> fit the per-user model (as the app does)
  2. 8 validation dots           -> held-out error: the number that matters
  3. 5 s steady stare at centre  -> jitter
  4. "lean a little" + 8 dots    -> how much small head movement hurts

Raw MediaPipe landmarks for every frame are saved to data/bench/<time>.npz, so model
changes can be scored offline on the same recordings (see tools/gaze_eval.py).
Press Esc to abort.
"""
from __future__ import annotations

import sys
import time
from pathlib import Path

import numpy as np
from PyQt6.QtCore import QThread, QTimer, Qt, pyqtSignal
from PyQt6.QtGui import QColor, QFont, QPainter
from PyQt6.QtWidgets import QApplication, QWidget

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from gazectl.config import data_dir  # noqa: E402
from gazectl.tracker import Tracker  # noqa: E402

SETTLE, COLLECT = 0.8, 1.4


def grid(w: int, h: int, fx: list[float], fy: list[float]) -> list[tuple[int, int]]:
    return [(int(x * w), int(y * h)) for y in fy for x in fx]


class Grabber(QThread):
    frame = pyqtSignal(object)

    def __init__(self) -> None:
        super().__init__()
        self.running = True

    def run(self) -> None:
        tr = Tracker(0)
        cv2, mp = tr._cv2, tr._mp
        if "--hd" in sys.argv:   # test: does a sharper picture of the iris help?
            tr.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
            tr.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
        last = 0
        while self.running:
            ok, bgr = tr.cap.read()
            t = time.monotonic()
            if not ok:
                continue
            rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            img = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            ts = max(int(t * 1000), last + 1); last = ts
            res = tr.landmarker.detect_for_video(img, ts)
            if res.face_landmarks:
                lm = np.array([[p.x, p.y, p.z] for p in res.face_landmarks[0]], dtype=np.float32)
                m = (np.array(res.facial_transformation_matrixes[0], dtype=np.float32)
                     if res.facial_transformation_matrixes else np.eye(4, dtype=np.float32))
                # BlazeGaze output too (appearance.py), so the CNN model can be scored on
                # our own recordings - the frames themselves are never saved.
                cnn = np.full(2, np.nan, np.float32)
                if tr.cnn is not None:
                    out = tr.cnn(rgb, lm[:, :2].astype(np.float64), m.astype(np.float64))
                    if out is not None:
                        cnn = out.astype(np.float32)
                self.frame.emit((t, lm, m, bgr.shape[1], bgr.shape[0], len(res.face_landmarks), cnn))
            else:
                self.frame.emit((t, None, None, bgr.shape[1], bgr.shape[0], 0, None))
        tr.close()


class Bench(QWidget):
    def __init__(self) -> None:
        super().__init__()
        scr = QApplication.primaryScreen().geometry()
        self.W, self.H = scr.width(), scr.height()
        cal = grid(self.W, self.H, [0.08, 0.5, 0.92], [0.08, 0.5, 0.92])
        val = grid(self.W, self.H, [0.25, 0.75], [0.25, 0.75]) + \
            grid(self.W, self.H, [0.3, 0.7], [0.5]) + grid(self.W, self.H, [0.5], [0.2, 0.8])
        # phases: (name, points, message shown before)
        self.plan = [("cal", cal, "Follow the green dot with your eyes. Keep your head still."),
                     ("val", val, "Keep following the dot."),
                     ("stare", [(self.W // 2, self.H // 2)], "Stare at the dot for 5 seconds."),
                     ("move", val, "Lean a little to one side, then follow the dot again.")]
        self.pi, self.di = 0, 0
        self.t0 = time.monotonic() + 3.0
        self.msg = self.plan[0][2]
        self.rec: list[tuple] = []
        self.g = Grabber()
        self.g.frame.connect(self.on_frame)
        self.g.start()
        self.timer = QTimer(self, timeout=self.tick)
        self.timer.start(16)
        self.setCursor(Qt.CursorShape.BlankCursor)
        self.showFullScreen()

    def cur(self):
        name, pts, _ = self.plan[self.pi]
        return name, pts[self.di]

    def dur(self) -> float:
        return 5.0 if self.plan[self.pi][0] == "stare" else SETTLE + COLLECT

    def on_frame(self, fr) -> None:
        t, lm, m, w, h, nf, cnn = fr
        if self.pi >= len(self.plan):
            return
        dt = t - self.t0
        name, (x, y) = self.cur()
        collecting = dt >= (SETTLE if name != "stare" else 0.5)
        self.rec.append((t, name if collecting and dt >= 0 else "-", self.di, x, y, lm, m, w, h, nf, cnn))

    def tick(self) -> None:
        now = time.monotonic()
        if now - self.t0 >= self.dur():
            self.di += 1
            self.t0 = now
            if self.di >= len(self.plan[self.pi][1]):
                self.pi += 1; self.di = 0
                if self.pi >= len(self.plan):
                    self.finish(); return
                self.msg = self.plan[self.pi][2]
                self.t0 = now + 2.5   # time to read the instruction
        self.update()

    def paintEvent(self, _e) -> None:
        p = QPainter(self)
        p.fillRect(self.rect(), QColor(20, 20, 26))
        if self.pi >= len(self.plan):
            return
        p.setPen(QColor(230, 230, 230)); p.setFont(QFont("Segoe UI", 20))
        p.drawText(self.rect().adjusted(0, 40, 0, 0), Qt.AlignmentFlag.AlignHCenter, self.msg)
        _, (x, y) = self.cur()
        dt = time.monotonic() - self.t0
        r = 22 if dt < 0 else max(6, 22 - 16 * min(1, dt / self.dur()))
        p.setBrush(QColor(60, 220, 120)); p.setPen(Qt.PenStyle.NoPen)
        p.drawEllipse(int(x - r), int(y - r), int(2 * r), int(2 * r))
        p.setBrush(QColor(0, 0, 0)); p.drawEllipse(x - 3, y - 3, 6, 6)

    def keyPressEvent(self, e) -> None:
        if e.key() == Qt.Key.Key_Escape:
            self.finish(save=False)

    def finish(self, save: bool = True) -> None:
        self.timer.stop(); self.g.running = False; self.g.wait(3000)
        if save:
            out = data_dir() / "bench"; out.mkdir(exist_ok=True)
            path = out / time.strftime("%Y%m%d-%H%M%S" + ("-hd" if "--hd" in sys.argv else "") + ".npz")
            ok = [r for r in self.rec if r[5] is not None]
            np.savez_compressed(
                path, screen=np.array([self.W, self.H]),
                t=np.array([r[0] for r in self.rec]), phase=np.array([r[1] for r in self.rec]),
                idx=np.array([r[2] for r in self.rec]), tx=np.array([r[3] for r in self.rec]),
                ty=np.array([r[4] for r in self.rec]), face=np.array([r[5] is not None for r in self.rec]),
                nfaces=np.array([r[9] for r in self.rec]),
                lm=np.stack([r[5] for r in ok]) if ok else np.zeros((0, 478, 3)),
                mat=np.stack([r[6] for r in ok]) if ok else np.zeros((0, 4, 4)),
                cnn=np.stack([r[10] for r in ok]) if ok else np.zeros((0, 2)),
                wh=np.array([self.rec[0][7], self.rec[0][8]]) if self.rec else np.array([640, 480]))
            print(f"saved {path}")
        QApplication.quit()


def main() -> None:
    app = QApplication(sys.argv)
    _b = Bench()
    app.exec()


if __name__ == "__main__":
    main()
