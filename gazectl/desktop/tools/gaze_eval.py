"""Score gaze models on recordings made by tools/gaze_bench.py.

Run:  python -m tools.gaze_eval [file.npz ...]     (default: every recording in data/bench)

Reports, per recording and model:
  val    - median per-frame error on the 8 held-out dots (px), and error of the
           per-dot median (what dwell selection effectively sees)
  move   - the same after the user leaned a little
  jitter - spread of predictions while staring at one dot (px, RMS from the mean)
"""
from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from gazectl.calibration import Calibration, hold_offset, robust_samples  # noqa: E402
from gazectl.config import data_dir  # noqa: E402
from gazectl.tracker import features_from_landmarks  # noqa: E402


def load(path: Path) -> dict:
    d = dict(np.load(path, allow_pickle=False))
    face = d["face"]
    w, h = (int(v) for v in d["wh"])
    feats, ears = [], []
    for lm, m in zip(d["lm"], d["mat"]):
        pts = [SimpleNamespace(x=float(p[0]), y=float(p[1])) for p in lm]
        f = features_from_landmarks(pts, w, h, m.astype(np.float64), 0.0)
        feats.append(f.vector()); ears.append(f.ear)
    n = len(face)
    F = np.full((n, 12), np.nan); E = np.full(n, np.nan)
    F[face] = np.array(feats) if feats else np.zeros((0, 12)); E[face] = ears
    if "cnn" in d and len(d["cnn"]) == face.sum():   # recordings made since the CNN was added
        F[np.where(face)[0], 9:11] = d["cnn"]
    d.update(F=F, E=E, n=n)
    return d


def groups(d: dict, phase: str):
    sel = (d["phase"] == phase) & d["face"] & (d["E"] > 0.12)
    for i in np.unique(d["idx"][sel]):
        s = sel & (d["idx"] == i)
        yield (float(d["tx"][s][0]), float(d["ty"][s][0])), np.where(s)[0]


def fit_default(d: dict, model: str = "axis") -> Calibration:
    feats, targets, ears = [], [], []
    for tgt, rows in groups(d, "cal"):
        for f in robust_samples([d["F"][r] for r in rows]):
            feats.append(f); targets.append(tgt)
        ears += [d["E"][r] for r in rows]
    return Calibration.fit(feats, targets, ears, model=model)


def score(d: dict, predict) -> dict:
    out = {}
    for ph in ("val", "move"):
        frame_err, dot_err = [], []
        for (x, y), rows in groups(d, ph):
            P = np.array([predict(d["F"][r]) for r in rows])
            frame_err += list(np.hypot(P[:, 0] - x, P[:, 1] - y))
            m = np.median(P, axis=0)
            dot_err.append(float(np.hypot(m[0] - x, m[1] - y)))
        out[ph] = (float(np.median(frame_err)) if frame_err else np.nan,
                   float(np.mean(dot_err)) if dot_err else np.nan)
    st = [r for _, rows in groups(d, "stare") for r in rows]
    if st:
        P = np.array([predict(d["F"][r]) for r in st])
        out["jitter"] = float(np.sqrt(np.mean(np.sum((P - P.mean(0)) ** 2, axis=1))))
    else:
        out["jitter"] = np.nan
    return out


def summary(d: dict) -> str:
    t = d["t"]
    fps = (len(t) - 1) / (t[-1] - t[0]) if len(t) > 1 else 0
    return f"{d['n']} frames, {fps:.1f} fps, face in {100 * d['face'].mean():.0f}%, screen {d['screen'][0]}x{d['screen'][1]}"


def with_hold(d: dict, model: str = "axis"):
    """The app's post-calibration offset: median of the first ~2 s at the centre dot.
    The bench's stare comes after the validation dots (the app's hold comes right after
    calibration), so this slightly flatters it; it is the closest the recording allows."""
    if "cnn" in model and not np.isfinite(d["F"][:, 9]).any():
        raise ValueError("no CNN output in this recording (made before the CNN was added)")
    cal = fit_default(d, model)
    st = [r for _, rows in groups(d, "stare") for r in rows][:60]
    W, H = (float(v) for v in d["screen"])
    dx, dy = hold_offset(cal, [d["F"][r] for r in st], (W / 2, H / 2))
    return lambda f: (lambda p: (p[0] + dx, p[1] + dy))(cal.predict(f))


MODELS = {"fit only": lambda d: fit_default(d).predict, "fit+hold": with_hold,
          "geo+hold": lambda d: with_hold(d, "geo"),
          "cnn+hold": lambda d: with_hold(d, "geo+cnn")}


def main(paths: list[str]) -> None:
    if any(a in ("-h", "--help") for a in paths):
        print(__doc__); return
    files = [Path(p) for p in paths] or sorted((data_dir() / "bench").glob("*.npz"))
    for p in files:
        d = load(p)
        print(f"\n{p.name}: {summary(d)}")
        for name, make in MODELS.items():
            try:
                s = score(d, make(d))
            except Exception as e:  # noqa: BLE001
                print(f"  {name:12s} failed: {e}"); continue
            print(f"  {name:12s} val {s['val'][0]:6.0f}px (dot {s['val'][1]:5.0f})   "
                  f"move {s['move'][0]:6.0f}px (dot {s['move'][1]:5.0f})   jitter {s['jitter']:5.0f}px")


if __name__ == "__main__":
    main(sys.argv[1:])
