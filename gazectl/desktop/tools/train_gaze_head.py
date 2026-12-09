"""Offline training experiments on top of BlazeGaze (research only, nothing here ships).

Step 1 (embed): run BlazeGaze over MPIIFaceGaze and keep its internal layers - the
512-d eye embedding and the 16-d last hidden layer - next to the dataset cache.
Step 2 (heads / personalise): see main().

Why heads on the embedding instead of fine-tuning the whole CNN: no deep-learning
framework is needed (the app ships only onnxruntime), a ridge/MLP head trains in
seconds on CPU, and leave-subjects-out folds stay cheap to repeat.

LICENCE: MPIIFaceGaze is CC BY-NC-SA (research use). Anything fitted on it is written
under --models (default D:/Projects/Hackrift/datasets/models), never into the repo or
the shipped app. See docs/DEVELOPER.md.

Run:  python -m tools.train_gaze_head embed <cache> --images <MPIIFaceGaze>
      python -m tools.train_gaze_head eval  <cache>
"""
from __future__ import annotations

import argparse
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np

LAYERS = ["embedding", "dense_1", "gaze_output"]


def _session():
    import onnx
    import onnxruntime as ort
    from gazectl.appearance import ASSET
    m = onnx.load(str(ASSET))
    have = {o.name for o in m.graph.output}
    for name in LAYERS:
        if name not in have:
            m.graph.output.append(onnx.helper.make_tensor_value_info(name, onnx.TensorProto.FLOAT, None))
    so = ort.SessionOptions(); so.intra_op_num_threads = 1
    return ort.InferenceSession(m.SerializeToString(), so, providers=["CPUExecutionProvider"])


def embed_subject(args) -> str:
    cache, images, s = args
    out = cache / f"{s}-emb.npz"
    if out.exists():
        return s
    import cv2
    from gazectl.appearance import eye_patch, face_origin, head_vector
    sess = _session()
    d = np.load(cache / f"{s}.npz", allow_pickle=True)
    n = len(d["face"])
    E = np.full((n, 512), np.nan, np.float32); D = np.full((n, 16), np.nan, np.float32)
    G = np.full((n, 2), np.nan, np.float32); HV = np.full((n, 6), np.nan, np.float32)
    for i in np.where(d["face"])[0]:
        rgb = cv2.cvtColor(cv2.imread(str(images / s / d["files"][i])), cv2.COLOR_BGR2RGB)
        lm = d["lm"][i].astype(np.float64); mat = d["mat"][i].astype(np.float64)
        p = eye_patch(rgb, lm[:, :2] * np.array([rgb.shape[1], rgb.shape[0]]))
        if p is None:
            continue
        hv, fo = head_vector(mat).astype(np.float32), face_origin(mat).astype(np.float32)
        e, h, g = sess.run(LAYERS, {"image": (p.astype(np.float32) / 255.0)[None],
                                    "head_vector": hv[None], "face_origin_3d": fo[None]})
        E[i], D[i], G[i], HV[i] = e[0], h[0], g[0], np.r_[hv, fo]
    np.savez_compressed(out, emb=E, dense=D, out=G, hv=HV)
    return s


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["embed", "eval"])
    ap.add_argument("cache"); ap.add_argument("--images", default="")
    ap.add_argument("--models", default="D:/Projects/Hackrift/datasets/models")
    a = ap.parse_args()
    cache = Path(a.cache)
    subjects = sorted(p.stem for p in cache.glob("p[0-9][0-9].npz"))
    if a.cmd == "embed":
        with Pool(10) as pool:
            for s in pool.imap_unordered(embed_subject, [(cache, Path(a.images), s) for s in subjects]):
                print("embedded", s, flush=True)
        return
    from tools.head_experiments import run
    run(cache, subjects, Path(a.models))


if __name__ == "__main__":
    sys.exit(main())
