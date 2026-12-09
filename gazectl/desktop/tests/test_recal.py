"""Silent recalibration (gazectl/recal.py)."""
import numpy as np
import pytest

from gazectl.recal import COMMIT_S, GAIN_MAX, OFFSET_LIM, OnlineCorrection

W, H = 1920, 1080


def picks(oc, true_to_raw, n=30, t0=0.0, seed=0):
    """Simulate n confirmed selections spread over the screen."""
    rng = np.random.default_rng(seed)
    t = t0
    for _ in range(n):
        tx, ty = rng.uniform(150, W - 150), rng.uniform(100, H - 100)
        raw = [true_to_raw(tx, ty) + rng.normal(0, 15, 2) for _ in range(20)]
        oc.add(raw, (tx, ty), (80, 40), t)
        t += COMMIT_S + 0.1
        oc.tick(t)
    return t


def test_learns_vertical_undershoot_and_offset():
    # Round-3 bench pattern: vertical movement at half scale, plus a constant offset.
    oc = OnlineCorrection(W, H)
    picks(oc, lambda x, y: np.array([x + 40, H / 2 + 0.5 * (y - H / 2) - 60]))
    assert oc.b[0] == pytest.approx(1.0, abs=0.1)
    # The gain prior is deliberately firm (on real bench data a looser one over-fitted
    # one session), so 30 picks move the gain a good part of the way, not all of it.
    assert 1.25 < oc.b[1] < 2.2
    for tx, ty in [(300, 150), (1600, 950), (960, 540)]:
        rx, ry = tx + 40, H / 2 + 0.5 * (ty - H / 2) - 60
        px, py = oc.apply(rx, ry)
        assert abs(px - tx) < 40
        assert abs(py - ty) < 0.6 * abs(ry - ty) + 30   # much closer than uncorrected


def test_cancel_drops_the_undone_pick():
    oc = OnlineCorrection(W, H)
    oc.add([(500, 500)] * 10, (800, 500), (80, 40), 0.0)
    oc.cancel()                       # user pressed Back right after
    assert not oc.tick(10.0) and oc.pairs == []


def test_not_committed_before_delay_and_big_targets_skipped():
    oc = OnlineCorrection(W, H)
    assert oc.add([(500, 500)] * 10, (520, 500), (80, 40), 0.0)
    assert not oc.tick(COMMIT_S - 0.5)
    assert oc.tick(COMMIT_S + 0.1)
    assert not oc.add([(500, 500)] * 10, (520, 500), (900, 300), 5.0)   # huge tile


def test_wrong_picks_cannot_fling_the_map():
    oc = OnlineCorrection(W, H)
    picks(oc, lambda x, y: np.array([W / 2 + 0.05 * (x - W / 2) + 900, y]))
    assert oc.b[0] <= GAIN_MAX and abs(oc.a[0]) <= OFFSET_LIM


def test_persisted_only_for_the_same_calibration(tmp_path, monkeypatch):
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path))
    monkeypatch.setenv("APPDATA", str(tmp_path))
    oc = OnlineCorrection(W, H)
    oc.reset((10.0, -50.0), "abc")
    picks(oc, lambda x, y: np.array([x, H / 2 + 0.6 * (y - H / 2)]), n=10)
    oc.save()
    back = OnlineCorrection.load(W, H, "abc")
    assert back is not None and back.b[1] == pytest.approx(oc.b[1])
    assert OnlineCorrection.load(W, H, "other") is None    # new calibration: start fresh
    assert OnlineCorrection.load(2560, 1440, "abc") is None


def test_backspace_after_commit_takes_back_only_the_wrong_pick():
    oc = OnlineCorrection(W, H)
    oc.add([(500, 500)] * 10, (500, 500), (80, 40), 0.0)       # right key
    oc.tick(COMMIT_S + 0.1)
    oc.add([(900, 500)] * 10, (600, 500), (80, 40), 4.0)       # wrong key...
    oc.tick(4.0 + COMMIT_S + 0.1)                              # ...committed
    assert len(oc.pairs) == 2
    oc.cancel(9.0)                                             # backspace 5 s later
    assert oc.pairs == [(500.0, 500.0, 500.0, 500.0)]
    oc.add([(500, 500)] * 10, (500, 500), (80, 40), 20.0)
    oc.add([(900, 500)] * 10, (600, 500), (80, 40), 21.0)      # wrong, still pending
    oc.cancel(22.0)
    assert len(oc.pending) == 1 and oc.pending[0][2] == 500.0   # only the newest dropped


def test_personal_head_learns_appearance_residual_after_min_picks(tmp_path, monkeypatch):
    import numpy as np
    from gazectl import personal
    from gazectl.recal import OnlineCorrection
    monkeypatch.setattr(personal, "data_dir", lambda: tmp_path)
    rng = np.random.default_rng(0)
    w = rng.normal(0, 40, (16, 2))                       # this user's appearance-dependent error
    def sample():
        h = rng.normal(0, 1, 16); tgt = rng.uniform(100, 900, 2)
        raw = tgt - h @ w                                # model output misses by h @ w
        return h, raw, tgt
    oc = OnlineCorrection(1000, 1000)
    ph = personal.PersonalHead()
    ph.set_calibration([(h, *raw, *tgt) for h, raw, tgt in (sample() for _ in range(96))], "fp")
    for k in range(personal.MIN_PICKS - 1):
        h, raw, tgt = sample(); ph.add(h, tuple(raw), tuple(tgt), float(k))
    ph.tick(100.0); ph.refit(oc)
    assert ph.apply(np.ones(16)) == (0.0, 0.0)           # not enough picks yet: no change
    h, raw, tgt = sample(); ph.add(h, tuple(raw), tuple(tgt), 101.0)
    ph.add(h, tuple(raw), tuple(tgt), 102.0); ph.cancel()  # an undone pick is never learned
    ph.tick(200.0); ph.refit(oc)
    assert len(ph.picks) == personal.MIN_PICKS
    errs = []
    for _ in range(50):
        h, raw, tgt = sample(); dx, dy = ph.apply(h)
        errs.append((np.hypot(*(raw - tgt)), np.hypot(raw[0] + dx - tgt[0], raw[1] + dy - tgt[1])))
    before, after = np.mean(errs, axis=0)
    assert after < 0.85 * before   # ridge 300 shrinks hard on purpose (see personal.py)
    ph.save()
    again = personal.PersonalHead.load("fp"); again.refit(oc)
    assert np.allclose(again.apply(h), ph.apply(h))
    assert personal.PersonalHead.load("other").cal == []   # another calibration starts empty
