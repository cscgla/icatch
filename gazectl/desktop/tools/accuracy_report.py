"""Accuracy and precision report: every number in ACCURACY.md's main table comes from here.

Run:  python -m tools.accuracy_report <MPIIFaceGaze cache> --images <MPIIFaceGaze dir> [--out report.csv]

ACCURACY (how far the estimate is from where the person looked), MPIIFaceGaze, 15 people,
calibrate once on one day with the app's 12 dots, then:
  same day      held-out frames of the calibration day
  later days    every other day (new posture, light, head position; no recalibration)
  + recal       later days after silent recalibration saw that day's first 20 picks
  head moved    later-day frames with the head >10 deg from the calibration pose
  dim           later-day frames with a dark eye region (mean brightness < 60)
  blur/dark/occlude/lowres   synthetic damage to the same frames (dataset_extract.py)
reported as mean, median and 95th percentile, in degrees of visual angle and cm on screen.

PRECISION (how much the estimate shakes while the eyes hold still), our 4 bench
recordings' 5 s centre stares (MPIIFaceGaze has single photos, no video): RMS of
sample-to-sample change and SD around the stare's mean, raw model output and after the
app's One Euro smoothing, in px and degrees (bench screen 1536 px = 34.5 cm wide, eye
distance from the head model).
"""
from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import dataset_eval as de  # noqa: E402

METHODS = {"iris model (axis+lu)": "axis+lu", "eye model, default (geo+cnn+lu)": "geo+cnn+lu"}
PERTURB = ("blur", "dark", "occlude", "lowres")


def stats(deg: np.ndarray, cm: np.ndarray) -> dict:
    return {"mean_deg": deg.mean(), "median_deg": np.median(deg), "p95_deg": np.percentile(deg, 95),
            "mean_cm": cm.mean(), "median_cm": np.median(cm), "p95_cm": np.percentile(cm, 95), "n": len(deg)}


def accuracy(cache: Path, images: Path) -> list[dict]:
    subjects = sorted(p.stem for p in cache.glob("p[0-9][0-9].npz"))
    rows = []
    for name, m in METHODS.items():
        pool = {k: ([], []) for k in ("same day", "later days", "later days + recal", "head moved", "dim")}
        pool.update({k: ([], []) for k in PERTURB})
        face_loss = []
        for s in subjects:
            d = dict(np.load(cache / f"{s}.npz"))
            F, E = de.features(d)
            face_loss.append(1 - d["face"].mean())
            cnn, lum = de.cnn_outputs(d, images, s, cache)
            FF, model = de.with_cnn(F, cnn, m) if "cnn" in m else (F, m)
            r = de.run_subject(d, FF, E, model)
            if r is None:
                continue
            for k, key in (("same", "same day"), ("other", "later days"), ("recal", "later days + recal")):
                if k in r:
                    pool[key][0].append(r[k][2]); pool[key][1].append(r[k][1])
            rows_o = r["other_rows"]
            ref = np.degrees(np.median(F[np.isfinite(F[:, 2]), 2:4], axis=0))
            off = np.abs(np.degrees(F[rows_o, 2:4]) - ref).max(axis=1)
            for key, mask in (("head moved", off > 10), ("dim", lum[rows_o] < 60)):
                pool[key][0].append(r["other"][2][mask]); pool[key][1].append(r["other"][1][mask])
            for pk in PERTURB:
                f = cache / f"{s}-{pk}.npz"
                if not f.exists():
                    continue
                dp = dict(np.load(f))
                Fp, _ = de.features(dp)
                if "cnn" in m:
                    Fp, _ = de.with_cnn(Fp, de.cnn_outputs(dp, images, s, cache, pk)[0], m)
                cal = r["cal"]
                rr = np.where(dp["face"] & de.usable(Fp, model) & (dp["day"] != r["day"]))[0]
                if len(rr):
                    P = np.array([cal.predict(Fp[i]) for i in rr])
                    e = de.errors(dp, P, rr)
                    pool[pk][0].append(e[2]); pool[pk][1].append(e[1])
        for key, (dg, cm) in pool.items():
            if dg and sum(len(x) for x in dg):
                rows.append({"method": name, "condition": key,
                             **stats(np.concatenate(dg), np.concatenate(cm))})
        rows.append({"method": name, "condition": "face not found (%)", "mean_deg": 100 * np.mean(face_loss)})
    return rows


