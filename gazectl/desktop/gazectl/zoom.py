"""Zoom view geometry: magnify the area around a fixation so small targets become big.

Why (round 2 live test, Dec 2026): when gaze landed between several small buttons the
"Which one?" picker listed them as text tiles ("unlabelled", "Maximize"...), which the
user could not relate to the screen and kept choosing wrong. A magnified picture of the
same area keeps every button where the user expects it, just ~3x bigger than the gaze
error, so it can be picked by looking at it. (Tobii's gaze software works this way.)

Pure geometry, no Qt, so it can be unit-tested.
"""
from __future__ import annotations

from dataclasses import dataclass

from .snapping import Target


@dataclass
class ZoomLayout:
    src: tuple[float, float, float, float]   # screen region captured (x, y, w, h)
    dst: tuple[float, float, float, float]   # where the magnified picture is drawn
    scale: float
    tiles: list[tuple[Target, tuple[float, float, float, float]]]   # (real target, rect in the zoom view)


def zoom_layout(cx: float, cy: float, W: float, H: float, targets: list[Target],
                frac: float = 1 / 4, fill: float = 0.86, top: float = 90, min_tile: float = 70,
                max_tiles: int = 24) -> ZoomLayout:
    """frac 1/4 (~3x magnification; was 1/3, ~2.3x): tools/zoom_sim.py, link-sized
    targets, right link clicked 68% -> 87% (CNN) and 28% -> 40% (iris), wrong clicks
    28% -> 12%. Bigger minimum tiles (100 px) and an earlier trigger did not help.

    Region of frac*W x frac*H centred on (cx, cy), kept on screen, magnified to fill
    `fill` of the space under a `top`-px header. Targets overlapping the region become
    tiles at their magnified positions, grown to at least `min_tile` px so even a tiny
    icon is bigger than the gaze error after zooming."""
    rw, rh = W * frac, H * frac
    rx = min(max(cx - rw / 2, 0.0), W - rw)
    ry = min(max(cy - rh / 2, 0.0), H - rh)
    s = min(W * fill / rw, (H - top) * fill / rh)
    dw, dh = rw * s, rh * s
    dx, dy = (W - dw) / 2, top + (H - top - dh) / 2
    tiles = []
    for t in targets:
        # clip each target to the region, then map
        x0, y0 = max(t.x, rx), max(t.y, ry)
        x1, y1 = min(t.x + t.w, rx + rw), min(t.y + t.h, ry + rh)
        if x1 <= x0 or y1 <= y0:
            continue
        mx, my = dx + (x0 - rx) * s, dy + (y0 - ry) * s
        mw, mh = (x1 - x0) * s, (y1 - y0) * s
        if mw < min_tile:
            mx, mw = mx - (min_tile - mw) / 2, min_tile
        if mh < min_tile:
            my, mh = my - (min_tile - mh) / 2, min_tile
        tiles.append((t, (mx, my, mw, mh)))
    # Most relevant first if there are too many: the ones nearest the fixation.
    tiles.sort(key=lambda tr: (tr[0].center[0] - cx) ** 2 + (tr[0].center[1] - cy) ** 2)
    return ZoomLayout((rx, ry, rw, rh), (dx, dy, dw, dh), s, tiles[:max_tiles])
