"""Optional appearance-based gaze features from a pretrained CNN (BlazeGaze).

What it is: WebEyeTrack's BlazeGaze (github.com/RedForestAI/WebEyeTrack, MIT licence,
Davalos et al. 2025), trained on thousands of labelled webcam images (MPIIFaceGaze).
It looks at the PIXELS of the eye region, not just the few landmark points our
iris-ratio features use, so it can pick up eyelid shape and iris shading that carry
vertical gaze - our weakest axis. Converted to ONNX by tools/convert_blazegaze.py;
runs in ~2.5 ms per frame on CPU with onnxruntime.

How it is used: its 2-number output (a screen-point guess for the screens it was
trained on) is NOT used as the cursor. It becomes two extra inputs to the per-user
calibration (see calibration.MODELS "geo+cnn"), which maps it onto this user's
screen like any other feature.

On by default (Settings.appearance_model). Measured with tools/dataset_eval.py on the
two MPIIFaceGaze people it was never trained on (p13, p14), calibrating once and testing
on later days: 4.9 -> 3.3 deg median (4.0 -> 2.7 cm on screen). Its numbers on the
other 13 people look even better, but it was trained on them, so those don't count.

Pre-processing is a port of WebEyeTrack's obtain_eyepatch / get_head_vector (MIT).
"""
from __future__ import annotations

from pathlib import Path

import numpy as np

ASSET = Path(__file__).resolve().parent / "assets" / "blazegaze.onnx"


def eye_patch(rgb: np.ndarray, lm_px: np.ndarray) -> np.ndarray | None:
    """128x512 RGB strip across both eyes, de-rotated by a face-aligned homography."""
    import cv2
    center = lm_px[4]
    src = np.array([lm_px[103], lm_px[150], lm_px[379], lm_px[332]], np.float32)
    src = src + np.array([0.4, 0.2], np.float32) * (src - center)
    dst = np.array([[0, 0], [0, 512], [512, 512], [512, 0]], np.float32)
    M, _ = cv2.findHomography(src, dst)
    if M is None:
        return None
    face = cv2.warpPerspective(rgb, M, (512, 512))
    pts = np.c_[lm_px[[151, 195]], np.ones(2)] @ M.T
    pts = (pts[:, :2] / pts[:, 2:]).astype(int)
    top, bottom = int(np.clip(pts[0, 1], 0, 511)), int(np.clip(pts[1, 1], 1, 512))
    if bottom - top < 4:
        return None
    return cv2.resize(face[top:bottom], (512, 128))


def head_vector(mat: np.ndarray) -> np.ndarray:
    R = mat[:3, :3]
    pitch = np.degrees(np.arcsin(np.clip(-R[2, 0], -1, 1)))
    yaw = np.degrees(np.arctan2(R[2, 1], R[2, 2]))
    roll = np.degrees(np.arctan2(R[1, 0], R[0, 0]))
    hp, hy, hr = np.radians(-yaw), np.radians(pitch), np.radians(roll)
    v = np.array([np.cos(hp) * np.sin(hy), np.sin(hp), -np.cos(hp) * np.cos(hy)])
    c, s = np.cos(hr), np.sin(hr)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]) @ v


def face_origin(mat: np.ndarray) -> np.ndarray:
    """WebEyeTrack reconstructs a metric face (cm, camera in front: +z); MediaPipe's
    matrix translation is the same quantity in a z-negative frame. Signs chosen on
    MPIIFaceGaze (tools/dataset_eval.py)."""
    t = mat[:3, 3]
    return np.array([-t[0], -t[1], -t[2]])


class BlazeGaze:
    def __init__(self, path: Path = ASSET) -> None:
        import onnxruntime as ort
        so = ort.SessionOptions()
        # One thread, no spin-waiting: with onnxruntime's defaults the idle worker threads
        # spin between frames and tripled the process's CPU (measured 15 -> 45 ms CPU per
        # frame) for ~1 ms less latency.
        so.intra_op_num_threads = 1
        so.add_session_config_entry("session.intra_op.allow_spinning", "0")
        self.sess = ort.InferenceSession(str(path), so, providers=["CPUExecutionProvider"])
        self.hidden: np.ndarray | None = None

    def __call__(self, rgb: np.ndarray, lms_norm: np.ndarray, mat: np.ndarray) -> np.ndarray | None:
        """rgb frame (H, W, 3 uint8), landmarks normalised (478, >=2), 4x4 matrix
        -> (2,) model output, or None if the eye strip could not be cut out."""
        h, w = rgb.shape[:2]
        patch = eye_patch(rgb, lms_norm[:, :2] * np.array([w, h]))
        if patch is None:
            return None
        out, hid = self.sess.run(["gaze_output", "dense_1"], {
            "image": (patch.astype(np.float32) / 255.0)[None],
            "head_vector": head_vector(mat).astype(np.float32)[None],
            "face_origin_3d": face_origin(mat).astype(np.float32)[None]})
        self.hidden = hid[0]   # 16-d last hidden layer, for gazectl/personal.py
        return out[0]
