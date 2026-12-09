"""Score our gaze pipeline on a public dataset (MPIIFaceGaze), per person.

Run:  python -m tools.dataset_eval <cache dir from dataset_extract> [--images <MPIIFaceGaze dir>]
                                    [--perturb dark,blur,...] [--subjects p00,...]

Protocol, per person (mirrors how the app is used):
  * CALIBRATE ONCE: from one day of that person's data, take the samples nearest the
    app's 9 calibration dots (8 per dot, within 12% of the screen) and fit, exactly as
    the app does (Calibration.fit, ridge picked by leave-one-dot-out).
  * same day:  error on the rest of that day          (= "held-out")
  * other days: error on every other day - new sessions, new posture, new light,
               the head somewhere else (= "after moving"; no recalibration)
  * +recal:   other days again, after silent recalibration (recal.py) has seen the
               first 20 samples of each day as confirmed selections
Error is reported in px of that person's screen, cm on screen, and degrees of visual
angle (atan(cm error / eye-screen distance from the dataset's 3D labels)).

Methods: axis (the current model), geo (head-ray model), cnn (BlazeGaze output only)
and geo+cnn. The cnn methods need --images (frames are re-read to cut the eye strip).
Note: BlazeGaze was TRAINED on MPIIFaceGaze, so its numbers here are optimistic.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from gazectl.calibration import Calibration, nine_points, robust_samples  # noqa: E402
from gazectl.recal import OnlineCorrection  # noqa: E402
from gazectl.tracker import features_from_landmarks  # noqa: E402

PER_DOT, DOT_RADIUS = 8, 0.12
GRID = (3, 3)   # calibration dots, cols x rows (--grid 3x4 to try more)


def features(d: dict) -> tuple[np.ndarray, np.ndarray]:
    n = len(d["face"])
    F = np.full((n, 12), np.nan); E = np.full(n, np.nan)
    w, h = (int(v) for v in d["wh"])
    for i in np.where(d["face"])[0]:
        pts = [SimpleNamespace(x=float(p[0]), y=float(p[1])) for p in d["lm"][i]]
        f = features_from_landmarks(pts, w, h, d["mat"][i].astype(np.float64), 0.0)
        F[i] = f.vector(); E[i] = f.ear
    return F, E


def cnn_outputs(d: dict, images: Path, subject: str, cache: Path, perturb: str = "none") -> np.ndarray:
    """BlazeGaze output per frame (cached), plus mean eye-strip brightness."""
    out = cache / (f"{subject}-cnn.npz" if perturb == "none" else f"{subject}-{perturb}-cnn.npz")
    if out.exists():
        z = np.load(out)
        return z["cnn"], z["lum"]
    import cv2
    from gazectl.appearance import BlazeGaze, eye_patch
    from tools.dataset_extract import apply_perturb
    bg = BlazeGaze()
    lines = {ln.split()[0]: np.array(ln.split()[3:15], float).reshape(6, 2)
             for ln in (images / subject / f"{subject}.txt").read_text().splitlines() if ln.strip()}
    n = len(d["face"])
    C = np.full((n, 2), np.nan); L = np.full(n, np.nan)
    for i in np.where(d["face"])[0]:
        bgr = cv2.imread(str(images / subject / d["files"][i]))
        if perturb != "none":
            bgr = apply_perturb(bgr, perturb, str(d["files"][i]), lines[str(d["files"][i])])
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        lm = d["lm"][i].astype(np.float64)
        r = bg(rgb, lm, d["mat"][i].astype(np.float64))
        if r is not None:
            C[i] = r
        p = eye_patch(rgb, lm[:, :2] * np.array([rgb.shape[1], rgb.shape[0]]))
        if p is not None:
            L[i] = float(p.mean())
    np.savez_compressed(out, cnn=C, lum=L)
    return C, L


def calib_set(d: dict, ok: np.ndarray, day: int):
    W, H = (float(v) for v in d["screen"])
    diag = np.hypot(W, H)
    idx, tg = [], []
    for (x, y) in nine_points(int(W), int(H), cols=GRID[0], rows=GRID[1]):
        cand = np.where(ok & (d["day"] == day))[0]
        dist = np.hypot(d["target"][cand, 0] - x, d["target"][cand, 1] - y)
        near = cand[np.argsort(dist)[:PER_DOT]]
        near = near[np.hypot(d["target"][near, 0] - x, d["target"][near, 1] - y) < DOT_RADIUS * diag]
        if len(near) >= 3:
            idx.append(near); tg.append((x, y))
    return idx, tg


def fit(F, E, idx, tg, model):
    feats, targets, ears = [], [], []
    for rows, t in zip(idx, tg):
        for f in robust_samples([F[r] for r in rows]):
            feats.append(f); targets.append(t)
        ears += list(E[rows])
    return Calibration.fit(feats, targets, ears, model=model)


def errors(d, P, rows):
    """px, cm and degrees for predictions P (n, 2) on `rows`."""
    W, H = (float(v) for v in d["screen"]); Wmm, Hmm = (float(v) for v in d["screen_mm"])
    T = d["target"][rows]
    px = np.hypot(P[:, 0] - T[:, 0], P[:, 1] - T[:, 1])
    cm = np.hypot((P[:, 0] - T[:, 0]) * Wmm / W, (P[:, 1] - T[:, 1]) * Hmm / H) / 10
    dist_cm = np.linalg.norm(d["gt"][rows] - d["fc"][rows], axis=1) / 10
    deg = np.degrees(np.arctan2(cm, dist_cm))
    dx_cm = np.abs(P[:, 0] - T[:, 0]) * Wmm / W / 10
    dy_cm = np.abs(P[:, 1] - T[:, 1]) * Hmm / H / 10
    return px, cm, deg, dx_cm, dy_cm


def with_cnn(F: np.ndarray, cnn, m: str) -> tuple[np.ndarray, str]:
    """cnn: our features with h/v replaced by the CNN output (axis-style [cnn_x, yaw] /
    [cnn_y, pitch]); geo+cnn: the CNN output appended as two extra columns."""
    if m == "cnn":
        FF = F.copy(); FF[:, 0], FF[:, 1] = cnn[:, 0], cnn[:, 1]
        return FF, "axis"
    if m.startswith("geo+cnn"):
        FF = F.copy(); FF[:, 9:11] = cnn
        return FF, m
    return F, m


def usable(F: np.ndarray, model: str) -> np.ndarray:
    """Rows with every feature the model reads (CNN columns only matter for geo+cnn)."""
    cols = list(range(9)) + ([9, 10] if "cnn" in model else []) + ([11] if "+lu" in model else [])
    return np.all(np.isfinite(F[:, cols]), axis=1)


def run_subject(d, F, E, model, recal_n=20):
    ok = d["face"] & usable(F, model) & (E > 0.12)
    days = np.unique(d["day"][ok])
    counts = [(np.sum(ok & (d["day"] == dd)), dd) for dd in days]
    # calibrate on the day with the most data whose samples reach all 9 dots
    for _, day in sorted(counts, reverse=True):
        idx, tg = calib_set(d, ok, day)
        if len(tg) == GRID[0] * GRID[1]:
            break
    else:
        return None
    cal = fit(F, E, idx, tg, model)
    used = np.concatenate(idx)
    same = np.setdiff1d(np.where(ok & (d["day"] == day))[0], used)
    other = np.where(ok & (d["day"] != day))[0]
    pred = lambda rows: np.array([cal.predict(F[r]) for r in rows]).reshape(-1, 2)
    res = {"same": errors(d, pred(same), same), "other": errors(d, pred(other), other)}
    # silent recalibration, per later day: learn from its first recal_n samples, test the rest
    W, H = (float(v) for v in d["screen"])
    R, test_rows = [], []
    for dd in days:
        if dd == day:
            continue
        rows = np.where(ok & (d["day"] == dd))[0]
        if len(rows) <= recal_n + 5:
            continue
        oc = OnlineCorrection(W, H)
        for k, r in enumerate(rows[:recal_n]):
            oc.add([cal.predict(F[r])] * 5, tuple(d["target"][r]), (80, 40), float(k * 10))
        oc.tick(1e9)
        test = rows[recal_n:]
        R.append(np.array([oc.apply(*cal.predict(F[r])) for r in test]))
        test_rows.append(test)
    if R:
        tr = np.concatenate(test_rows)
        res["recal"] = errors(d, np.concatenate(R), tr)
        res["recal_rows"] = tr
    res["other_rows"] = other
    res["cv_px"] = cal.cv_px
    res["cal"], res["day"] = cal, day
    return res


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("cache")
    ap.add_argument("--images", default="")
    ap.add_argument("--subjects", default="")
    ap.add_argument("--perturb", default="", help="comma list of perturbation caches to score too")
    ap.add_argument("--methods", default="axis,geo")
    ap.add_argument("--grid", default="3x3")
    a = ap.parse_args()
    global GRID
    GRID = tuple(int(v) for v in a.grid.split("x"))
    cache = Path(a.cache)
    subjects = a.subjects.split(",") if a.subjects else sorted(p.stem for p in cache.glob("p[0-9][0-9].npz"))
    methods = a.methods.split(",")
    table = {m: {"same": [], "other": [], "recal": []} for m in methods}
    strata = {m: {} for m in methods}
    fail = []
    for s in subjects:
        d = dict(np.load(cache / f"{s}.npz"))
        F, E = features(d)
        fail.append(1 - d["face"].mean())
        cnn = lum = None
        if any("cnn" in m for m in methods):
            cnn, lum = cnn_outputs(d, Path(a.images), s, cache)
        line = f"{s} ({len(d['face'])} imgs, no face {100 * (1 - d['face'].mean()):.1f}%)"
        for m in methods:
            FF, model = with_cnn(F, cnn, m)
            r = run_subject(d, FF, E, model)
            if r is None:
                line += f"  {m}: no 9-dot day"; continue
            for k in ("same", "other", "recal"):
                if k in r:
                    table[m][k].append(r[k])
            # strata on the after-moving errors
            rows = r["other_rows"]
            yaw = np.degrees(np.abs(F[rows, 2]))
            dist = np.linalg.norm(d["fc"][rows], axis=1) / 10
            st = strata[m]
            deg = r["other"][2]
            for name, mask in (("|yaw|<10", yaw < 10), ("|yaw|10-20", (yaw >= 10) & (yaw < 20)), ("|yaw|>=20", yaw >= 20),
                               ("dist<45cm", dist < 45), ("dist45-60", (dist >= 45) & (dist < 60)), ("dist>=60", dist >= 60)):
                st.setdefault(name, []).append(deg[mask])
            if lum is not None or (cache / f"{s}-cnn.npz").exists():
                L = (lum if lum is not None else np.load(cache / f"{s}-cnn.npz")["lum"])[rows]
                for name, mask in (("dim (<60)", L < 60), ("mid (60-110)", (L >= 60) & (L < 110)), ("bright (>=110)", L >= 110)):
                    st.setdefault(name, []).append(deg[mask])
            line += f"  {m}: same {np.median(r['same'][0]):4.0f}px  other {np.median(r['other'][0]):4.0f}px {np.median(r['other'][2]):4.1f}deg"
        print(line, flush=True)

    print(f"\nface not found: mean {100 * np.mean(fail):.2f}% of images (worst {100 * np.max(fail):.2f}%)")
    print("\nmethod      | held-out (same day)        | after moving (other days)  | other days + silent recal")
    for m in methods:
        cells = []
        for k in ("same", "other", "recal"):
            if not table[m][k]:
                cells.append("-".ljust(26)); continue
            px = np.concatenate([x[0] for x in table[m][k]]); cm = np.concatenate([x[1] for x in table[m][k]])
            dg = np.concatenate([x[2] for x in table[m][k]])
            # per-person medians, then mean over people (each person counts once)
            pp = np.mean([np.median(x[2]) for x in table[m][k]])
            cells.append(f"{np.median(px):4.0f}px {np.median(cm):4.1f}cm {np.median(dg):4.1f}deg (mean {np.mean(dg):4.1f}, pp {pp:4.1f})")
        print(f"{m:11s} | " + " | ".join(cells))
    print("\nper axis, after moving (median |dx| / |dy| cm on screen):")
    for m in methods:
        if table[m]["other"]:
            print(f"  {m:11s} |dx| {np.median(np.concatenate([x[3] for x in table[m]['other']])):.2f}  "
                  f"|dy| {np.median(np.concatenate([x[4] for x in table[m]['other']])):.2f}")
    print("\nafter-moving degrees by condition (median, n):")
    for m in methods:
        print(" ", m, "  ".join(f"{k}: {np.median(np.concatenate(v)):.1f} ({sum(len(x) for x in v)})"
                                 for k, v in strata[m].items() if sum(len(x) for x in v)))

    for pk in [p for p in a.perturb.split(",") if p]:
        errs = {m: [] for m in methods}
        failp = []
        for s in subjects:
            f = cache / f"{s}-{pk}.npz"
            if not f.exists():
                continue
            dp = dict(np.load(f)); failp.append(1 - dp["face"].mean())
            d = dict(np.load(cache / f"{s}.npz"))
            # calibrate on CLEAN frames, test on the perturbed copies of the same frames
            F0, E = features(d); Fp0, Ep = features(dp)
            for m in errs:
                F, Fp, model = F0, Fp0, m
                if "cnn" in m:
                    F, model = with_cnn(F0, cnn_outputs(d, Path(a.images), s, cache)[0], m)
                    Fp, _ = with_cnn(Fp0, cnn_outputs(dp, Path(a.images), s, cache, pk)[0], m)
                ok = d["face"] & usable(F, model) & (E > 0.12)
                days = np.unique(d["day"][ok])
                counts = sorted([(np.sum(ok & (d["day"] == dd)), dd) for dd in days], reverse=True)
                for _, day in counts:
                    idx, tg = calib_set(d, ok, day)
                    if len(tg) == GRID[0] * GRID[1]:
                        break
                cal = fit(F, E, idx, tg, model)
                rows = np.where(dp["face"] & usable(Fp, model) & (dp["day"] != day))[0]
                P = np.array([cal.predict(Fp[r]) for r in rows])
                errs[m].append(errors(dp, P, rows)[2])
        if failp:
            print(f"\nperturbation {pk}: face not found {100 * np.mean(failp):.1f}%  " + "  ".join(
                f"{m}: {np.median(np.concatenate(v)):.1f}deg" for m, v in errs.items() if v))


if __name__ == "__main__":
    main()
