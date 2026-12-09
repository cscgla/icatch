"""Synthetic-timeline tests for the parts that decide when something gets clicked.

Run: python -m pytest desktop/tests -q
"""
import numpy as np
import pytest

from gazectl.calibration import Calibration, hold_offset, nine_points, robust_samples
from gazectl.config import Timings
from gazectl.filters import OneEuro2D
from gazectl.gestures import Frame, Gestures, Mode
from gazectl.snapping import DwellSelector, Target, snap

W, H = 1920, 1080
FPS = 30


def run(g, frames):
    out = []
    for f in frames:
        out += [(round(f.t, 2), e) for e in g.update(f)]
    return out


def look(t0, secs, x, y, closed=False, face=True, on_target=False):
    n = int(secs * FPS)
    return [Frame(t0 + i / FPS, face, closed, None if closed else x, None if closed else y, on_target) for i in range(n)]


def awake():
    g = Gestures(Timings(), W, H)
    ev = run(g, look(0, 2.2, 900, 500))
    assert any(e == "wake" for _, e in ev)
    return g


def test_wake_needs_two_seconds_of_looking():
    g = Gestures(Timings(), W, H)
    assert run(g, look(0, 1.5, 900, 500)) == []
    assert g.mode == Mode.SLEEP
    g = awake()
    assert g.mode == Mode.AWAKE


def test_wake_does_not_happen_when_looking_away():
    g = Gestures(Timings(), W, H)
    assert run(g, look(0, 5, 2500, 500)) == []


def test_normal_blink_is_ignored_long_blink_confirms():
    g = awake()
    ev = run(g, look(3, 0.2, 0, 0, closed=True) + look(3.2, 0.5, 900, 500))
    assert ev == []
    ev = run(g, look(4, 0.8, 0, 0, closed=True) + look(4.8, 0.3, 900, 500))
    assert [e for _, e in ev] == ["long_blink"]


def test_three_second_closure_toggles_pause_without_a_long_blink():
    g = awake()
    ev = run(g, look(3, 3.3, 0, 0, closed=True) + look(6.3, 0.5, 900, 500))
    assert [e for _, e in ev] == ["pause"]
    assert g.mode == Mode.PAUSED
    # while paused, edges do nothing
    assert run(g, look(7, 2, -100, 500)) == []
    ev = run(g, look(9, 3.3, 0, 0, closed=True) + look(12.3, 0.2, 900, 500))
    assert [e for _, e in ev] == ["resume"]


def test_back_fires_once_per_visit():
    g = awake()
    ev = run(g, look(3, 3, -80, 500))
    assert [e for _, e in ev] == ["back"]


def test_scroll_repeats_but_not_on_a_target():
    g = awake()
    ev = run(g, look(3, 2, 900, 10))
    assert [e for _, e in ev].count("scroll_up") >= 3
    g = awake()
    assert run(g, look(3, 2, 900, 10, on_target=True)) == []


def test_emergency_arms_then_fires_unless_cancelled():
    g = awake()
    ev = run(g, look(3, 2.2, W + 100, 500) + look(5.2, 6, 900, 500))
    assert [e for _, e in ev] == ["emergency_armed", "emergency_fire"]
    g = awake()
    ev = run(g, look(3, 2.2, W + 100, 500) + look(5.2, 0.8, 0, 0, closed=True) + look(6, 6, 900, 500))
    assert [e for _, e in ev] == ["emergency_armed", "emergency_cancel"]


def test_emergency_works_while_paused():
    g = awake()
    run(g, look(3, 3.3, 0, 0, closed=True))
    assert g.mode == Mode.PAUSED
    ev = run(g, look(7, 2.2, W + 100, 500) + look(9.2, 6, 900, 500))
    assert "emergency_fire" in [e for _, e in ev]


def test_falls_asleep_without_face():
    g = awake()
    ev = run(g, look(3, 31, 0, 0, face=False))
    assert [e for _, e in ev] == ["sleep"]


def test_snap_and_hysteresis():
    a = Target("a", 100, 100, 50, 30)
    b = Target("b", 200, 100, 50, 30)
    assert snap(170, 115, [a, b], 160).id == "a"
    assert snap(180, 115, [a, b], 160, current=a).id == "a"   # sticky
    assert snap(240, 115, [a, b], 160, current=a).id == "b"   # clearly on b
    assert snap(900, 900, [a, b], 160) is None


def test_dwell_selects_after_one_second_and_survives_a_blink():
    d = DwellSelector(1.0, 0.8)
    t = Target("x", 0, 0, 10, 10)
    ev = None
    for i in range(40):
        tt = i / FPS
        tgt = None if 10 <= i <= 13 else t  # ~130 ms blink gap
        ev = d.update(tt, tgt, False) or ev
    assert ev and ev.kind == "select"


