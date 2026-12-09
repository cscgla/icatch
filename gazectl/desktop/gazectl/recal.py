"""Silent recalibration: keep correcting the gaze map from what the user confirms.

Why (measured, Dec 2026 round 3, tools/gaze_diag.py on 4 bench recordings): the
cursor moves the right WAY but not far enough. Predicted vs true position on held-out
dots has a slope of only 0.43-0.56 vertically (0.88-1.06 horizontally) plus a
constant offset of up to ~60 px. That is exactly "I look at one thing and the cursor
points at another, in the right direction". The cause is behavioural: during the 9
dots people pitch their head to reach the top and bottom rows; afterwards they hold
the head steadier and aim more with the eyes, which the fit under-weights. A single
offset (the old drift bias) cannot fix a slope.

So every confirmed selection becomes a free calibration sample: the user was looking
at the target's centre, and we know what the raw model said. From the last ~40 such
pairs we fit, per axis, an affine correction  screen = c + a + b * (raw - c)
(c = screen centre), recency-weighted, and pulled toward "no change beyond the hold
offset" (a = hold offset, b = 1) so a handful of samples can't swing it.

Guards:
  * a pair is only committed after COMMIT_S with no Back / Close / cancel: a selection
    the user immediately undoes was probably the wrong target, so its centre is not
    where they looked
  * huge targets (> MAX_TARGET_PX) are skipped: the user may be reading any part of them
  * gain clamped to [GAIN_MIN, GAIN_MAX], offset to +-OFFSET_LIM: a run of wrong snaps
    can bend the map, never flip or fling it
  * persisted with a fingerprint of the calibration it corrects; a new calibration
    starts it fresh (its raw outputs mean something else)
"""
from __future__ import annotations

import hashlib
from dataclasses import dataclass, field

import numpy as np

from .config import data_dir, read_json, write_json

MAX_PAIRS = 40
HALF_LIFE = 20          # pairs: the 20th most recent counts half as much as the newest
COMMIT_S = 3.0
UNDO_S = 8.0            # an undo this soon after a commit takes that pair back
MAX_TARGET_PX = 400.0
GAIN_MIN, GAIN_MAX = 0.7, 2.5
OFFSET_LIM = 250.0
PRIOR_OFFSET_N = 0.5    # the hold offset counts like half a pair: offsets drift (posture), learn them fast
PRIOR_GAIN_N = 2.0      # gain = 1 counts like 2 pairs placed PRIOR_SPREAD px from centre
# (bench, 2-fold on 4 sessions: 1 pair over-fitted one session, 4 barely moved the gain;
# 2 gave the best mean, 154 -> 139 px from 8 picks)
PRIOR_SPREAD = 300.0


def cal_fingerprint(cal) -> str:
    w = np.concatenate([np.ravel(cal.wx), np.ravel(cal.wy), np.ravel(cal.mean)])
    return hashlib.sha1(np.round(w, 6).tobytes()).hexdigest()[:12]


