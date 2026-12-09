"""Reading mode (docs/IMPROVEMENTS.md #11): the page scrolls itself while the user reads.

When the gaze has rested in the bottom part of the screen for HOLD_S, the page moves
up by STEP of the screen height, so the line being read lands in the upper half and
reading goes on without a trip to the menu. A long blink pauses / resumes it (e.g. to
look at a picture near the bottom). Pure logic, so tools/reading_sim.py can test it.
"""
from __future__ import annotations


class ReadingScroller:
    BOTTOM = 2 / 3      # the bottom third triggers
    HOLD_S = 0.8        # a passing glance at the bottom doesn't scroll
    STEP = 1 / 3        # of the screen height per scroll
    COOLDOWN_S = 1.5    # let the eyes find their line again after a jump

    def __init__(self, h: float) -> None:
        self.h = h
        self.on = False
        self.paused = False
        self._since: float | None = None
        self._next = 0.0

    def toggle_pause(self) -> None:
        self.paused = not self.paused
        self._since = None

    def update(self, t: float, y: float | None) -> int:
        """Pixels to scroll down now (0 = none)."""
        if not self.on or self.paused or y is None or t < self._next:
            self._since = None
            return 0
        if y < self.h * self.BOTTOM:
            self._since = None
            return 0
        if self._since is None:
            self._since = t
        if t - self._since < self.HOLD_S:
            return 0
        self._since, self._next = None, t + self.COOLDOWN_S
        return int(self.h * self.STEP)
