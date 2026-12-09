"""Calm cursor (fixation filter), head pointer, zoom geometry and target filtering.
Each rule here came out of the round 2 live test (Dec 2026), see the module docstrings."""
import math

import numpy as np
import pytest

from gazectl.fixation import FixationFilter
from gazectl.headpointer import HeadPointer
from gazectl.snapping import DwellSelector, Target
from gazectl.uia_targets import keep_target
from gazectl.zoom import zoom_layout

FPS = 30


def feed(f, pts, t0=0.0):
    out = []
    for i, (x, y) in enumerate(pts):
        out.append((f.update(x, y, t0 + i / FPS), f.fixating))
    return out


# ---------------------------------------------------------------- fixation filter
def test_cursor_holds_still_through_noise_during_a_fixation():
    rng = np.random.default_rng(0)
    f = FixationFilter(radius=60)
    res = feed(f, [(500 + rng.normal(0, 15), 400 + rng.normal(0, 15)) for _ in range(60)])
    shown = np.array([p for p, _ in res[15:]])
    assert res[-1][1], "a steady look is a fixation"
    assert np.max(np.abs(np.diff(shown, axis=0))) < 5, "the cursor barely moves while the eyes rest"
    assert math.hypot(*(shown[-1] - (500, 400))) < 15


def test_a_saccade_does_not_drag_the_cursor_until_the_eyes_settle():
    f = FixationFilter(radius=60, min_dur=0.15, glide_s=0.15)
    feed(f, [(300, 300)] * 20)
    res = feed(f, [(900, 600)] * 3, t0=1.0)        # first ~100 ms at the new place
    assert all(p == (300, 300) for p, _ in res), "still where it was while the eyes travel"
    assert not res[-1][1], "and the dwell ring must not run"
    res = feed(f, [(900, 600)] * 20, t0=1.1)
    assert res[-1][0] == pytest.approx((900, 600)) and res[-1][1]
    # it glided, never teleported
    xs = [p[0] for p, _ in res]
    assert any(300 < x < 900 for x in xs)


def test_single_noise_spikes_do_not_end_a_fixation():
    f = FixationFilter(radius=60, max_outliers=2)
    feed(f, [(500, 500)] * 20)
    res = feed(f, [(500, 500), (800, 500), (500, 500), (520, 480), (790, 520), (500, 500)], t0=1.0)
    assert all(fx for _, fx in res) and res[-1][0] == pytest.approx((500, 500), abs=10)


def test_dwell_ring_pauses_while_the_eyes_travel():
    d = DwellSelector(1.0, 0.5)
    tgt = Target("a", 0, 0, 100, 100)
    for i in range(15):
        d.update(i / FPS, tgt, False)
    p = d.progress
    for i in range(15, 45):                         # one second of "travelling"
        assert d.update(i / FPS, tgt, False, paused=True) is None
    assert d.progress == pytest.approx(p), "neither advances nor resets"
    ev = None
    for i in range(45, 80):
        ev = ev or d.update(i / FPS, tgt, False)
    assert ev is not None and ev.kind == "select"


# ---------------------------------------------------------------- head pointer
def test_head_pointer_dead_zone_holds_the_cursor_still():
    hp = HeadPointer(1536, 864, dead_zone=0.015)
    hp.recentre(0.5, 0.5)
    start = hp.pos
    for i in range(60):
        hp.update(0.5 + 0.01 * math.sin(i), 0.5 + 0.01 * math.cos(i), i / FPS)   # sway inside the dead zone
    assert hp.pos == start


def test_head_pointer_moves_slowly_near_neutral_and_faster_further_out():
    hp = HeadPointer(1536, 864, dead_zone=0.015, max_px_s=500)
    small, big = hp.velocity(-0.025, 0)[0], hp.velocity(-0.06, 0)[0]
    assert 0 < small < 0.2 * big and big == pytest.approx(500)
    # image not mirrored: nose to the image's LEFT = head turned to the user's right = cursor right
    assert hp.velocity(-0.03, 0)[0] > 0 and hp.velocity(0, 0.03)[1] > 0


