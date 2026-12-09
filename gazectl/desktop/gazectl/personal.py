"""Few-shot personalisation of the eye model (per user, on this computer only).

What it learns: the error this user still has after calibration + OnlineCorrection
(recal.py), as a function of BlazeGaze's 16-number last hidden layer (appearance.py).
That layer describes how this person's eyes look at this moment (lid shape, iris
shading), which the 2-number BlazeGaze output and our landmark features flatten away.
It is a ridge regression trained on this user's calibration frames plus their
confirmed picks - the same "update only the last layer" idea as WebEyeTrack's
few-shot head, without a deep-learning framework.

Measured on MPIIFaceGaze (tools/train_gaze_head.py, Dec 2026), calibrating on one day
and testing on later days, the strength (RIDGE = 300) chosen on p00-p09 only:
  * held-out p10-p14, 20 picks: mean 4.15 -> 4.04 deg, P95 8.79 -> 8.18 deg; better for
    13 of 15 people.
  * with only 5 picks, recal alone is WORSE than no picks (3.57 -> 3.87 deg mean: a
    gain + offset fitted to 5 points overshoots); with this head it is 3.52.
  * with 0 picks it changes nothing (3.57 -> 3.59), so it switches on at MIN_PICKS.
Trained only on the user's own data: nothing from any dataset ships in it.
"""
from __future__ import annotations

import numpy as np

from .config import data_dir, read_json, write_json
from .recal import COMMIT_S, MAX_PAIRS, UNDO_S

RIDGE = 300.0
MIN_PICKS = 5
CAL_PER_DOT = 8     # calibration frames per dot, as in the measurement (dataset_eval.PER_DOT)


def _ridge(X: np.ndarray, Y: np.ndarray, lam: float):
    mu, sd = X.mean(0), X.std(0) + 1e-6
    Z = np.c_[(X - mu) / sd, np.ones(len(X))]
    R = lam * np.eye(Z.shape[1]); R[-1, -1] = 0      # don't shrink the intercept
    W = np.linalg.solve(Z.T @ Z + R, Z.T @ Y)
    return mu, sd, W


class PersonalHead:
    def __init__(self, fingerprint: str = "") -> None:
        self.fingerprint = fingerprint
        self.cal: list[tuple] = []       # (h[16], raw_x, raw_y, target_x, target_y)
        self.picks: list[tuple] = []     # same, committed
        self.pending: list[tuple] = []   # (... , t) not yet committed
        self._last_commit: float | None = None
        self.model = None

    def set_calibration(self, samples: list[tuple], fingerprint: str) -> None:
        self.cal = [s for s in samples if np.all(np.isfinite(s[0]))]
        self.picks, self.pending, self.fingerprint, self.model = [], [], fingerprint, None

    # Same commit / undo rules as OnlineCorrection, so a pick undone with Back or
    # backspace is never learned here either.
    def add(self, h: np.ndarray | None, raw: tuple[float, float], target: tuple[float, float], t: float) -> None:
        if h is not None and np.all(np.isfinite(h)):
            self.pending.append((np.asarray(h, float), *raw, *target, t))

    def cancel(self, t: float | None = None) -> None:
        if self.pending:
            self.pending.pop()
            return
        if t is not None and self.picks and self._last_commit is not None and t - self._last_commit < UNDO_S:
            self.picks.pop()
            self._last_commit = None

    def tick(self, t: float) -> bool:
        done = [p for p in self.pending if t - p[5] >= COMMIT_S]
        if not done:
            return False
        self.pending = [p for p in self.pending if t - p[5] < COMMIT_S]
        self.picks += [p[:5] for p in done]
        del self.picks[:-MAX_PAIRS]
        self._last_commit = t
        return True

    def refit(self, recal) -> None:
        """Fit on residuals left by the CURRENT OnlineCorrection (it changes with picks)."""
        self.model = None
        if len(self.picks) < MIN_PICKS or not self.cal:
            return
        S = self.cal + self.picks
        H = np.array([s[0] for s in S])
        R = np.array([(s[3], s[4]) for s in S]) - np.array([recal.apply(s[1], s[2]) for s in S])
        self.model = _ridge(H, R, RIDGE)

    def apply(self, h: np.ndarray | None) -> tuple[float, float]:
        if self.model is None or h is None or not np.all(np.isfinite(h)):
            return 0.0, 0.0
        mu, sd, W = self.model
        d = np.r_[(np.asarray(h, float) - mu) / sd, 1.0] @ W
        return float(d[0]), float(d[1])

    # -- persistence: per calibration, like correction.json ----------------------
    def save(self) -> None:
        enc = lambda L: [[*map(float, s[0]), *map(float, s[1:5])] for s in L]
        write_json(data_dir() / "personal.json", {"fingerprint": self.fingerprint,
                                                  "cal": enc(self.cal), "picks": enc(self.picks)})

    @classmethod
    def load(cls, fingerprint: str) -> "PersonalHead":
        p = cls(fingerprint)
        d = read_json(data_dir() / "personal.json", None)
        if isinstance(d, dict) and d.get("fingerprint") == fingerprint:
            try:
                dec = lambda L: [(np.array(r[:-4], float), *map(float, r[-4:])) for r in L]
                p.cal, p.picks = dec(d["cal"]), dec(d["picks"])[-MAX_PAIRS:]
            except (KeyError, TypeError, ValueError):
                p.cal, p.picks = [], []
        return p
