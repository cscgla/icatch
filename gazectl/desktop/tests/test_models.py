"""Head-ray features, calibration model variants, and the BlazeGaze pre-processing."""
import json

import numpy as np
import pytest

from gazectl.calibration import MODELS, Calibration
from gazectl.tracker import head_ray


def rot_y(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def mat(R, t):
    m = np.eye(4); m[:3, :3] = R; m[:3, 3] = t
    return m


def test_head_ray_straight_ahead_hits_below_the_face():
    hx, hy, dist = head_ray(mat(np.eye(3), [3.0, -8.0, -50.0]))
    assert (hx, hy, dist) == pytest.approx((3.0, -8.0, 50.0))


def test_head_ray_is_invariant_to_sliding_while_looking_at_one_spot():
    # Looking at the camera plane point (0, 0) from two seats 10 cm apart: yaw differs,
    # the hit point must not. This is the whole point of the head-ray feature.
    a = head_ray(mat(rot_y(np.arctan2(-5, 50)), [5.0, 0.0, -50.0]))
    b = head_ray(mat(rot_y(np.arctan2(5, 50)), [-5.0, 0.0, -50.0]))
    assert a[0] == pytest.approx(0, abs=1e-6) and b[0] == pytest.approx(0, abs=1e-6)


def test_head_ray_turned_away_gives_zeros():
    assert head_ray(mat(rot_y(np.radians(85)), [0, 0, -50.0])) == (0.0, 0.0, 0.0)


def synth(n_dot=30, seed=0, extra=0):
    rng = np.random.default_rng(seed)
    F, T = [], []
    for x in (100, 960, 1820):
        for y in (90, 540, 990):
            for _ in range(n_dot):
                h, v = (x - 960) / 6000, (y - 540) / 9000
                f = [h, v, 0.1 * h, 0.1 * v, 0.5, 0.5, 30 * h, 30 * v, 50.0] + [x / 1920, y / 1080, 0.3 + v][:extra]
                F.append(np.array(f) + rng.normal(0, 1e-4, len(f))); T.append((x, y))
    return F, T


@pytest.mark.parametrize("model", MODELS)
def test_every_model_fits_and_round_trips(model, tmp_path, monkeypatch):
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path)); monkeypatch.setenv("APPDATA", str(tmp_path))
    F, T = synth(extra=3 if "lu" in model else 2 if "cnn" in model else 0)
    cal = Calibration.fit(F, T, [0.3] * len(F), model=model)
    assert cal.cv_px < 40
    cal.save()
    back = Calibration.load()
    assert back is not None and back.model == model
    assert back.predict(F[0]) == pytest.approx(cal.predict(F[0]))


def test_round3_calibration_file_still_loads(tmp_path, monkeypatch):
    """Files written before the model field (6 raw-feature normalisation) keep working,
    so the update does not force a recalibration."""
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path)); monkeypatch.setenv("APPDATA", str(tmp_path))
    old = {"wx": [700, 300, 50], "wy": [400, 200, 30], "mean": [0.01, 0.02, 0.03, 0.04, 0.45, 0.6],
           "std": [0.1, 0.2, 0.3, 0.4, 0.05, 0.05], "ear_open": 0.3, "rmse_px": 100, "cv_px": 140, "lam": 0.1}
    (tmp_path / "calibration.json").write_text(json.dumps(old))
    cal = Calibration.load()
    assert cal is not None and cal.model == "axis" and cal.ref_t == (0.45, 0.6)
    f = np.array([0.11, 0.22, 0.33, 0.44, 0, 0, 0, 0, 0])
    # the old formula: w . [1, (h - mean_h)/std_h, (yaw - mean_yaw)/std_yaw]
    assert cal.predict(f)[0] == pytest.approx(700 + 300 * 1.0 + 50 * 1.0)
    assert cal.predict(f)[1] == pytest.approx(400 + 200 * 1.0 + 30 * 1.0)


def test_eye_patch_shape_and_head_vector_is_unit():
    from gazectl.appearance import eye_patch, head_vector
    rng = np.random.default_rng(0)
    img = rng.integers(0, 255, (480, 640, 3), dtype=np.uint8)
    lm = np.zeros((478, 2))
    lm[:, 0], lm[:, 1] = 320, 240
    # a plausible face: forehead/cheek corners, nose, brow and nose-bridge points
    lm[103], lm[332], lm[150], lm[379] = (250, 170), (390, 170), (260, 330), (380, 330)
    lm[4], lm[151], lm[195] = (320, 260), (320, 180), (320, 250)
    p = eye_patch(img, lm)
    assert p is not None and p.shape == (128, 512, 3)
    assert np.linalg.norm(head_vector(np.eye(4))) == pytest.approx(1.0)
