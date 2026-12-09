"""Snap-to-target and dwell selection.

Webcam gaze is accurate to roughly 2-4 degrees, i.e. 100-200 px on a laptop screen.
Nobody can hit a 20 px button with that. But we usually *know* where the buttons are
(Chrome extension, Windows UI Automation, our own overlay), so instead of asking
"where exactly is the user looking?" we ask "which clickable thing is the user most
likely looking at?" - a much easier question.
"""
from __future__ import annotations

from dataclasses import dataclass, field
import math


@dataclass
class Target:
    id: str
    x: float
    y: float
    w: float
    h: float
    label: str = ""
    source: str = "overlay"     # overlay | chrome | uia
    risky: bool = False         # send / pay / delete -> needs an explicit confirm
    payload: dict = field(default_factory=dict)

    @property
    def center(self) -> tuple[float, float]:
        return self.x + self.w / 2, self.y + self.h / 2

    def distance(self, px: float, py: float) -> float:
        # Distance to the rectangle, 0 inside. Using the edge rather than the centre
        # means big targets (a whole tile) are as easy to hit as their size suggests.
        dx = max(self.x - px, 0, px - (self.x + self.w))
        dy = max(self.y - py, 0, py - (self.y + self.h))
        return math.hypot(dx, dy)


def snap(px: float, py: float, targets: list[Target], radius: float,
         current: Target | None = None, hysteresis: float = 40.0) -> Target | None:
    best, best_d = None, float("inf")
    for t in targets:
        d = t.distance(px, py)
        if d < best_d:
            best, best_d = t, d
    if best is None or best_d > radius:
        return None
    # Only stick to the current target while it is still selectable (panels swap their
    # targets, e.g. the payment slider exposes one segment at a time).
    if current is not None and best.id != current.id and any(t.id == current.id for t in targets):
        # Stickiness: with ~100 px of jitter the nearest target flips constantly
        # between neighbours, resetting the dwell ring. Only switch when the new
        # target is clearly closer.
        cd = current.distance(px, py)
        if cd <= radius and cd - best_d < hysteresis:
            return current
    return best


@dataclass
class DwellEvent:
    kind: str           # "select" | "armed"
    target: Target


class DwellSelector:
    def __init__(self, dwell_s: float, cooldown_s: float, confirm_window_s: float = 4.0) -> None:
        self.dwell_s, self.cooldown_s, self.confirm_window_s = dwell_s, cooldown_s, confirm_window_s
        self.current: Target | None = None
        self.since = 0.0
        self.last_seen = 0.0
        self.cooldown_until = 0.0
        self.armed: Target | None = None
        self.armed_at = 0.0
        self.progress = 0.0
        # "Midas touch" guard: after a selection the screen changes under a gaze that
        # has not moved, and whatever appears there would be selected one dwell later,
        # chaining unintended clicks. Until the gaze moves REFIX_PX away from where the
        # last selection happened, the dwell is doubled. Moving on to the next key
        # (the normal case) is unaffected; deliberately staring still works, slower.
        self.sel_pt: tuple[float, float] | None = None
        self.fresh = True
        self._t_last: float | None = None
        # Smart cancel: if the gaze wanders more than spread_px from where it has been
        # resting during this dwell, the user is looking elsewhere (or correcting a wrong
        # snap), so the ring restarts instead of finishing on a target they left.
        # None = off. Set from the user's measured jitter (Controller._apply_profile).
        self.spread_px: float | None = None
        self._pts: list[tuple[float, float]] = []

    REFIX_PX = 60.0
    REPEAT_S = 0.4
    _last_id = ""

    def hold_off(self, until: float) -> None:
        """No selection before `until` (e.g. right after calibration ends)."""
        self.cooldown_until = max(self.cooldown_until, until)
        self.reset()

    def reset(self) -> None:
        self.current, self.progress, self.armed = None, 0.0, None
        self._pts = []

    def update(self, t: float, target: Target | None, needs_confirm: bool,
               gaze: tuple[float, float] | None = None, paused: bool = False) -> DwellEvent | None:
        """paused=True: the eyes are travelling, not resting (fixation.py). The ring
        neither advances nor resets: it only fills while the user is actually looking."""
        prev_t, self._t_last = self._t_last, t
        if (gaze is not None and self.sel_pt is not None and not self.fresh and
                ((gaze[0] - self.sel_pt[0]) ** 2 + (gaze[1] - self.sel_pt[1]) ** 2) ** 0.5 > self.REFIX_PX):
            self.fresh = True
        if self.armed and t - self.armed_at > self.confirm_window_s:
            self.armed = None  # an armed action that isn't confirmed quietly expires
        if t < self.cooldown_until:
            self.progress = 0.0
            return None
        if self._spread_break(gaze):
            self.since, self.progress = t, 0.0
        if paused:
            if self.current is not None and prev_t is not None:
                self.since += t - prev_t
                self.last_seen = t
            return None
        if target is None:
            # Tolerate ~200 ms of loss (blinks, a dropped frame) without resetting:
            # a reset on every blink makes 1 s dwells nearly impossible for some users.
            if self.current and t - self.last_seen > 0.2:
                self.current, self.progress = None, 0.0
            return None
        self.last_seen = t
        if self.current is None or target.id != self.current.id:
            self.current, self.since = target, t
            self._pts = []
        # Per-target dwell (slider segments are short on purpose), doubled while the gaze
        # hasn't moved since the last selection (Midas-touch guard above).
        base = target.payload.get("dwell_s") or self.dwell_s
        need = base * (1.0 if self.fresh else 2.0)
        if target.payload.get("repeat") and not self.fresh and self._last_id == target.id:
            # Auto-repeat (scroll tiles): still looking at the tile just fired = "more".
            need = self.REPEAT_S
        self.progress = min(1.0, (t - self.since) / need)
        if self.progress < 1.0:
            return None
        self.cooldown_until = t + self.cooldown_s
        self.current, self.progress = None, 0.0
        self._last_id = target.id
        if gaze is not None:
            self.sel_pt, self.fresh = gaze, False
        if needs_confirm:
            self.armed, self.armed_at = target, t
            return DwellEvent("armed", target)
        return DwellEvent("select", target)

    def _spread_break(self, gaze) -> bool:
        if self.spread_px is None or gaze is None or self.current is None:
            return False
        if self.current.source != "overlay" or self.current.id.startswith("zoom:"):
            # Page links and zoom tiles are small: correcting the aim on them is normal,
            # and restarting there cost 91% -> 83% right link clicks (tools/zoom_sim.py).
            return False
        self._pts.append(gaze)
        n = len(self._pts)
        cx = sum(p[0] for p in self._pts) / n; cy = sum(p[1] for p in self._pts) / n
        if ((gaze[0] - cx) ** 2 + (gaze[1] - cy) ** 2) ** 0.5 > self.spread_px:
            self._pts = [gaze]
            return True
        return False

    def confirm(self, t: float) -> DwellEvent | None:
        """Called on a long blink. Fires the armed target, if any."""
        if self.armed and t - self.armed_at <= self.confirm_window_s:
            tgt, self.armed = self.armed, None
            self.cooldown_until = t + self.cooldown_s
            return DwellEvent("select", tgt)
        return None

