"""Per-frame budget: at 30 fps the whole gaze -> target pipeline must stay well under
33 ms, or tracking lags and dwell timing drifts. Measured on a dense page."""
import time as _time

import numpy as np

from tests.test_app_smoke import Clock, _fit_identity, ctl, feats_for  # noqa: F401


def test_on_sample_is_fast_on_a_dense_page(ctl, monkeypatch):
    c = ctl
    from gazectl.snapping import Target
    _fit_identity(c)
    rng = np.random.default_rng(0)
    # 400 targets (the extension's cap), Wikipedia-like: small links everywhere.
    ts = [Target(f"c{i}", float(rng.uniform(0, 760)), float(rng.uniform(0, 780)), 60, 18,
                 label=f"link {i}", source="chrome") for i in range(400)]
    monkeypatch.setattr(c.bridge, "targets", lambda: ts)
    monkeypatch.setattr(c.bridge, "page", lambda: {"url": "https://en.wikipedia.org/wiki/X", "title": "X"})
    clock = Clock()
    import time
    monkeypatch.setattr(time, "monotonic", lambda: clock.t)
    feats = [feats_for(400 + rng.normal(0, 30), 400 + rng.normal(0, 30), c.W, c.H) for _ in range(300)]
    t0 = _time.perf_counter()
    for f in feats:
        clock.t += 1 / 30
        c.on_sample(f)
    per_frame_ms = (_time.perf_counter() - t0) / len(feats) * 1000
    print(f"on_sample: {per_frame_ms:.2f} ms/frame")
    assert per_frame_ms < 8, per_frame_ms
