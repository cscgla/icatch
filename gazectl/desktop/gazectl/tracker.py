"""Camera -> MediaPipe Face Landmarker -> per-frame gaze features.

Three kinds of features, all fed to the per-user calibration (calibration.py):
  * where the iris sits relative to the eye corners (h, v) - moves with eye rotation
  * head pose and the head ray (head_ray): where the face points on the screen plane,
    which already accounts for where the head is
  * optionally, the output of a pretrained eye-appearance CNN (appearance.py), which
    reads the pixels of the eye region rather than a few landmark points
We do not compute a full 3D eye-gaze ray from the iris: at 640x480 the iris is
~10-15 px wide and a geometric eyeball model is dominated by noise.
"""
from __future__ import annotations

import sys
import time
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from .lowlight import face_brightness

from .config import models_dir

MODEL_URL = ("https://storage.googleapis.com/mediapipe-models/face_landmarker/"
             "face_landmarker/float16/1/face_landmarker.task")

# Landmark indices (MediaPipe 478-point mesh). Each eye's corner pair is listed
# image-left -> image-right so the horizontal ratio has the same sign for both eyes
# and averaging them cancels rather than reinforces noise.
R_EYE_CORNERS = (33, 133)
L_EYE_CORNERS = (362, 263)
R_IRIS, L_IRIS = 468, 473
# 6-point EAR sets: p1, p2, p3, p4, p5, p6 (corners at p1/p4, lids at p2,p3 / p6,p5)
R_EAR = (33, 160, 158, 133, 153, 144)
L_EAR = (362, 385, 387, 263, 373, 380)
NOSE_TIP = 1


@dataclass
class GazeFeatures:
    t: float
    h: float        # horizontal iris position, ~-0.2 (looking image-left) .. +0.2
    v: float        # vertical iris offset from the corner line, normalised by eye width
    yaw: float      # head yaw (radians)
    pitch: float    # head pitch (radians)
    tx: float       # face position in frame (0..1) - covers the user slumping in the chair
    ty: float
    ear: float      # eye aspect ratio, mean of both eyes; small = closed
    n_faces: int = 1  # faces in view; >1 locks control (safety.FaceGuard)
    clipped: bool = False  # face runs off the edge of the camera picture (see is_clipped)
    # Head ray (see head_ray): where the face's forward direction meets the camera
    # plane, in cm from the camera, and the face's distance from the camera in cm.
    hx: float = 0.0
    hy: float = 0.0
    dist: float = 0.0
    # BlazeGaze CNN output (appearance.py); NaN when the CNN is off or failed this frame
    cnn_x: float = float("nan")
    cnn_y: float = float("nan")
    cnn_h: object = None          # BlazeGaze's 16-d last hidden layer (personal.py); not in vector()
    lum: float = -1.0             # face brightness 0-255 (lowlight.py); not in vector()
    lid_u: float = float("nan")   # upper-eyelid height above the eye-corner line, in eye widths
    # MediaPipe blendshape scores 0..1 for facial-gesture clicks (gestures.FaceClick);
    # not part of vector(): the gaze model never sees them.
    jaw_open: float = 0.0
    brow_up: float = 0.0

    def vector(self) -> np.ndarray:
        return np.array([self.h, self.v, self.yaw, self.pitch, self.tx, self.ty, self.hx, self.hy, self.dist,
                         self.cnn_x, self.cnn_y, self.lid_u])


def ensure_model() -> Path:
    p = models_dir() / "face_landmarker.task"
    bundled = Path(__file__).resolve().parent / "assets" / "face_landmarker.task"
    if not p.exists() and bundled.exists():
        return bundled   # the installed app ships the model: no download on first run
    if not p.exists():
        # One-time ~3.7 MB download. After this the tool works fully offline,
        # which matters because camera frames must never leave the device.
        urllib.request.urlretrieve(MODEL_URL, p)
    return p


def _ear(pts: np.ndarray, idx: tuple[int, ...]) -> float:
    p1, p2, p3, p4, p5, p6 = (pts[i] for i in idx)
    return float((np.linalg.norm(p2 - p6) + np.linalg.norm(p3 - p5)) / (2 * np.linalg.norm(p1 - p4) + 1e-6))


