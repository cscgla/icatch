"""Experiments for tools/train_gaze_head.py (research only; see its docstring).

A. Cross-subject head: ridge from BlazeGaze's 512-d eye embedding (+ head vector and
   face origin) to the 3-D gaze angle, trained leave-subjects-out (3 folds of 5
   people; a person is never in their own training fold). Its 2 outputs replace the
   original BlazeGaze output in the per-user calibration (geo+cnn+lu) and the usual
   dataset_eval protocol is run.
B. Per-user personalisation: after calibration, a ridge on BlazeGaze's 16-d last hidden
   layer learns this person's remaining error from their calibration dots plus their
   first 20 confirmed picks of the day, compared with the app's current OnlineCorrection
   fed the same 20 picks.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np

import tools.dataset_eval as de
from gazectl.recal import OnlineCorrection

FOLDS = [["p00", "p01", "p02", "p03", "p04"], ["p05", "p06", "p07", "p08", "p09"],
         ["p10", "p11", "p12", "p13", "p14"]]
MODEL = "geo+cnn+lu"


def angles(d):
    g = d["gt"] - d["fc"]; g = g / np.linalg.norm(g, axis=1, keepdims=True)
    return np.c_[np.arctan2(g[:, 0], -g[:, 2]), np.arcsin(np.clip(g[:, 1], -1, 1))]


def ridge(X, Y, lam):
    mu, sd = X.mean(0), X.std(0) + 1e-6
    Z = np.c_[(X - mu) / sd, np.ones(len(X))]
    R = lam * np.eye(Z.shape[1]); R[-1, -1] = 0
    W = np.linalg.solve(Z.T @ Z + R, Z.T @ Y)
    return lambda A: np.c_[(A - mu) / sd, np.ones(len(A))] @ W


def load(cache, s):
    d = dict(np.load(cache / f"{s}.npz", allow_pickle=True))
    e = dict(np.load(cache / f"{s}-emb.npz"))
    F, E = de.features(d)
    return d, F, E, e


def summary(name, rs, key="other"):
    deg = np.concatenate([r[key][2] for r in rs])
    return f"{name:44s} mean {deg.mean():4.2f}  median {np.median(deg):4.2f}  P95 {np.percentile(deg, 95):5.2f} deg"


def run(cache: Path, subjects: list[str], models: Path) -> None:
    data = {s: load(cache, s) for s in subjects}
    # --- A: cross-subject heads
    for lam in (10.0, 100.0, 1000.0):
        base, new, base_u, new_u = [], [], [], []
        for fold in FOLDS:
            tr = [s for s in subjects if s not in fold]
            X = np.concatenate([np.c_[data[s][3]["emb"], data[s][3]["hv"]] for s in tr])
            Y = np.concatenate([angles(data[s][0]) for s in tr])
            ok = np.all(np.isfinite(X), 1)
            head = ridge(X[ok], Y[ok], lam)
            for s in fold:
                d, F, E, e = data[s]
                Xs = np.c_[e["emb"], e["hv"]]; P = np.full((len(Xs), 2), np.nan)
                fin = np.all(np.isfinite(Xs), 1); P[fin] = head(Xs[fin])
                rb = de.run_subject(d, de.with_cnn(F, e["out"], MODEL)[0], E, MODEL)
                rn = de.run_subject(d, de.with_cnn(F, P, MODEL)[0], E, MODEL)
                if rb and rn:
                    base.append(rb); new.append(rn)
                    if s in ("p13", "p14"):
                        base_u.append(rb); new_u.append(rn)
        if lam == 10.0:
            print(summary("A baseline BlazeGaze, all 15 (later days)", base))
            print(summary("A baseline BlazeGaze, p13/p14 (unseen)", base_u))
        print(summary(f"A ridge head lam={lam:g}, all 15 held-out", new))
        print(summary(f"A ridge head lam={lam:g}, p13/p14", new_u), flush=True)
    # --- B: per-user personalisation, 20 picks per later day
    for lam in (1.0, 10.0, 100.0):
        cur, per, both = [], [], []
        for s in subjects:
            d, F, E, e = data[s]
            FF = de.with_cnn(F, e["out"], MODEL)[0]
            r = de.run_subject(d, FF, E, MODEL)
            if r is None:
                continue
            cal, day = r["cal"], r["day"]
            ok = d["face"] & de.usable(FF, MODEL) & (E > 0.12) & np.all(np.isfinite(e["dense"]), 1)
            idx, tg = de.calib_set(d, ok, day)
            ci = np.concatenate(idx); ct = np.concatenate([[t] * len(i) for i, t in zip(idx, tg)])
            W, H = (float(v) for v in d["screen"])
            pc, pp, pb, rows_all = [], [], [], []
            for dd in np.unique(d["day"][ok]):
                if dd == day:
                    continue
                rows = np.where(ok & (d["day"] == dd))[0]
                if len(rows) <= 25:
                    continue
                pick, test = rows[:20], rows[20:]
                base = lambda rr: np.array([cal.predict(FF[k]) for k in rr]).reshape(-1, 2)
                oc = OnlineCorrection(W, H)
                for k, rr in enumerate(pick):
                    oc.add([cal.predict(FF[rr])] * 5, tuple(d["target"][rr]), (80, 40), float(k * 10))
                oc.tick(1e9)
                trn = np.r_[ci, pick]; T = np.r_[ct, d["target"][pick]]
                res = ridge(e["dense"][trn], T - base(trn), lam)
                B = base(test)
                pc.append(np.array([oc.apply(*b) for b in B]))
                pp.append(B + res(e["dense"][test]))
                # residual head on top of the OnlineCorrection-corrected output
                Bo = np.array([oc.apply(*b) for b in base(trn)])
                res2 = ridge(e["dense"][trn], T - Bo, lam)
                pb.append(pc[-1] + res2(e["dense"][test]))
                rows_all.append(test)
            if rows_all:
                tr_ = np.concatenate(rows_all)
                cur.append({"other": de.errors(d, np.concatenate(pc), tr_)})
                per.append({"other": de.errors(d, np.concatenate(pp), tr_)})
                both.append({"other": de.errors(d, np.concatenate(pb), tr_)})
        if lam == 1.0:
            print(summary("B current: calib + recal(20 picks)", cur))
        print(summary(f"B personal head lam={lam:g} (calib+20 picks)", per))
        print(summary(f"B recal + personal head lam={lam:g}", both), flush=True)