def test_risky_target_needs_confirm():
    d = DwellSelector(1.0, 0.8)
    t = Target("pay", 0, 0, 10, 10, risky=True)
    evs = [d.update(i / FPS, t, True) for i in range(35)]
    assert [e.kind for e in evs if e] == ["armed"]
    assert d.confirm(2.0).kind == "select"
    assert d.confirm(2.1) is None


def test_calibration_recovers_a_known_mapping():
    rng = np.random.default_rng(0)
    pts = nine_points(W, H)
    feats, tg, ears = [], [], []
    for (x, y) in pts:
        for _ in range(30):
            h = (x / W - 0.5) * 0.3 + 0.02 * (x / W) ** 2
            v = (y / H - 0.5) * 0.15
            feats.append(np.array([h, v, 0, 0, 0.5, 0.5]) + rng.normal(0, [0.003, 0.002, 0.01, 0.01, 0.002, 0.002]))
            tg.append((x, y))
            ears.append(0.3)
    cal = Calibration.fit(feats, tg, ears)
    assert cal.rmse_px < 60
    px, py = cal.predict(np.array([0.0, 0.0, 0, 0, 0.5, 0.5]))
    assert abs(px - W / 2) < 80 and abs(py - H / 2) < 80


def _cal_from_pose(rng):
    """User who aims with eyes AND head on both axes (h/yaw for x, v/pitch for y)."""
    feats, tg = [], []
    for (x, y) in nine_points(W, H):
        for _ in range(30):
            ax, ay = x / W - 0.5, y / H - 0.5
            feats.append(np.array([0.2 * ax, 0.1 * ay, 0.3 * ax, 0.3 * ay, 0.5, 0.5])
                         + rng.normal(0, [0.003, 0.002, 0.01, 0.01, 0.002, 0.002]))
            tg.append((x, y))
    return Calibration.fit(feats, tg, [0.3] * len(feats))


def test_calibration_axes_are_independent():
    # Round 2: x uses only h/yaw and y only v/pitch, so a head nod (pitch) cannot
    # slide the cursor sideways and a head turn cannot move it up or down.
    cal = _cal_from_pose(np.random.default_rng(3))
    base = np.array([0.0, 0.0, 0.0, 0.0, 0.5, 0.5])
    nod = base + [0, 0, 0, 0.15, 0, 0]
    turn = base + [0, 0, 0.15, 0, 0, 0]
    assert cal.predict(nod)[0] == pytest.approx(cal.predict(base)[0])
    assert cal.predict(turn)[1] == pytest.approx(cal.predict(base)[1])
    assert cal.predict(nod)[1] > cal.predict(base)[1] + 50


def test_hold_offset_recentres_and_is_clamped():
    cal = _cal_from_pose(np.random.default_rng(4))
    # A hold whose features map 120 px above the centre -> bias of +120 px in y.
    centre = np.array([0.0, 0.0, 0.0, 0.0, 0.5, 0.5])
    px, py = cal.predict(centre)
    dx, dy = hold_offset(cal, [centre] * 30, (px, py + 120))
    assert dx == pytest.approx(0, abs=1) and dy == pytest.approx(120, abs=1)
    # A glance far away during the hold must not shift everything by more than the clamp.
    dx, dy = hold_offset(cal, [centre] * 30, (px + 900, py))
    assert dx == pytest.approx(200)
    # Too few frames (face lost during the hold): no correction rather than a guess.
    assert hold_offset(cal, [centre] * 5, (px + 100, py)) == (0.0, 0.0)


def test_old_calibration_file_is_rejected(tmp_path, monkeypatch):
    import json
    from gazectl import calibration as C
    monkeypatch.setattr(C, "data_dir", lambda: tmp_path)
    (tmp_path / "calibration.json").write_text(json.dumps(
        {"wx": [0] * 5, "wy": [0] * 5, "mean": [0] * 6, "std": [1] * 6, "ear_open": 0.3, "rmse_px": 10}))
    assert C.Calibration.load() is None


def test_clipped_only_when_an_eye_leaves_the_picture():
    # Round 2 live test: an off-centre but fully visible face must not hold calibration.
    from types import SimpleNamespace as P
    from gazectl.tracker import is_clipped
    lms = [P(x=0.5, y=0.5) for _ in range(478)]
    assert not is_clipped(lms)
    lms = [P(x=0.9, y=0.5) for _ in range(478)]
    lms[10] = P(x=1.05, y=0.5)          # forehead/cheek outside the picture: eyes still fine
    assert not is_clipped(lms)
    lms[263] = P(x=0.995, y=0.5)        # outer eye corner at the edge
    assert is_clipped(lms)