def _eye_ratio(pts: np.ndarray, corners: tuple[int, int], iris: int) -> tuple[float, float]:
    a, b = pts[corners[0]], pts[corners[1]]
    axis = b - a
    width = np.linalg.norm(axis) + 1e-6
    u = axis / width
    n = np.array([-u[1], u[0]])  # perpendicular, so head roll doesn't leak into "vertical"
    rel = pts[iris] - (a + b) / 2
    return float(rel @ u / width), float(rel @ n / width)


def _yaw_pitch(m: np.ndarray) -> tuple[float, float]:
    r = m[:3, :3]
    yaw = float(np.arctan2(-r[2, 0], np.hypot(r[0, 0], r[1, 0])))
    pitch = float(np.arctan2(r[2, 1], r[2, 2]))
    return yaw, pitch


def head_ray(m: np.ndarray) -> tuple[float, float, float]:
    """Intersect the face's forward ray with the camera plane (z = 0).

    MediaPipe's facial transformation matrix maps its canonical face (which looks along
    +z) into camera space in cm (x right, y up, the face at z ~ -30..-70). The face's
    forward direction is the matrix's third column, its position the translation. A
    laptop/monitor screen is (nearly) the plane of the camera, so this hit point is where
    the head is pointing ON THE SCREEN, in cm - and unlike raw yaw/pitch it already
    accounts for where the head IS: sliding 10 cm sideways while looking at the same
    spot changes yaw and position together, and the hit point stays put.
    Returns (hx, hy, distance), all in cm; zeros if the face is turned away.
    """
    r, t = m[:3, :3], m[:3, 3]
    f = r[:, 2]
    if f[2] < 0.3 or t[2] > -5:
        return 0.0, 0.0, 0.0
    k = -t[2] / f[2]
    return float(t[0] + k * f[0]), float(t[1] + k * f[1]), float(-t[2])


EYE_POINTS = sorted(set(R_EAR) | set(L_EAR) | set(range(468, 478)))   # eye outlines + irises


def is_clipped(lms, margin: float = 0.01) -> bool:
    """True when an EYE is cut off by the picture: one of EYE_POINTS lies within
    `margin` of an edge (normalised; MediaPipe extrapolates hidden points past 0..1).
    Calibration holds its dot only then (or with no face), not merely because the face
    is off-centre: an off-centre crop (the Android emulator's) put a usable face at nose
    x ~0.9, and the old nose-in-25-75% gate held dot 1 forever. Eyes only: there the
    cheek was cut off but both eyes were visible, and the eyes are all we measure."""
    return any(not (margin <= lms[i].x <= 1 - margin and margin <= lms[i].y <= 1 - margin) for i in EYE_POINTS)


R_LID = (33, 133, 159)   # eye corners, upper-lid centre
L_LID = (362, 263, 386)


def _lid(pts: np.ndarray, idx) -> float:
    """Upper-lid centre's signed height above the corner line, in eye widths. The lid
    follows the eye up and down (see calibration.phi_y for what it buys)."""
    a, b, u = (pts[i] for i in idx)
    d = b - a
    wdt = float(np.hypot(*d)) + 1e-6
    n = np.array([d[1], -d[0]]) / wdt          # unit normal of the corner line
    return float((u - a) @ n) / wdt


def features_from_landmarks(lms, w: int, h: int, matrix: np.ndarray | None, t: float) -> GazeFeatures:
    """Pure function so it can be unit-tested without a camera."""
    pts = np.array([[p.x * w, p.y * h] for p in lms], dtype=np.float64)
    rh, rv = _eye_ratio(pts, R_EYE_CORNERS, R_IRIS)
    lh, lv = _eye_ratio(pts, L_EYE_CORNERS, L_IRIS)
    yaw, pitch = _yaw_pitch(matrix) if matrix is not None else (0.0, 0.0)
    hx, hy, dist = head_ray(matrix) if matrix is not None else (0.0, 0.0, 0.0)
    ear = (_ear(pts, R_EAR) + _ear(pts, L_EAR)) / 2
    return GazeFeatures(t=t, h=(rh + lh) / 2, v=(rv + lv) / 2, yaw=yaw, pitch=pitch,
                        tx=lms[NOSE_TIP].x, ty=lms[NOSE_TIP].y, ear=ear, clipped=is_clipped(lms),
                        hx=hx, hy=hy, dist=dist, lid_u=(_lid(pts, R_LID) + _lid(pts, L_LID)) / 2)


