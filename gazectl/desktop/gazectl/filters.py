"""One Euro filter (Casiez et al., CHI 2012).

Why not a moving average: gaze has two regimes. During a fixation we want heavy
smoothing (webcam iris jitter is several pixels per frame, which would make the dwell
ring reset constantly). During a saccade we want almost none, otherwise the cursor
lags 300 ms behind the eye and users overshoot. One Euro adapts its cutoff to speed,
so it gives both with two knobs.
"""
from __future__ import annotations

import math


class _LowPass:
    def __init__(self) -> None:
        self.y: float | None = None

    def __call__(self, x: float, alpha: float) -> float:
        self.y = x if self.y is None else alpha * x + (1 - alpha) * self.y
        return self.y


def _alpha(cutoff_hz: float, dt: float) -> float:
    tau = 1.0 / (2 * math.pi * cutoff_hz)
    return 1.0 / (1.0 + tau / dt)


class OneEuro:
    def __init__(self, min_cutoff: float = 0.5, beta: float = 0.003, d_cutoff: float = 1.0) -> None:
        # min_cutoff low = steady fixations; beta = how fast it "lets go" when the eye jumps.
        self.min_cutoff, self.beta, self.d_cutoff = min_cutoff, beta, d_cutoff
        self.x, self.dx = _LowPass(), _LowPass()
        self.t_prev: float | None = None
        self.x_prev: float | None = None

    def reset(self) -> None:
        self.__init__(self.min_cutoff, self.beta, self.d_cutoff)

    def __call__(self, x: float, t: float) -> float:
        if self.t_prev is None or t <= self.t_prev:
            self.t_prev, self.x_prev = t, x
            return self.x(x, 1.0)
        dt = t - self.t_prev
        dx = (x - self.x_prev) / dt
        edx = self.dx(dx, _alpha(self.d_cutoff, dt))
        cutoff = self.min_cutoff + self.beta * abs(edx)
        out = self.x(x, _alpha(cutoff, dt))
        self.t_prev, self.x_prev = t, x
        return out


class OneEuro2D:
    def __init__(self, **kw) -> None:
        self.fx, self.fy = OneEuro(**kw), OneEuro(**kw)

    def __call__(self, x: float, y: float, t: float) -> tuple[float, float]:
        return self.fx(x, t), self.fy(y, t)

    def reset(self) -> None:
        self.fx.reset()
        self.fy.reset()


class Median2D:
    """Rolling per-axis median of the last n gaze samples, run before One Euro.

    Why: webcam gaze has single-frame outliers (a mis-tracked iris, a half blink) that
    One Euro reads as speed and lets through, which breaks the fixation filter and
    resets the dwell ring. A median drops them outright. Measured on the bench stares
    (tools/accuracy_report.py, Dec 2026): n=5 cut frame-to-frame jitter 42 -> 17 px and
    cursor moves while staring 4.2 -> 2.6 /s (fixating 91% -> 94% of the time), at
    +0.07 s to settle on a new target; n=9 settled 0.13 s later, so 5 is the default.
    """

    def __init__(self, n: int = 5, gap_s: float = 0.3) -> None:
        self.n, self.gap_s = n, gap_s
        self.buf: list[tuple[float, float]] = []
        self.t: float | None = None

    def __call__(self, x: float, y: float, t: float) -> tuple[float, float]:
        if self.n <= 1:
            return x, y
        # After a tracking gap the old samples belong to a different look: start over.
        if self.t is not None and t - self.t > self.gap_s:
            self.buf.clear()
        self.t = t
        self.buf.append((x, y))
        del self.buf[:-self.n]
        xs = sorted(p[0] for p in self.buf); ys = sorted(p[1] for p in self.buf)
        k = len(xs) // 2
        if len(xs) % 2:
            return xs[k], ys[k]
        return (xs[k - 1] + xs[k]) / 2, (ys[k - 1] + ys[k]) / 2

    def reset(self) -> None:
        self.buf.clear()
        self.t = None
