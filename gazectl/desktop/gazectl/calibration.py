"""Per-user mapping from gaze features to screen pixels.

Model: screen_x = w_x . phi_x(f), screen_y = w_y . phi_y(f), LINEAR and PER AXIS:
x from horizontal iris ratio + head yaw, y from vertical iris ratio + head pitch.

Why per axis (measured, Dec 2026 round 2, 4 bench recordings, held-out dots):
feeding all four features to both axes scored 238 px mean; splitting them scored 227 px,
and with the centre-hold offset (see Calibration.hold_offset) 238 -> 164 px. With 9
dots the cross terms (x from pitch, y from yaw) have nothing real to learn, so they only
fit noise - e.g. a head nod moved the cursor sideways.

Why linear (measured, Dec 2026, tools/gaze_bench.py, 3 sessions, held-out dots):
the old 2nd-order polynomial + head-translation terms (12 weights from 9 dots) scored
~410 px median error on dots it was not fitted to; this linear model scores ~220 px.
On a 640x480 webcam the iris moves only a pixel or two between screen regions and
most users aim largely with their head, so the curvature terms mostly fit noise.

Why ridge regression: with 9 targets the columns are strongly collinear (people turn
head AND eyes together), and ordinary least squares gives large, opposing weights
that blow up the moment the head moves. The penalty scales with the sample count so
its strength does not depend on frame rate.

cv_px is the leave-one-dot-out error: for each dot, fit on the other 8 and measure
how far that dot's gaze lands. Unlike the in-sample RMSE (which looked ~30 px while
real error was ~250 px), it is an honest estimate of accuracy, and the user profile,
snap radius and dwell are built on it.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .config import data_dir, read_json, write_json

N_X = N_Y = 3   # weights per axis incl. intercept (both models below have 2 features)
RIDGE = 0.1   # x sample count; fallback when there are too few dots to cross-validate
RIDGE_GRID = (0.03, 0.1, 0.3)   # picked per user by leave-one-dot-out (wider grids overfit 9 dots)

# Feature vector f (tracker.GazeFeatures.vector):
#   0 h, 1 v (iris in eye), 2 yaw, 3 pitch (head, rad), 4 tx, 5 ty (nose in image 0..1),
#   6 hx, 7 hy (head ray on the camera plane, cm), 8 dist (face to camera, cm)
MODELS = ("axis", "geo", "geo+cnn", "axis+lu", "geo+cnn+lu")
N_FEAT = {"axis": 2, "geo": 2, "geo+cnn": 3}   # feature columns per axis
DEFAULT_MODEL = "axis"


def phi_x(f: np.ndarray, model: str = DEFAULT_MODEL) -> np.ndarray:
    model = model.replace("+lu", "")
    """Feature columns (no intercept) for screen x.
    axis: iris h + head yaw. tx/ty are unused: head translation terms made held-out
          error worse on every bench recording.
    geo:  where the head ray meets the screen plane + the eye's own rotation scaled by
          distance (the same eye turn covers twice the screen at twice the distance).
          Head position is built in, so moving in the chair needs no new weights."""
    if model == "geo":
        return np.array([f[6], f[8] * f[0]])
    if model == "geo+cnn":   # + BlazeGaze output (appearance.py), appended as f[9], f[10]
        return np.array([f[6], f[8] * f[0], f[9]])
    return np.array([f[0], f[2]])


def phi_y(f: np.ndarray, model: str = DEFAULT_MODEL) -> np.ndarray:
    """Feature columns for screen y: vertical iris ratio + head pitch (or the geo pair)."""
    if model.endswith("+lu"):
        # + upper-eyelid height (f[11]): the lid rides up and down with the eye, and on a
        # webcam it moves more pixels than the iris does vertically. MPIIFaceGaze, all
        # 15 people, after moving: vertical error 2.97 -> 2.47 cm (axis), 1.65 -> 1.56 cm
        # (geo+cnn); overall 5.2 -> 4.6 deg (axis). The lower lid as well added nothing.
        return np.r_[phi_y(f, model[:-3]), f[11]]
    if model == "geo":
        return np.array([f[7], f[8] * f[1]])
    if model == "geo+cnn":
        return np.array([f[7], f[8] * f[1], f[10]])
    return np.array([f[1], f[3]])


def _cols(F: np.ndarray, model: str):
    return np.stack([phi_x(r, model) for r in F]), np.stack([phi_y(r, model) for r in F])


def _ridge(X: np.ndarray, y: np.ndarray, lam: float) -> np.ndarray:
    reg = lam * len(X) * np.eye(X.shape[1])
    reg[0, 0] = 0  # never shrink the intercept
    return np.linalg.solve(X.T @ X + reg, X.T @ y)


def _with_intercept(C: np.ndarray, mean: np.ndarray, std: np.ndarray) -> np.ndarray:
    return np.hstack([np.ones((len(C), 1)), (C - mean) / std])


def nine_points(width: int, height: int, margin: float = 0.08, cols: int = 3, rows: int = 3) -> list[tuple[int, int]]:
    # 8% margin: points at the very edge are hard to fixate and MediaPipe loses the
    # iris when the eye is rotated to its limit, so we calibrate slightly inside and
    # let the polynomial extrapolate the last few percent.
    xs = list(np.linspace(margin, 1 - margin, cols))
    ys = list(np.linspace(margin, 1 - margin, rows))
    return [(int(x * width), int(y * height)) for y in ys for x in xs]


@dataclass
class Calibration:
    wx: np.ndarray
    wy: np.ndarray
    mean: np.ndarray   # column normalisation (x columns then y columns), so ridge
    std: np.ndarray    # penalises all columns fairly
    ear_open: float    # user's own open-eye EAR; blink threshold is set relative to it
    rmse_px: float
    cv_px: float = float("nan")   # leave-one-dot-out error: the honest accuracy number
    lam: float = RIDGE            # ridge strength chosen for this user
    model: str = DEFAULT_MODEL
    ref_t: tuple = (0.5, 0.5)     # mean nose position in the image during calibration
    ref_pose: tuple = (float("nan"), float("nan"))   # mean head yaw, pitch (rad) during calibration

    def predict(self, f: np.ndarray) -> tuple[float, float]:
        nx = len(self.wx) - 1
        cx, cy = phi_x(f, self.model), phi_y(f, self.model)
        zx = (cx - self.mean[:nx]) / self.std[:nx]
        zy = (cy - self.mean[nx:]) / self.std[nx:]
        return float(self.wx[0] + zx @ self.wx[1:]), float(self.wy[0] + zy @ self.wy[1:])

    @classmethod
    def _solve(cls, F: np.ndarray, T: np.ndarray, lam: float, model: str = DEFAULT_MODEL):
        Cx, Cy = _cols(F, model)
        C = np.hstack([Cx, Cy])
        mean, std = C.mean(axis=0), C.std(axis=0) + 1e-6
        nx = Cx.shape[1]
        Xx = _with_intercept(Cx, mean[:nx], std[:nx])
        Xy = _with_intercept(Cy, mean[nx:], std[nx:])
        return _ridge(Xx, T[:, 0], lam), _ridge(Xy, T[:, 1], lam), mean, std, (Xx, Xy)

    @classmethod
    def fit(cls, feats: list[np.ndarray], targets: list[tuple[float, float]],
            ears: list[float], lam: float | None = None, model: str = DEFAULT_MODEL) -> "Calibration":
        F = np.asarray(feats, dtype=np.float64)
        T = np.asarray(targets, dtype=np.float64)
        if len(F) < 20:
            raise ValueError("Too few calibration samples - was the face visible?")
        # Clean, steady calibrations want almost no penalty (it only biases them);
        # noisy ones need a lot. Choose per user by leave-one-dot-out error.
        cv = float("nan")
        if lam is None:
            best = None
            for cand in RIDGE_GRID:
                errs = [e for _, e in cls.held_out(F, T, cand, model)]
                if errs and (best is None or np.mean(errs) < best[0]):
                    best = (float(np.mean(errs)), cand, float(np.median(errs)))
            lam, cv = (best[1], best[2]) if best else (RIDGE, float("nan"))
        wx, wy, mean, std, X = cls._solve(F, T, lam, model)
        pred = np.stack([X[0] @ wx, X[1] @ wy], axis=1)
        rmse = float(np.sqrt(np.mean(np.sum((pred - T) ** 2, axis=1))))
        cal = cls(wx, wy, mean, std, float(np.median(ears)), rmse, model=model,
                  ref_t=(float(F[:, 4].mean()), float(F[:, 5].mean())),
                  ref_pose=(float(F[:, 2].mean()), float(F[:, 3].mean())))
        if np.isnan(cv):
            errs = [e for _, e in cls.held_out(F, T, lam, model)]
            cv = float(np.median(errs)) if errs else rmse
        cal.cv_px, cal.lam = cv, lam
        return cal

    @classmethod
    def held_out(cls, F: np.ndarray, T: np.ndarray, lam: float = RIDGE, model: str = DEFAULT_MODEL):
        """Leave-one-dot-out: yields (dot, error of that dot's median gaze when the
        model was fitted without it). Needs >= 4 dots."""
        F = np.asarray(F, dtype=np.float64); T = np.asarray(T, dtype=np.float64)
        dots = np.unique(T, axis=0)
        if len(dots) < 4:
            return
        for d in dots:
            m = np.all(T == d, axis=1)
            if m.all() or (~m).sum() < 10:
                continue
            wx, wy, mean, std, _ = cls._solve(F[~m], T[~m], lam, model)
            c = cls(wx, wy, mean, std, 0.0, float("nan"), model=model)
            p = np.median(np.array([c.predict(r) for r in F[m]]), axis=0)
            yield (float(d[0]), float(d[1])), float(np.hypot(*(p - d)))

    @classmethod
    def held_out_models(cls, F: np.ndarray, T: np.ndarray, lam: float = RIDGE, model: str = DEFAULT_MODEL):
        """Leave-one-dot-out models: {dot: Calibration fitted without that dot}."""
        F = np.asarray(F, dtype=np.float64); T = np.asarray(T, dtype=np.float64)
        out = {}
        for d in np.unique(T, axis=0):
            m = np.all(T == d, axis=1)
            if (~m).sum() < 10:
                continue
            wx, wy, mean, std, _ = cls._solve(F[~m], T[~m], lam, model)
            out[(float(d[0]), float(d[1]))] = cls(wx, wy, mean, std, 0.0, float("nan"), model=model)
        return out

    def save(self) -> None:
        d = {k: (v.tolist() if isinstance(v, np.ndarray) else v) for k, v in self.__dict__.items()}
        write_json(data_dir() / "calibration.json", d, backup=True)

    @classmethod
    def load(cls) -> "Calibration | None":
        d = read_json(data_dir() / "calibration.json", None)
        if not isinstance(d, dict):
            return None
        try:
            for k in ("wx", "wy", "mean", "std"):
                d[k] = np.array(d[k], dtype=np.float64)
            d.setdefault("cv_px", d.get("rmse_px", float("nan")))
            if len(d["mean"]) == 6 and "model" not in d:
                # Round-2/3 file: normalisation over the 6 raw features. Keep it (no forced
                # recalibration) by picking out the columns the axis model uses.
                d["ref_t"] = (float(d["mean"][4]), float(d["mean"][5]))
                d["mean"], d["std"] = d["mean"][[0, 2, 1, 3]], d["std"][[0, 2, 1, 3]]
            d["ref_t"] = tuple(d.get("ref_t", (0.5, 0.5)))
            d["ref_pose"] = tuple(float(v) if v is not None else float("nan")
                                  for v in d.get("ref_pose", (None, None)))
            cal = cls(**d)
        except (TypeError, KeyError, ValueError):
            return None  # old/corrupt format -> force recalibration rather than mis-aim
        # A pre-round-2 file has 5 shared weights per axis: reject it, so the user
        # recalibrates instead of being aimed with weights read through the wrong features.
        n = N_FEAT.get(cal.model.replace("+lu", ""), -1) + 1
        ny = n + cal.model.endswith("+lu")   # the lid column is y-only
        if cal.model not in MODELS or cal.wx.shape != (n,) or cal.wy.shape != (ny,) or not np.all(np.isfinite(cal.wx)) or not np.all(np.isfinite(cal.wy)):
            return None
        return cal


def robust_samples(samples: list[np.ndarray]) -> list[np.ndarray]:
    """Drop the samples furthest from the median for one calibration point.

    Users glance away, blink, or arrive late at a dot; a few outliers would otherwise
    drag the fit. Keeping the closest 70% is crude but works well in practice.
    """
    if len(samples) < 5:
        return samples
    S = np.asarray(samples)
    d = np.linalg.norm(S[:, :2] - np.median(S[:, :2], axis=0), axis=1)
    keep = np.argsort(d)[: max(3, int(len(S) * 0.7))]
    return [S[i] for i in keep]


HOLD_BIAS_LIM = 200.0   # same clamp as the app's drift learning


def hold_offset(cal: Calibration, feats: list[np.ndarray], target: tuple[float, float],
                lim: float = HOLD_BIAS_LIM) -> tuple[float, float]:
    """Offset that puts the median gaze of the post-calibration centre hold on the
    centre dot. Used to seed the drift bias.

    Why (measured, Dec 2026 round 2): on 3 of 4 bench recordings the whole map sat
    150-300 px too LOW after calibration, at the same offset for every later dot (also
    at the centre stare). During the 9 dots, users pitch their head to reach the
    extreme rows; afterwards they hold the head steadier and aim more with the eyes, so
    the pitch-heavy fit lands short of where they look. The hold test already makes the
    user stare at a known point, so its residual is a free, honest measure of that
    offset. Seeding the bias with it cut held-out error 227 -> 164 px. Clamped, because
    a user who glanced away during the hold would otherwise shift everything.
    """
    if len(feats) < 10:
        return 0.0, 0.0
    P = np.array([cal.predict(f) for f in feats])
    m = np.median(P, axis=0)
    dx, dy = target[0] - m[0], target[1] - m[1]
    return float(np.clip(dx, -lim, lim)), float(np.clip(dy, -lim, lim))