class Tracker:
    """Owns the camera and the landmarker. Not thread-safe: use from one worker thread."""

    def __init__(self, camera_index: int = 0, appearance: bool = True) -> None:
        import cv2
        import mediapipe as mp
        from mediapipe.tasks import python as mp_python
        from mediapipe.tasks.python import vision

        self._cv2, self._mp = cv2, mp
        # CAP_DSHOW opens instantly on Windows; the default MSMF backend can take
        # 5-10 s and sometimes picks the IR camera on Windows Hello laptops.
        backend = cv2.CAP_DSHOW if sys.platform == "win32" else cv2.CAP_ANY
        self.cap = cv2.VideoCapture(camera_index, backend)
        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        if not self.cap.isOpened():
            raise RuntimeError(f"Camera {camera_index} could not be opened (in use by another app?)")
        opts = vision.FaceLandmarkerOptions(
            base_options=mp_python.BaseOptions(model_asset_path=str(ensure_model())),
            running_mode=vision.RunningMode.VIDEO,  # VIDEO mode tracks between frames: faster + steadier than IMAGE
            # 2, not 1: we must *know* when a second person is in view so the safety
            # lock can engage. Costs ~3 ms per frame on a laptop CPU.
            num_faces=2,
            output_facial_transformation_matrixes=True,
            # Blendshapes for the Project Gameface-style "open mouth / raise eyebrows =
            # click" option; ~1 ms extra on a laptop CPU.
            output_face_blendshapes=True,
        )
        self.landmarker = vision.FaceLandmarker.create_from_options(opts)
        self._last_ts = 0
        # Pretrained eye-appearance CNN (see appearance.py): ~3 ms per frame on CPU.
        # If onnxruntime or the model is missing we just run without it.
        self.cnn = None
        if appearance:
            try:
                from .appearance import BlazeGaze
                self.cnn = BlazeGaze()
            except Exception as e:  # noqa: BLE001
                print(f"appearance model unavailable, continuing without it: {e}", file=sys.stderr)

    def read(self) -> GazeFeatures | None:
        ok, frame = self.cap.read()
        if not ok:
            return None
        return self.process(frame, time.monotonic())

    def process(self, bgr: np.ndarray, t: float) -> GazeFeatures | None:
        rgb = self._cv2.cvtColor(bgr, self._cv2.COLOR_BGR2RGB)
        img = self._mp.Image(image_format=self._mp.ImageFormat.SRGB, data=rgb)
        ts = max(int(t * 1000), self._last_ts + 1)  # VIDEO mode demands strictly increasing timestamps
        self._last_ts = ts
        res = self.landmarker.detect_for_video(img, ts)
        if not res.face_landmarks:
            return None
        # Follow the biggest (closest) face: that is the person in front of the screen,
        # not someone walking past behind them.
        def size(lms):
            xs = [p.x for p in lms]
            return max(xs) - min(xs)
        i = max(range(len(res.face_landmarks)), key=lambda k: size(res.face_landmarks[k]))
        mats = res.facial_transformation_matrixes
        m = np.array(mats[i]) if mats and len(mats) > i else None
        h, w = bgr.shape[:2]
        f = features_from_landmarks(res.face_landmarks[i], w, h, m, t)
        f.n_faces = len(res.face_landmarks)
        bs = getattr(res, "face_blendshapes", None)
        if bs and len(bs) > i:
            sc = {c.category_name: c.score for c in bs[i]}
            f.jaw_open = float(sc.get("jawOpen", 0.0))
            f.brow_up = float(sc.get("browInnerUp", 0.0))
        try:
            hh, ww = rgb.shape[:2]
            f.lum = face_brightness(rgb, np.array([[p.x * ww, p.y * hh] for p in res.face_landmarks[i]]))
        except Exception:  # noqa: BLE001 - brightness is a hint, never worth a lost frame
            pass
        if self.cnn is not None and m is not None:
            try:
                lm = np.array([[p.x, p.y] for p in res.face_landmarks[i]])
                out = self.cnn(rgb, lm, m)
                if out is not None:
                    f.cnn_x, f.cnn_y = float(out[0]), float(out[1])
                    f.cnn_h = self.cnn.hidden
            except Exception:  # noqa: BLE001 - a bad frame must never kill tracking
                pass
        return f

    def close(self) -> None:
        self.cap.release()
        self.landmarker.close()