def test_robust_samples_drops_glances():
    s = [np.array([0.0, 0.0, 0, 0, 0, 0])] * 20 + [np.array([1.0, 1.0, 0, 0, 0, 0])] * 3
    kept = robust_samples(s)
    assert all(k[0] == 0 for k in kept)


def test_one_euro_smooths_jitter_but_follows_jumps():
    f = OneEuro2D()
    rng = np.random.default_rng(1)
    xs = []
    for i in range(60):
        xs.append(f(500 + rng.normal(0, 30), 500, i / FPS)[0])
    assert np.std(xs[20:]) < 12          # raw jitter was 30 px
    for i in range(60, 75):
        x = f(1500, 500, i / FPS)[0]
    assert x > 1300                       # caught up within 0.5 s of a saccade


def test_metrics_counts_each_look_once_and_compares(tmp_path, monkeypatch):
    monkeypatch.setenv("APPDATA", str(tmp_path))
    from gazectl import metrics as M
    monkeypatch.setattr(M, "data_dir", lambda: tmp_path)
    m = M.Metrics()
    for ai, looks in ((False, 9), (True, 3)):
        m.start_task("Reply on WhatsApp")
        if ai:
            m.log("ai_tiles_opened")
        for _ in range(looks - 1):
            m.log("select", "x")
        m.log("gesture", "scroll_down")   # a deliberate gesture is a look
        m.log("gesture", "wake")          # waking is not
        m.log("select", "Task done")      # ending the task is not part of it
        m.end_task()
    res = M.summarise(tmp_path / "metrics.csv")
    assert [r["looks"] for r in res] == [9, 3]
    c = M.compare(res)[0]
    assert c["manual_looks"] == 9 and c["ai_looks"] == 3 and c["looks_saved_pct"] == 67


def test_phrase_prediction_learns_whole_messages(tmp_path, monkeypatch):
    from gazectl import predict as P
    monkeypatch.setattr(P, "data_dir", lambda: tmp_path)
    p = P.Predictor()
    p.learn("Can you turn me over please")
    p.learn("Can you turn me over please")
    p.learn("Call my daughter")
    assert P.Predictor().suggest_phrases("can")[0] == "Can you turn me over please"   # persisted
    assert P.Predictor().suggest_phrases("c") == []                                     # too short to guess


def test_keystroke_saving_and_prediction_ab(tmp_path, monkeypatch):
    from gazectl import metrics as M
    monkeypatch.setattr(M, "data_dir", lambda: tmp_path)
    m = M.Metrics()
    for pred, looks in ((False, 12), (True, 7)):
        m.prediction = pred
        m.start_task("Open an email")
        for _ in range(looks):
            m.log("select", "x")
        if not pred:
            m.log("gesture", "back")       # undid a wrong click
        m.log("kb_letter"); m.log("kb_letter"); m.log("kb_saved", "8")
        m.end_task()
    res = M.summarise(tmp_path / "metrics.csv")
    c = M.compare(res, "prediction")[0]
    assert c["manual_looks"] == 13 and c["ai_looks"] == 7 and c["manual_wrong"] == 1 and c["ai_wrong"] == 0
    assert M.keystroke_saving(res) == 80


def test_dwell_does_not_chain_fire_under_a_still_gaze():
    """After a selection, a gaze that has not moved needs twice the dwell (Midas-touch guard)."""
    from gazectl.snapping import DwellSelector, Target
    d = DwellSelector(1.0, 0.5)
    a, b = Target("a", 0, 0, 100, 100), Target("b", 0, 0, 100, 100)  # b appears where a was
    t, ev = 0.0, None
    while ev is None:
        t += 0.05; ev = d.update(t, a, False, (50, 50))
    assert ev.kind == "select" and abs(t - 1.0) < 0.06
    t0, ev = t + 0.5, None   # after cooldown, same spot, new target under the eyes
    t = t0
    while ev is None and t < t0 + 3:
        t += 0.05; ev = d.update(t, b, False, (52, 49))
    assert ev is not None and t - t0 > 1.9, "still gaze must need ~2x dwell"
    # Moving away and back makes the next selection normal speed again.
    d.update(t + 0.6, None, False, (300, 300))
    t0 = t = t + 0.7; ev = None
    while ev is None:
        t += 0.05; ev = d.update(t, a, False, (50, 50))
    assert t - t0 < 1.1


def test_dwell_hold_off_blocks_selection():
    from gazectl.snapping import DwellSelector, Target
    d = DwellSelector(0.5, 0.2)
    d.hold_off(2.0)
    a = Target("a", 0, 0, 10, 10)
    assert all(d.update(i * 0.05, a, False, (5, 5)) is None for i in range(1, 40))
    assert any(d.update(2.0 + i * 0.05, a, False, (5, 5)) for i in range(1, 15))