@dataclass
class OnlineCorrection:
    W: float
    H: float
    prior: tuple[float, float] = (0.0, 0.0)       # offset from the post-calibration hold
    a: list[float] = field(default_factory=lambda: [0.0, 0.0])
    b: list[float] = field(default_factory=lambda: [1.0, 1.0])
    pairs: list[tuple[float, float, float, float]] = field(default_factory=list)  # raw x, raw y, true x, true y
    pending: list[tuple[float, float, float, float, float]] = field(default_factory=list)  # + t
    fingerprint: str = ""

    def __post_init__(self) -> None:
        self.a = list(self.prior)
        self._last_commit: float | None = None

    # -- mapping -----------------------------------------------------------------
    def apply(self, x: float, y: float) -> tuple[float, float]:
        cx, cy = self.W / 2, self.H / 2
        return (cx + self.a[0] + self.b[0] * (x - cx), cy + self.a[1] + self.b[1] * (y - cy))

    def reset(self, prior: tuple[float, float], fingerprint: str = "") -> None:
        self.prior = (float(prior[0]), float(prior[1]))
        self.a, self.b = list(self.prior), [1.0, 1.0]
        self.pairs, self.pending, self.fingerprint = [], [], fingerprint

    # -- learning ----------------------------------------------------------------
    def add(self, raw: list[tuple[float, float]], target_center: tuple[float, float],
            target_size: tuple[float, float], t: float) -> bool:
        """Queue one selection: `raw` = the raw model's estimates while the user dwelt on
        the target (before this correction). Committed by tick() after COMMIT_S."""
        if len(raw) < 5 or max(target_size) > MAX_TARGET_PX:
            return False
        R = np.asarray(raw, dtype=float)
        mx, my = np.median(R, axis=0)
        self.pending.append((float(mx), float(my), float(target_center[0]), float(target_center[1]), t))
        return True

    def cancel(self, t: float | None = None) -> None:
        """The user undid the last selection (Back / Close / backspace): it was probably
        the wrong target, so don't learn from it. Also drops the newest committed pair
        if it was committed less than UNDO_S ago: on the keyboard the backspace often
        comes after the 3 s commit delay."""
        if self.pending:
            self.pending.pop()   # the undone pick is the newest one; older ones stand
            return
        if t is not None and self.pairs and self._last_commit is not None and t - self._last_commit < UNDO_S:
            self.pairs.pop()
            self._last_commit = None
            self.refit()

    def tick(self, t: float) -> bool:
        """Commit pairs older than COMMIT_S. True if the correction changed."""
        done = [p for p in self.pending if t - p[4] >= COMMIT_S]
        if not done:
            return False
        self.pending = [p for p in self.pending if t - p[4] < COMMIT_S]
        self.pairs += [p[:4] for p in done]
        self._last_commit = t
        del self.pairs[:-MAX_PAIRS]
        self.refit()
        return True

    def refit(self) -> None:
        if not self.pairs:
            self.a, self.b = list(self.prior), [1.0, 1.0]
            return
        P = np.asarray(self.pairs, dtype=float)
        n = len(P)
        w = 0.5 ** (np.arange(n)[::-1] / HALF_LIFE)    # newest pair has weight 1
        for ax, c in ((0, self.W / 2), (1, self.H / 2)):
            u, z = P[:, ax] - c, P[:, 2 + ax] - c       # raw and true, relative to centre
            # weighted ridge on [a, b] with prior [prior offset, 1]:
            # minimise sum w (z - a - b u)^2 + la (a - a0)^2 + lb (b - 1)^2
            la = PRIOR_OFFSET_N
            lb = PRIOR_GAIN_N * PRIOR_SPREAD ** 2
            A = np.array([[w.sum() + la, (w * u).sum()],
                          [(w * u).sum(), (w * u * u).sum() + lb]])
            r = np.array([(w * z).sum() + la * self.prior[ax], (w * u * z).sum() + lb * 1.0])
            a, b = np.linalg.solve(A, r)
            self.b[ax] = float(np.clip(b, GAIN_MIN, GAIN_MAX))
            # re-solve the offset for the clamped gain, so a clamp doesn't leave a bias behind
            a = ((w * (z - self.b[ax] * u)).sum() + la * self.prior[ax]) / (w.sum() + la)
            self.a[ax] = float(np.clip(a, -OFFSET_LIM, OFFSET_LIM))

    # -- persistence -------------------------------------------------------------
    def save(self) -> None:
        write_json(data_dir() / "correction.json", {
            "fingerprint": self.fingerprint, "prior": list(self.prior),
            "pairs": [list(p) for p in self.pairs], "W": self.W, "H": self.H})

    @classmethod
    def load(cls, W: float, H: float, fingerprint: str) -> "OnlineCorrection | None":
        d = read_json(data_dir() / "correction.json", None)
        if not isinstance(d, dict) or d.get("fingerprint") != fingerprint or (d.get("W"), d.get("H")) != (W, H):
            return None   # another calibration or another screen: its pairs don't apply
        try:
            oc = cls(W, H, prior=tuple(float(v) for v in d["prior"]))
            oc.pairs = [tuple(float(v) for v in p) for p in d["pairs"]][-MAX_PAIRS:]
        except (KeyError, TypeError, ValueError):
            return None
        oc.fingerprint = fingerprint
        oc.refit()
        return oc

    def summary(self) -> str:
        return (f"gain {self.b[0]:.2f}/{self.b[1]:.2f} offset {self.a[0]:+.0f}/{self.a[1]:+.0f} "
                f"from {len(self.pairs)} picks")
