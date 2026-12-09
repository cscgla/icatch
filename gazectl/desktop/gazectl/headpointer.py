"""Head pointer: steer the cursor with small head movements, like a joystick.

Why (round 2 live test, Dec 2026): webcam eye tracking is ~4 degrees off at best
(about 200 px on a laptop), and the eyes jump several times a second, so a gaze cursor
can never sit still on a small button. The webcam tools people with motor impairments
actually use every day (Camera Mouse, Enable Viacam, Google's Project Gameface) steer
with the head instead: the head moves slowly and only when the user means it to.

Joystick, not absolute mapping: the nose tip's offset from a neutral pose (captured
when the mode starts, or on "recentre") sets the cursor's VELOCITY. A small offset
crawls for fine aiming, a bigger one moves faster, and holding the head at neutral
leaves the cursor exactly where it is, so a dwell can complete.

  * dead zone (default 1.5% of the frame): natural sway and breathing do nothing
  * response curve (exponent 1.6): fine control near neutral, speed further out
  * max speed (px/s) x speed setting: slow by default; the user can raise it
"""
from __future__ import annotations

import math


class HeadPointer:
    FULL_OFFSET = 0.06   # nose offset (fraction of the frame) that gives full speed: a modest head turn

    def __init__(self, width: float, height: float, dead_zone: float = 0.015, max_px_s: float = 500.0,
                 speed: float = 1.0, curve: float = 1.6, mirror: bool = True) -> None:
        self.W, self.H = width, height
        self.dead_zone, self.max_px_s, self.speed, self.curve = dead_zone, max_px_s, speed, curve
        # The webcam picture is not mirrored: turning the head to the user's right moves
        # the nose to the IMAGE's left, so x is flipped to move the cursor to their right.
        self.mirror = mirror
        self.neutral: tuple[float, float] | None = None
        self.pos = (width / 2, height / 2)
        self._t: float | None = None

    def recentre(self, nx: float, ny: float) -> None:
        """Current head pose becomes 'no movement'."""
        self.neutral = (nx, ny)
        self._t = None

    def jump(self, x: float, y: float) -> None:
        """Hybrid mode: a gaze fixation moves the cursor to the right area at once."""
        self.pos = (min(max(x, 0.0), self.W), min(max(y, 0.0), self.H))

    def velocity(self, dx: float, dy: float) -> tuple[float, float]:
        """Cursor velocity (px/s) for a nose offset (frame fractions) from neutral."""
        def axis(d: float) -> float:
            m = abs(d) - self.dead_zone
            if m <= 0:
                return 0.0
            k = min(1.0, m / (self.FULL_OFFSET - self.dead_zone)) ** self.curve
            return math.copysign(k * self.max_px_s * self.speed, d)
        return axis(-dx if self.mirror else dx), axis(dy)

    def update(self, nx: float, ny: float, t: float) -> tuple[float, float]:
        if self.neutral is None:
            self.recentre(nx, ny)
        dt = 0.0 if self._t is None else min(0.1, max(0.0, t - self._t))   # cap: a dropped second must not fling it
        self._t = t
        vx, vy = self.velocity(nx - self.neutral[0], ny - self.neutral[1])
        self.jump(self.pos[0] + vx * dt, self.pos[1] + vy * dt)
        return self.pos