def test_head_pointer_recentre_and_screen_clamp():
    hp = HeadPointer(1000, 800, speed=2.0)
    hp.recentre(0.5, 0.5)
    for i in range(300):
        hp.update(0.4, 0.5, i / FPS)               # held far to one side for 10 s
    assert hp.pos[0] == 1000                       # stops at the screen edge
    hp.recentre(0.4, 0.5)                          # that pose is now neutral
    x = hp.pos[0]
    hp.update(0.4, 0.5, 11.0); hp.update(0.4, 0.5, 11.1)
    assert hp.pos[0] == x


# ---------------------------------------------------------------- zoom geometry
def test_zoom_maps_targets_into_the_magnified_picture():
    W, H = 1536, 864
    links = [Target(f"l{i}", 600, 400 + i * 22, 120, 18) for i in range(4)]
    far = Target("far", 50, 50, 40, 40)
    lay = zoom_layout(660, 444, W, H, links + [far])
    rx, ry, rw, rh = lay.src
    assert rw == pytest.approx(W / 4) and lay.scale > 3.0
    assert [t.id for t, _ in lay.tiles] and "far" not in [t.id for t, _ in lay.tiles]
    dx, dy, dw, dh = lay.dst
    for t, (mx, my, mw, mh) in lay.tiles:
        # centre maps by the same affine transform as the picture
        cx = dx + (t.center[0] - rx) * lay.scale
        cy = dy + (t.center[1] - ry) * lay.scale
        assert mx <= cx <= mx + mw and my <= cy <= my + mh
        assert mh >= 70
    # tiles keep their on-screen order
    ys = [r[1] for _, r in sorted(lay.tiles, key=lambda tr: tr[0].y)]
    assert ys == sorted(ys)


def test_zoom_region_stays_on_screen_at_a_corner():
    lay = zoom_layout(5, 5, 1536, 864, [Target("a", 0, 0, 30, 30)])
    rx, ry, rw, rh = lay.src
    assert rx == 0 and ry == 0 and rx + rw <= 1536 and ry + rh <= 864


# ---------------------------------------------------------------- window frame filter
@pytest.mark.parametrize("name,ctype,parent,keep", [
    ("Maximize", "ButtonControl", "TitleBarControl", False),
    ("Minimize", "ButtonControl", "", False),
    ("Size", "MenuItemControl", "", False),
    ("Minimize", "ButtonControl", "PaneControl", False),  # retest: Chrome's own Minimize
    ("", "ButtonControl", "PaneControl", False),           # nameless
    ("Close", "ButtonControl", "PaneControl", True),       # an app dialog's own Close
    ("Send", "ButtonControl", "PaneControl", True),
    ("Inbox", "HyperlinkControl", "", True),
])
def test_window_frame_and_nameless_controls_are_not_targets(name, ctype, parent, keep):
    assert keep_target(name, ctype, parent) is keep


def test_face_click_needs_a_held_deliberate_gesture():
    from gazectl.gestures import FaceClick
    fc = FaceClick()
    t = 0.0
    for _ in range(60):                       # resting face, slightly open mouth
        t += 1 / 30; assert not fc.update(t, 0.1, 0.15)
    fired = [fc.update(t + k / 30, 0.7, 0.15) for k in range(1, 6)]   # 0.17 s twitch
    assert not any(fired)
    for _ in range(10):
        t += 1 / 30; fc.update(t, 0.1, 0.15)
    fired = [fc.update(t + k / 30, 0.7, 0.15) for k in range(1, 20)]  # held 0.6 s
    assert sum(fired) == 1                     # one click per gesture


def test_median_prefilter_drops_single_frame_outlier_and_resets_after_gap():
    from gazectl.filters import Median2D
    m = Median2D(5)
    out = [m(500.0 + (900 if i == 6 else 0), 300.0, i / 30) for i in range(10)]
    assert all(abs(x - 500) < 1e-9 for x, _ in out)       # the 1-frame spike never reaches the cursor
    assert m(100.0, 100.0, 2.0) == (100.0, 100.0)          # after a 0.3 s+ gap, old samples are gone
