"""Diagnose *how* predictions miss: gain (under/overshoot), constant bias, or lag.

Run:  python -m tools.gaze_diag [file.npz ...]

For every held-out dot (val + move phases) we take the median prediction and
regress predicted position on true position per axis:  pred = a + b * true.
  b < 1  -> undershoot (cursor lands between centre and target, "right direction, wrong item")
  b > 1  -> overshoot
  a      -> constant bias, reported as the offset at screen centre
Lag: time from dot onset until the *displayed* cursor (OneEuro + fixation filter,
as in the app) first comes within 150 px of its eventual resting point.
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from gazectl.fixation import FixationFilter  # noqa: E402
from gazectl.filters import OneEuro2D  # noqa: E402
from tools.gaze_eval import groups, load, with_hold  # noqa: E402
from gazectl.config import data_dir  # noqa: E402


def diag(d: dict) -> dict:
    pred = with_hold(d)
    W, H = (float(v) for v in d["screen"])
    T, P = [], []
    lags = []
    prev = (W / 2, H / 2)
    for ph in ("val", "move"):
        for (x, y), rows in groups(d, ph):
            Q = np.array([pred(d["F"][r]) for r in rows])
            T.append((x, y)); P.append(np.median(Q, axis=0))
            # replay through the display filters with the cursor parked at the previous
            # dot's resting point, so we time the real jump the user would see
            sm = OneEuro2D(min_cutoff=0.25, beta=0.001)
            fx = FixationFilter(radius=60, min_dur=0.15, glide_s=0.15)
            t0 = float(d["t"][rows[0]])
            for k in range(30):
                tp = t0 - 1.0 + k / 30
                fx.update(*sm(prev[0], prev[1], tp), tp)
            prev = tuple(P[-1])
            shown = []
            for r, q in zip(rows, Q):
                t = float(d["t"][r])
                sx, sy = sm(q[0], q[1], t)
                shown.append((t - t0, *fx.update(sx, sy, t)))
            S = np.array(shown)
            rest = np.median(S[len(S) // 2:, 1:], axis=0)
            near = np.where(np.hypot(*(S[:, 1:] - rest).T) < 150)[0]
            # the same for the raw (unfiltered) prediction: the human's own saccade
            # latency + MediaPipe, which no filter change can remove
            R = np.array([(float(d["t"][r]) - t0, *q) for r, q in zip(rows, Q)])
            rn = np.where(np.hypot(*(R[:, 1:] - rest).T) < 150)[0]
            if len(near) and len(rn):
                lags.append((S[near[0], 0], R[rn[0], 0]))
    T, P = np.array(T), np.array(P)
    out = {}
    for k, ax, c in (("x", 0, W / 2), ("y", 1, H / 2)):
        b, a = np.polyfit(T[:, ax], P[:, ax], 1)
        out[k] = (b, a + b * c - c)  # slope, bias at screen centre
    out["err"] = float(np.mean(np.hypot(*(P - T).T)))
    L = np.array(lags) if lags else np.full((1, 2), np.nan)
    out["lag"] = (float(np.median(L[:, 0])), float(np.percentile(L[:, 0], 90)))
    out["added"] = float(np.median(L[:, 0] - L[:, 1]))   # what our filters add on top
    out["n"] = len(T)
    return out


def main(paths):
    files = [Path(p) for p in paths] or sorted((data_dir() / "bench").glob("*.npz"))
    for p in files:
        r = diag(load(p))
        print(f"{p.name}: {r['n']} dots  mean dot err {r['err']:.0f}px  "
              f"gain x {r['x'][0]:.2f} y {r['y'][0]:.2f}  bias x {r['x'][1]:+.0f} y {r['y'][1]:+.0f}px  "
              f"settle {r['lag'][0]*1000:.0f}ms (p90 {r['lag'][1]*1000:.0f}), filters add {r['added']*1000:.0f}ms")


if __name__ == "__main__":
    main(sys.argv[1:])
