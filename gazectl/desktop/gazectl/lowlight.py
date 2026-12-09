"""Low-light tip (docs/IMPROVEMENTS.md #14).

MPIIFaceGaze, eye model: frames whose face is dim (mean brightness < 60 of 255) are
off by 4.0 deg on average against 3.4 deg overall (desktop/ACCURACY.md), and the
iris model loses more. The cheapest fix is a lamp, so when the face has stayed that
dim for DIM_S the app says so - once, then not again for REPEAT_S."""
from __future__ import annotations


class LowLight:
    DIM = 60.0
    DIM_S = 10.0
    REPEAT_S = 300.0

    def __init__(self) -> None:
        self._since: float | None = None
        self._told = -1e9

    def update(self, t: float, lum: float | None) -> bool:
        """True when the tip should be shown now."""
        if lum is None or lum < 0 or lum >= self.DIM:
            self._since = None
            return False
        if self._since is None:
            self._since = t
        if t - self._since >= self.DIM_S and t - self._told >= self.REPEAT_S:
            self._told = t
            return True
        return False


def face_brightness(gray_or_rgb, lms_px) -> float:
    """Mean brightness (0-255) inside the landmarks' bounding box, every 4th pixel."""
    import numpy as np
    h, w = gray_or_rgb.shape[:2]
    x0, y0 = np.clip(lms_px.min(0).astype(int), 0, [w - 1, h - 1])
    x1, y1 = np.clip(lms_px.max(0).astype(int), 1, [w, h])
    roi = gray_or_rgb[y0:y1:4, x0:x1:4]
    return float(roi.mean()) if roi.size else -1.0
