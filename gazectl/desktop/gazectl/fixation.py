"""Fixation filter: the cursor moves only when the eyes settle somewhere new.

Why (round 2 live test, Dec 2026): the cursor followed every webcam-noise wobble and
every flick of the eyes, so it "moved everywhere" faster than the user could react,
and edge gestures, scrolls and window buttons fired by accident. Raw gaze is never
still: the eye makes small jumps several times a second, and webcam noise adds
50-90 px of shake on top. People only *mean* the places where the gaze rests.

This is an online dispersion-threshold detector (I-DT, Salvucci & Goldberg 2000):
  * samples that stay within `radius` of their centroid for `min_dur` seconds are a
    fixation; the cursor glides (over `glide_s`, never a teleport) to its centroid
  * while the gaze is travelling (a saccade) or has not yet settled, the cursor holds
    still where it was, and `fixating` is False so the dwell ring does not advance
  * up to `max_outliers` stray samples in a row (a noise spike, a half-blink) are
    ignored instead of ending the fixation
"""
from __future__ import annotations

import math


class FixationFilter:
    def __init__(self, radius: float = 60.0, min_dur: float = 0.15, glide_s: float = 0.15,
                 max_outliers: int = 2, window: int = 45) -> None:
        self.radius, self.min_dur, self.glide_s = radius, min_dur, glide_s
        self.max_outliers, self.window = max_outliers, window
        self.reset()

    def reset(self) -> None:
        self._pts: list[tuple[float, float, float]] = []   # current candidate window (t, x, y)
        self._outliers: list[tuple[float, float, float]] = []
        self.fixating = False
        self.centre: tuple[float, float] | None = None      # last confirmed fixation centroid
        self._shown: tuple[float, float] | None = None       # where the cursor is drawn
        self._glide_from: tuple[float, float] | None = None
        self._glide_t0 = 0.0

    def _centroid(self, pts) -> tuple[float, float]:
        n = len(pts)
        return sum(p[1] for p in pts) / n, sum(p[2] for p in pts) / n

    def _fits(self, x: float, y: float) -> bool:
        cx, cy = self._centroid(self._pts)
        return math.hypot(x - cx, y - cy) <= self.radius

    def update(self, x: float, y: float, t: float) -> tuple[float, float]:
        """Feed one (smoothed) gaze sample; returns where the cursor should be drawn."""
        if not self._pts or self._fits(x, y):
            self._pts.append((t, x, y))
            self._outliers.clear()
        else:
            self._outliers.append((t, x, y))
            if len(self._outliers) > self.max_outliers:
                # The gaze really left: start a new candidate from the stray samples
                # that agree with each other (they are the start of the new fixation).
                self._pts, self._outliers = self._outliers[-1:], []
                self.fixating = False
        if len(self._pts) > self.window:
            del self._pts[: len(self._pts) - self.window]
        if not self.fixating and self._pts[-1][0] - self._pts[0][0] >= self.min_dur:
            self.fixating = True
            self._glide_from, self._glide_t0 = self._shown, t
        if self.fixating:
            self.centre = self._centroid(self._pts)
        target = self.centre
        if target is None:
            return x, y   # nothing settled yet (first frames): show the raw point
        if self._glide_from is not None and t - self._glide_t0 < self.glide_s:
            k = (t - self._glide_t0) / self.glide_s
            k = k * k * (3 - 2 * k)   # smoothstep: eases in and out, easier to follow
            fx, fy = self._glide_from
            self._shown = (fx + (target[0] - fx) * k, fy + (target[1] - fy) * k)
        else:
            self._shown = target
        return self._shown