def precision() -> list[dict]:
    from gazectl.config import Settings, data_dir
    from gazectl.filters import Median2D, OneEuro
    from tools.gaze_eval import groups, load, with_hold
    S = Settings()
    out = {"raw": [], "smoothed (One Euro only)": [], f"smoothed (median {S.smooth_median_n} + One Euro, app default)": []}
    for p in sorted((data_dir() / "bench").glob("*.npz")):
        d = load(p)
        pred = with_hold(d, "axis+lu")
        st = [r for _, rows in groups(d, "stare") for r in rows]
        P = np.array([pred(d["F"][r]) for r in st])
        fx, fy = OneEuro(S.smooth_min_cutoff, S.smooth_beta), OneEuro(S.smooth_min_cutoff, S.smooth_beta)
        Q = np.array([(fx(x, i / 30), fy(y, i / 30)) for i, (x, y) in enumerate(P)])
        med, gx, gy = Median2D(S.smooth_median_n), OneEuro(S.smooth_min_cutoff, S.smooth_beta), OneEuro(S.smooth_min_cutoff, S.smooth_beta)
        M = []
        for i, (x, y) in enumerate(P):
            mx, my = med(x, y, i / 30)
            M.append((gx(mx, i / 30), gy(my, i / 30)))
        M = np.array(M)
        dist_cm = float(np.nanmedian(d["F"][st, 8])) or 55.0
        px_deg = np.degrees(np.arctan2(34.5 / 1536, dist_cm))   # degrees per screen px
        for k, A in zip(out, (P, Q, M)):
            s2s = np.sqrt(np.mean(np.sum(np.diff(A, axis=0) ** 2, axis=1)))
            sd = np.sqrt(np.mean(np.sum((A - A.mean(0)) ** 2, axis=1)))
            out[k].append((s2s, sd, px_deg))
    rows = []
    for k, v in out.items():
        v = np.array(v)
        rows.append({"method": "iris model (axis+lu), bench stares", "condition": f"precision, {k}",
                     "rms_s2s_px": v[:, 0].mean(), "sd_px": v[:, 1].mean(),
                     "rms_s2s_deg": (v[:, 0] * v[:, 2]).mean(), "sd_deg": (v[:, 1] * v[:, 2]).mean()})
    return rows


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("cache"); ap.add_argument("--images", required=True)
    ap.add_argument("--out", default="")
    ap.add_argument("--grid", default="3x4")
    a = ap.parse_args()
    de.GRID = tuple(int(v) for v in a.grid.split("x"))
    rows = accuracy(Path(a.cache), Path(a.images)) + precision()
    print("| Method | Condition | Mean | Median | P95 | Median cm | P95 cm |")
    print("|---|---|---|---|---|---|---|")
    for r in rows:
        if "median_deg" in r:
            print(f"| {r['method']} | {r['condition']} | {r['mean_deg']:.1f} deg | {r['median_deg']:.1f} deg | "
                  f"{r['p95_deg']:.1f} deg | {r['median_cm']:.1f} | {r['p95_cm']:.1f} |")
        elif "sd_px" in r:
            print(f"| {r['method']} | {r['condition']} | RMS sample-to-sample {r['rms_s2s_px']:.0f} px "
                  f"({r['rms_s2s_deg']:.2f} deg) | SD {r['sd_px']:.0f} px ({r['sd_deg']:.2f} deg) | | | |")
        else:
            print(f"| {r['method']} | {r['condition']} | {r['mean_deg']:.2f} | | | | |")
    if a.out:
        keys = sorted({k for r in rows for k in r})
        with open(a.out, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, keys); w.writeheader(); w.writerows(rows)


if __name__ == "__main__":
    main()
