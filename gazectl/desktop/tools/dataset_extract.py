"""Run our MediaPipe front end over a public gaze dataset and cache the results.

Run:  python -m tools.dataset_extract <MPIIFaceGaze dir> [--out DIR] [--subjects p00,p01]
           [--perturb none|dark|blur|occlude|lowres] [--max N]

MPIIFaceGaze (Zhang et al. 2017; CC BY-NC-SA 4.0, research use only - evaluate, never
redistribute or ship): 15 people using their own laptops over days to months, 1280x720
webcam frames labelled with the on-screen point they looked at. It is the closest public
match to our use (a laptop webcam, natural head movement, real lighting).

Per subject this writes <out>/<subject>[-<perturb>].npz with, per image: the 478
landmarks and facial transformation matrix (as the app computes them), whether a face
was found, the on-screen target (px), the day, and the dataset's own head pose /
distance labels for breakdowns. Images are read from disk and never copied.

Perturbations (robustness testing; applied to the image before MediaPipe):
  dark     brightness -50%           blur     9 px horizontal motion blur
  occlude  10% of the face area covered by a grey box over the lower face side
  lowres   downscaled to 320x180 (as a 320x240-class camera would see it) and back
  res640   downscaled to 640x360: what our 640x480 capture sees (MPIIFaceGaze is 1280x720)
"""
from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def perturb(img: np.ndarray, kind: str, rng: np.random.Generator) -> np.ndarray:
    import cv2
    if kind == "none":
        return img
    if kind == "dark":
        return (img.astype(np.float32) * 0.5).astype(np.uint8)
    if kind == "blur":
        k = np.zeros((9, 9), np.float32); k[4, :] = 1 / 9
        return cv2.filter2D(img, -1, k)
    if kind in ("lowres", "res640"):
        h, w = img.shape[:2]
        nw = 320 if kind == "lowres" else 640
        small = cv2.resize(img, (nw, int(nw * h / w)), interpolation=cv2.INTER_AREA)
        return cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)
    raise ValueError(kind)


def occlude(img: np.ndarray, lm6: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Grey box of 10% of the face box area, placed at a random spot inside the face box
    (glasses glare, a hand, a hat brim, a tube). Uses the dataset's 6 face points for
    the box, not our own landmarks, so the occlusion does not depend on what we detect."""
    out = img.copy()
    x0, y0 = lm6.min(0); x1, y1 = lm6.max(0)
    fw, fh = (x1 - x0) * 1.6, (y1 - y0) * 2.2      # eye/mouth corners -> whole face
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    bw = bh = np.sqrt(0.10 * fw * fh)
    ox = rng.uniform(cx - fw / 2, cx + fw / 2 - bw); oy = rng.uniform(cy - fh / 2, cy + fh / 2 - bh)
    out[int(max(oy, 0)):int(oy + bh), int(max(ox, 0)):int(ox + bw)] = 128
    return out


def apply_perturb(img: np.ndarray, kind: str, name: str, lm6: np.ndarray) -> np.ndarray:
    """Deterministic per image (seeded by its file name), so the CNN pass in
    dataset_eval sees exactly the same occluder as the landmark pass."""
    import zlib
    rng = np.random.default_rng(zlib.crc32(name.encode()))
    return occlude(img, lm6, rng) if kind == "occlude" else perturb(img, kind, rng)


def load_screen(subj_dir: Path) -> tuple[int, int, float, float]:
    from scipy.io import loadmat
    m = loadmat(subj_dir / "Calibration" / "screenSize.mat")
    return (int(m["width_pixel"].item()), int(m["height_pixel"].item()),
            float(m["width_mm"].item()), float(m["height_mm"].item()))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("root")
    ap.add_argument("--out", default=None)
    ap.add_argument("--subjects", default="")
    ap.add_argument("--perturb", default="none", choices=["none", "dark", "blur", "occlude", "lowres", "res640"])
    ap.add_argument("--max", type=int, default=0, help="images per subject (0 = all)")
    a = ap.parse_args()

    import cv2
    import mediapipe as mp
    from mediapipe.tasks import python as mp_python
    from mediapipe.tasks.python import vision
    from gazectl.tracker import ensure_model

    root = Path(a.root)
    out = Path(a.out) if a.out else root.parent / "cache"
    out.mkdir(parents=True, exist_ok=True)
    opts = vision.FaceLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=str(ensure_model())),
        running_mode=vision.RunningMode.IMAGE,   # dataset frames are not a video
        num_faces=1, output_facial_transformation_matrixes=True)
    lmk = vision.FaceLandmarker.create_from_options(opts)
    subjects = a.subjects.split(",") if a.subjects else sorted(p.name for p in root.glob("p[0-9][0-9]"))
    for s in subjects:
        sd = root / s
        rows = [ln.split() for ln in (sd / f"{s}.txt").read_text().splitlines() if ln.strip()]
        if a.max:
            idx = np.random.default_rng(1).permutation(len(rows))[: a.max]
            rows = [rows[i] for i in sorted(idx)]
        W, H, Wmm, Hmm = load_screen(sd)
        n = len(rows)
        LM = np.zeros((n, 478, 3), np.float32); MAT = np.zeros((n, 4, 4), np.float32)
        face = np.zeros(n, bool); ms = np.zeros(n, np.float32)
        t0 = time.time()
        for i, r in enumerate(rows):
            img = cv2.imread(str(sd / r[0]))
            lm6 = np.array(r[3:15], float).reshape(6, 2)
            img = apply_perturb(img, a.perturb, r[0], lm6)
            rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            t1 = time.perf_counter()
            res = lmk.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))
            ms[i] = (time.perf_counter() - t1) * 1000
            if res.face_landmarks:
                face[i] = True
                LM[i] = [(p.x, p.y, p.z) for p in res.face_landmarks[0]]
                MAT[i] = np.array(res.facial_transformation_matrixes[0])
        name = s if a.perturb == "none" else f"{s}-{a.perturb}"
        np.savez_compressed(
            out / f"{name}.npz", lm=LM, mat=MAT, face=face, ms=ms,
            files=np.array([r[0] for r in rows]),
            day=np.array([int(r[0].split("/")[0][3:]) for r in rows]),
            target=np.array([[float(r[1]), float(r[2])] for r in rows]),
            head_r=np.array([[float(v) for v in r[15:18]] for r in rows]),
            head_t=np.array([[float(v) for v in r[18:21]] for r in rows]),
            fc=np.array([[float(v) for v in r[21:24]] for r in rows]),
            gt=np.array([[float(v) for v in r[24:27]] for r in rows]),
            wh=np.array([1280, 720]), screen=np.array([W, H]), screen_mm=np.array([Wmm, Hmm]))
        print(f"{name}: {n} images, face found in {100 * face.mean():.1f}%, "
              f"{np.median(ms):.1f} ms/frame, {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
