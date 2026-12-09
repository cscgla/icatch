"""Per-user gaze profile: measure the person, then fit the interface to them.

Apple's eye tracking uses one set of timings for everyone. A stroke survivor with
nystagmus, someone with Parkinson's tremor and a tired ALS patient with a slowly
drooping gaze need very different dwell times and target sizes. Calibration already
records ~2 s of gaze per dot, so we get these measurements for free:

- jitter_px     spread of gaze while holding still on a dot (sets how big targets
                must be and how wide the intent model's likelihood is)
- tremor_px     sample-to-sample shake (high frequency). Tremor gets heavier
                smoothing and a slightly longer dwell, so shaking never "completes" a dwell
- drift_px_s    slow slide while fixating (fatigue, droop); reported to carers and
                used to decide how aggressively to apply drift correction
- hold_s        how long they can keep a steady gaze (from a 4 s hold test). The dwell
                time must stay comfortably under this, or selection becomes impossible

All numbers are in screen pixels after the calibration mapping, so they describe the
whole system (person + camera + lighting), which is what the settings need.
"""
from __future__ import annotations

import json
from dataclasses import asdict, dataclass

import numpy as np

from .config import data_dir


@dataclass
class Profile:
    jitter_px: float
    tremor_px: float
    drift_px_s: float
    hold_s: float
    calib_rmse_px: float
    # derived settings
    sigma_px: float
    snap_radius_px: float
    dwell_s: float
    max_cols: int
    smooth_min_cutoff: float

    def summary(self) -> str:
        return (f"Shake {self.jitter_px:.0f}px, tremor {self.tremor_px:.0f}px, steady hold {self.hold_s:.1f}s "
                f"-> dwell {self.dwell_s:.1f}s, snap {self.snap_radius_px:.0f}px, {self.max_cols} tiles per row")

    def save(self) -> None:
        (data_dir() / "profile.json").write_text(json.dumps(asdict(self), indent=1), encoding="utf-8")

    @classmethod
    def load(cls) -> "Profile | None":
        p = data_dir() / "profile.json"
        if not p.exists():
            return None
        try:
            return cls(**json.loads(p.read_text(encoding="utf-8")))
        except (TypeError, ValueError):
            return None


def _longest_steady(ts: np.ndarray, xy: np.ndarray, radius: float, grace_s: float = 0.2) -> float:
    """Longest time the gaze stayed within `radius` of where the run started, allowing
    excursions up to `grace_s` - the same blink/noise tolerance the dwell timer has, so
    single noisy samples don't make a steady user look unsteady."""
    best, start, out_since = 0.0, 0, None
    anchor = xy[0]
    for i in range(1, len(xy)):
        if np.linalg.norm(xy[i] - anchor) > radius:
            out_since = ts[i] if out_since is None else out_since
            if ts[i] - out_since > grace_s:
                start, anchor, out_since = i, xy[i], None
                continue
        else:
            out_since = None
            if i - start < 15:   # settle the anchor on the first half second of the run
                anchor = np.median(xy[start:i + 1], axis=0)
        best = max(best, ts[i] - ts[start])
    return float(best)


DWELL_MIN, DWELL_MAX = 1.2, 2.2


def derive(jitter: float, tremor: float, drift: float, hold: float, rmse: float,
           base_dwell: float = 1.6) -> Profile:
    # Total uncertainty the intent model should expect = shake + residual calibration error.
    sigma = float(np.clip(np.hypot(jitter, rmse * 0.7), 35, 200))
    snap = float(np.clip(3.0 * sigma, 100, 320))
    dwell = base_dwell + (0.25 if tremor > 20 else 0.0)
    # A dwell the user can't physically hold is a broken UI: keep it at 70% of their
    # measured hold - but never under DWELL_MIN. Round 2 live test: a 1.2 s dwell on a
    # jumpy cursor fired faster than the user could react; the fixation filter now
    # keeps the cursor still, so a longer dwell is holdable. Over DWELL_MAX is tiring.
    dwell = float(np.clip(min(dwell, 0.7 * hold), DWELL_MIN, DWELL_MAX))
    cols = 4 if sigma < 55 else 3 if sigma < 95 else 2
    # Light pre-smoothing (see config.smooth_min_cutoff: heavy cutoffs made the cursor
    # trail the eyes by ~0.4 s); tremor gets a bit more, the fixation filter does the rest.
    cutoff = 1.0 if tremor > 20 else 2.0
    return Profile(round(jitter, 1), round(tremor, 1), round(drift, 1), round(hold, 2), round(rmse, 1),
                   round(sigma, 1), round(snap), round(dwell, 2), cols, cutoff)


def measure(points: list[tuple[tuple[float, float], np.ndarray, np.ndarray]],
            hold: tuple[np.ndarray, np.ndarray] | None, rmse: float, base_dwell: float = 1.6) -> Profile:
    """points: [(target_xy, times[N], gaze_xy[N,2])] per calibration dot, gaze already
    mapped through the fitted calibration. hold: (times, gaze_xy) from the hold test."""
    jit, trem, drift = [], [], []
    for _, ts, xy in points:
        if len(xy) < 8:
            continue
        # Robust spreads (1.4826 x median absolute deviation = sigma for Gaussian noise):
        # one glance away from the dot must not make the user look "shaky" for good.
        c = np.abs(xy - np.median(xy, axis=0))
        jit.append(float(1.4826 * np.median(c)))
        d = np.abs(np.diff(xy, axis=0))
        trem.append(float(1.4826 * np.median(d) / np.sqrt(2)))   # diff of iid noise has 2x variance
        if ts[-1] - ts[0] > 0.3:
            # Median of the first third vs the last third, not a least-squares slope: a
            # couple of samples from the eyes leaving early would dominate a fit.
            k = len(xy) // 3
            dt = np.median(ts[-k:]) - np.median(ts[:k])
            if dt > 0:
                drift.append(float(np.linalg.norm(np.median(xy[-k:], axis=0) - np.median(xy[:k], axis=0)) / dt))
    jitter = float(np.median(jit)) if jit else 60.0
    tremor = float(np.median(trem)) if trem else 10.0
    dr = float(np.median(drift)) if drift else 0.0
    if hold is not None and len(hold[1]) > 10:
        h = _longest_steady(hold[0], hold[1], max(60.0, 2.5 * jitter))
    else:
        h = 3.0
    return derive(jitter, tremor, dr, h, rmse, base_dwell)
