"""Whole-screen eye gestures: wake, sleep, pause, long blink, back, scroll, emergency.

This is a pure state machine (time in, events out) with no camera or GUI, so every
rule can be unit-tested with synthetic timelines. That matters more than usual here:
a bug that fires "Back" while someone is typing a message to their nurse is not a
cosmetic bug.
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

from .config import Timings


class Mode(Enum):
    SLEEP = "sleep"      # low-power: 5 fps presence check only
    AWAKE = "awake"
    PAUSED = "paused"    # tracking on but no actions; e.g. watching a video or resting


@dataclass
class Frame:
    t: float
    face: bool
    eyes_closed: bool
    x: float | None = None   # smoothed screen gaze (can be off-screen), None when eyes closed / no face
    y: float | None = None
    on_target: bool = False  # gaze currently snapped to a clickable thing (suppresses scroll zones)


class Gestures:
    def __init__(self, timings: Timings, width: int, height: int, edge_band_frac: float = 0.05,
                 edge_back: bool = True, edge_scroll: bool = True, edge_emergency: bool = True) -> None:
        self.T = timings
        # Which edge gestures exist. The app turns all three off by default (see
        # Settings.edge_back): at webcam accuracy the gaze lands on the edges by accident.
        self.edges = {"left": edge_back, "right": edge_emergency, "top": edge_scroll, "bottom": edge_scroll}
        self.w, self.h, self.band = width, height, edge_band_frac
        self.mode = Mode.SLEEP
        self._wake_since: float | None = None
        self._last_face = 0.0
        self._closed_since: float | None = None
        self._closure_consumed = False
        self._zone: str | None = None
        self._zone_since = 0.0
        self._zone_fired = False
        self._next_scroll = 0.0
        self.emergency_deadline: float | None = None

    # ---- progress values for the overlay (so the user can *see* a gesture building) ----
    def zone_progress(self, t: float) -> tuple[str | None, float]:
        need = {"left": self.T.back_s, "right": self.T.emergency_s,
                "top": self.T.scroll_s, "bottom": self.T.scroll_s}.get(self._zone or "", 1)
        return self._zone, (min(1.0, (t - self._zone_since) / need) if self._zone else 0.0)

    def _zone_of(self, f: Frame) -> str | None:
        z = self._raw_zone(f)
        return z if z is not None and self.edges[z] else None

    def _raw_zone(self, f: Frame) -> str | None:
        if not f.face or f.x is None or f.y is None:
            return None
        if f.x < 0:
            return "left"
        if f.x > self.w:
            return "right"
        if f.on_target:
            return None  # browser tabs / taskbar live in the edge bands; looking at them must not scroll
        if f.y < self.h * self.band:
            return "top"
        if f.y > self.h * (1 - self.band):
            return "bottom"
        return None

    def update(self, f: Frame) -> list[str]:
        ev: list[str] = []
        if f.face:
            self._last_face = f.t

        # --- emergency countdown runs in every mode except sleep ---
        if self.emergency_deadline is not None and f.t >= self.emergency_deadline:
            self.emergency_deadline = None
            ev.append("emergency_fire")

        # --- sleep / wake ---
        if self.mode == Mode.SLEEP:
            looking = f.face and not f.eyes_closed and f.x is not None and 0 <= f.x <= self.w and 0 <= f.y <= self.h
            if looking:
                self._wake_since = self._wake_since if self._wake_since is not None else f.t
                if f.t - self._wake_since >= self.T.wake_s:
                    self.mode, self._wake_since = Mode.AWAKE, None
                    ev.append("wake")
            else:
                self._wake_since = None
            return ev
        if f.t - self._last_face >= self.T.sleep_after_s:
            self.mode = Mode.SLEEP
            self._reset_transients()
            return ev + ["sleep"]

        # --- eye closure: long blink (confirm) vs 3 s closure (pause toggle) ---
        if f.face and f.eyes_closed:
            if self._closed_since is None:
                self._closed_since, self._closure_consumed = f.t, False
            elif not self._closure_consumed and f.t - self._closed_since >= self.T.pause_s:
                self._closure_consumed = True  # fire while still closed: the user gets audio feedback without opening
                self.mode = Mode.AWAKE if self.mode == Mode.PAUSED else Mode.PAUSED
                ev.append("resume" if self.mode == Mode.AWAKE else "pause")
            self._zone = None
            return ev
        if self._closed_since is not None:
            dur = f.t - self._closed_since
            self._closed_since = None
            if not self._closure_consumed and self.T.long_blink_min_s <= dur <= self.T.long_blink_max_s:
                if self.emergency_deadline is not None:
                    self.emergency_deadline = None
                    ev.append("emergency_cancel")
                elif self.mode == Mode.AWAKE:
                    ev.append("long_blink")

        # --- edge zones ---
        z = self._zone_of(f)
        if self.mode == Mode.PAUSED and z != "right":
            # Paused = no actions, EXCEPT the emergency gesture: someone resting with
            # tracking paused must still be able to call for help.
            z = None
        if z != self._zone:
            self._zone, self._zone_since, self._zone_fired = z, f.t, False
            self._next_scroll = f.t + self.T.scroll_s
        elif z == "left" and not self._zone_fired and f.t - self._zone_since >= self.T.back_s:
            self._zone_fired = True  # one Back per visit; must look back in before the next
            ev.append("back")
        elif z == "right" and not self._zone_fired and f.t - self._zone_since >= self.T.emergency_s:
            self._zone_fired = True
            if self.emergency_deadline is None:
                self.emergency_deadline = f.t + self.T.emergency_cancel_s
                ev.append("emergency_armed")
        elif z in ("top", "bottom") and f.t >= self._next_scroll:
            self._next_scroll = f.t + self.T.scroll_repeat_s
            ev.append("scroll_up" if z == "top" else "scroll_down")
        return ev

    def cancel_emergency(self) -> None:
        self.emergency_deadline = None

    def _reset_transients(self) -> None:
        self._closed_since, self._zone, self._wake_since = None, None, None
        self.emergency_deadline = None


class FaceClick:
    """Facial-gesture click (the idea of Google's Project Gameface, written fresh here):
    open the mouth or raise the eyebrows to select what the gaze is on, instead of
    waiting out the dwell. Why: dwell is slow and fires on anything you stare at; a
    deliberate gesture is faster and only fires when meant.

    Per-user threshold: the resting score is learned (slow running median-ish average
    while the gesture is not active) and a click needs the score to rise THRESH above
    it and stay there HOLD_S (~0.3 s), so talking, yawning starts and twitches don't
    click. One click per gesture: the score must fall back below rest + THRESH/2 first.
    """
    THRESH = 0.35
    HOLD_S = 0.3

    def __init__(self) -> None:
        self.rest = {"jaw": 0.05, "brow": 0.1}
        self.since: float | None = None
        self.armed = True

    def update(self, t: float, jaw: float, brow: float) -> bool:
        lift = max(jaw - self.rest["jaw"], brow - self.rest["brow"])
        if lift < self.THRESH / 2:
            # at rest: track the user's own neutral face (slowly, so a gesture can't drag it)
            self.rest["jaw"] += 0.02 * (jaw - self.rest["jaw"])
            self.rest["brow"] += 0.02 * (brow - self.rest["brow"])
            self.armed, self.since = True, None
            return False
        if lift < self.THRESH or not self.armed:
            self.since = None
            return False
        if self.since is None:
            self.since = t
        if t - self.since >= self.HOLD_S:
            self.armed, self.since = False, None
            return True
        return False
