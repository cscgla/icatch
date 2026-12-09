"""Every test gets its own data folder. Without this, any test that touches
settings/calibration/metrics would read or overwrite the real user's files in
desktop/data (a tester's calibration silently replaced by synthetic data)."""
import pytest


@pytest.fixture(autouse=True)
def _isolated_data(tmp_path, monkeypatch):
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path / "gazectl-home"))
