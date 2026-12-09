"""Full-screen transparent, click-through overlay: cursor, dwell ring, panels.

The overlay never takes mouse or keyboard focus (WindowTransparentForInput +
WindowDoesNotAcceptFocus). That is essential: if it stole focus, typing into
WhatsApp or a browser field would type into nothing. Our own menus and tiles are
*drawn* here but selected by gaze dwell, never by real clicks, so click-through costs
us nothing.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

from PyQt6.QtCore import QRectF, Qt
from PyQt6.QtGui import QColor, QFont, QFontMetrics, QPainter, QPen
from PyQt6.QtWidgets import QWidget

from .snapping import Target


@dataclass
class Item:
    label: str
    action: Callable[[], None]
    risky: bool = False
    color: str = "#2b3a55"
    small: bool = False          # keyboard keys use a smaller font
    dwell_s: float | None = None # per-item dwell (payment slider segments are quick looks)
    repeat: bool = False         # fires again every short look while the gaze stays (scroll)


@dataclass
class Panel:
    title: str
    rows: list[list[Item]]               # each row can have a different number of items
    header: str = ""                     # e.g. the text typed so far
    top: int = 90                        # header height; warnings need more room
    reflow: bool = True                  # False: keep rows as given (keyboard, payment slider)
    targets: list[Target] = field(default_factory=list)
    items_by_id: dict[str, Item] = field(default_factory=dict)
    zoom: tuple | None = None            # (QPixmap, (x, y, w, h) where it is drawn): zoom view, targets pre-placed
    side: int = 0                        # > 0: a strip this wide at the right edge, the page stays visible

    def layout(self, w: int, h: int, top: int | None = None) -> None:
        """Rows share the height equally; items in a row share the width equally.

        Big uniform tiles are the point: a 6x4 grid on a laptop gives ~300x220 px
        targets, comfortably larger than webcam gaze error.
        """
        if self.zoom is not None:
            return   # the zoom view places its own tiles over the magnified picture
        top = self.top if top is None else top
        self.targets.clear()
        self.items_by_id.clear()
        gap = 10
        avail_h = h - top - gap
        rh = avail_h / len(self.rows)
        x0 = w - self.side if self.side else 0
        for r, row in enumerate(self.rows):
            cw = ((self.side or w) - gap) / len(row)
            for c, it in enumerate(row):
                tid = f"panel:{r}:{c}"
                pl = {"dwell_s": it.dwell_s} if it.dwell_s else {}
                if it.repeat:
                    pl["repeat"] = True
                self.targets.append(Target(tid, x0 + c * cw + gap, top + r * rh + gap, cw - gap, rh - gap,
                                           label=it.label, source="overlay", risky=it.risky, payload=pl))
                self.items_by_id[tid] = it


class Overlay(QWidget):
    text_scale = 1.0   # large-text option (Settings.large_text): every label 1.3x
    def __init__(self, geometry) -> None:
        super().__init__(None, Qt.WindowType.FramelessWindowHint | Qt.WindowType.WindowStaysOnTopHint
                         | Qt.WindowType.Tool | Qt.WindowType.WindowTransparentForInput
                         | Qt.WindowType.WindowDoesNotAcceptFocus)
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)
        self.setAttribute(Qt.WidgetAttribute.WA_ShowWithoutActivating)
        self.setGeometry(geometry)
        # --- state the controller writes, paintEvent reads ---
        self.gaze: tuple[float, float] | None = None
        self.snapped: Target | None = None
        self.progress = 0.0
        self.armed: Target | None = None
        self.panel: Panel | None = None
        self.mode = "sleep"
        self.zone: tuple[str | None, float] = (None, 0.0)
        self.toast = ""
        self.captions = ""
        self.emergency_left: float | None = None
        self.calib_point: tuple[int, int] | None = None
        self.calib_phase = 0.0
        self.menu_dot = Target("menu", geometry.width() - 120, 0, 120, 120, label="Menu")
        self.show_targets = False
        self.confidence: float | None = None   # target-prediction probability of the highlighted element
        self.lock = ""                          # safety lock message (multi-face / liveness)
        self.slider_step = 0
        self.debug_targets: list[Target] = []
        self.high_contrast = False

    def paintEvent(self, _ev) -> None:
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        W, H = self.width(), self.height()

        if self.calib_point is not None:
            # Dim the whole screen: a busy desktop behind the dot pulls the eye away.
            p.fillRect(0, 0, W, H, QColor(10, 10, 20, 235))
            x, y = self.calib_point
            r = 28 - 18 * self.calib_phase   # shrinking dot draws the eye to its centre
            p.setBrush(QColor("#ffcc00"))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(x - r, y - r, 2 * r, 2 * r))
            p.setBrush(QColor("black"))
            p.drawEllipse(QRectF(x - 3, y - 3, 6, 6))
            self._text(p, QRectF(0, H * 0.42, W, 60), "Look at the yellow dot", 26)
            return

        if self.panel is not None and self.panel.zoom is not None:
            # Zoom view: the magnified screenshot, with each selectable element outlined
            # where it really is, so the user picks by looking at the thing itself.
            pix, (dx, dy, dw, dh) = self.panel.zoom
            p.fillRect(0, 0, W, H, QColor(8, 12, 24, 238))
            p.drawPixmap(QRectF(dx, dy, dw, dh), pix, QRectF(pix.rect()))
            self._text(p, QRectF(20, 10, W - 280, 70), self.panel.header, 22,
                       align=Qt.AlignmentFlag.AlignLeft | Qt.AlignmentFlag.AlignVCenter)
            for t in self.panel.targets:
                hot = self.snapped is not None and self.snapped.id == t.id
                if t.id == "zoom:close":
                    p.setBrush(QColor("#555" if not hot else "#888"))
                    p.setPen(Qt.PenStyle.NoPen)
                    p.drawRoundedRect(QRectF(t.x, t.y, t.w, t.h), 14, 14)
                    self._text(p, QRectF(t.x, t.y, t.w, t.h), "Close", 24)
                    continue
                p.setBrush(QColor(255, 255, 255, 40) if hot else Qt.BrushStyle.NoBrush)
                p.setPen(QPen(QColor("#ffffff") if hot else QColor("#ff5252") if t.risky else QColor("#00e5ff"),
                              5 if hot else 2))
                p.drawRoundedRect(QRectF(t.x, t.y, t.w, t.h), 10, 10)
        elif self.panel is not None:
            if self.panel.side:
                p.fillRect(W - self.panel.side, 0, self.panel.side, H, QColor(8, 12, 24, 238))
            else:
                p.fillRect(0, 0, W, H, QColor(8, 12, 24, 238))
            self._text(p, QRectF(20, 10, W - 160, self.panel.top - 20), self.panel.header or self.panel.title,
                       30 if self.panel.top <= 90 else 22,
                       align=Qt.AlignmentFlag.AlignLeft | Qt.AlignmentFlag.AlignVCenter)
            for t in self.panel.targets:
                it = self.panel.items_by_id[t.id]
                hot = self.snapped is not None and self.snapped.id == t.id
                col = QColor("#b3261e") if it.risky else QColor(it.color)
                if t.id.startswith("panel:0:") and self.slider_step and int(t.id.split(":")[2]) < self.slider_step:
                    col = QColor("#00c853")      # slider segments already passed
                ink = QColor("white")
                if self.high_contrast:
                    # High-contrast theme (docs/IMPROVEMENTS.md #19): black tiles with a
                    # white edge, the looked-at tile solid yellow with black text, risky
                    # ones dark red. Lowest text contrast 3.2:1 -> 10:1 (WCAG AAA is 7:1).
                    col = QColor("#ffd600") if hot else QColor("#8b0000") if it.risky else QColor("#000000")
                    ink = QColor("black") if hot else QColor("white")
                    p.setBrush(col)
                    p.setPen(QPen(QColor("#ffffff"), 6 if hot else 3))
                else:
                    if hot:
                        col = col.lighter(150)
                    p.setBrush(col)
                    p.setPen(QPen(QColor("#ffffff") if hot else QColor("#556"), 4 if hot else 1))
                p.drawRoundedRect(QRectF(t.x, t.y, t.w, t.h), 16, 16)
                self._text(p, QRectF(t.x + 8, t.y + 8, t.w - 16, t.h - 16), it.label, 22 if it.small else 28, ink=ink)

        if self.show_targets and self.panel is None:
            # Debug view (tray -> Show targets): what snapping can see. If a button you
            # want has no box, neither the extension nor UI Automation exposes it.
            p.setPen(QPen(QColor(0, 200, 255, 120), 1))
            p.setBrush(Qt.BrushStyle.NoBrush)
            for t in self.debug_targets:
                p.drawRect(QRectF(t.x, t.y, t.w, t.h))

        # corner menu dot - always available so the user can never get "stuck"
        if self.panel is None and self.mode != "sleep":
            d = self.menu_dot
            hot = self.snapped is not None and self.snapped.id == "menu"
            p.setBrush(QColor(60, 130, 255, 230 if hot else 150))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(d.x + 30, d.y + 20, 70, 70))
            self._text(p, QRectF(d.x, d.y + 20, d.w - 10, 70), "☰", 30)

        # snapped external target highlight
        s = self.snapped
        if s is not None and s.source != "overlay" and s.id != "menu":
            p.setBrush(Qt.BrushStyle.NoBrush)
            # Colour = how sure the target prediction is. Showing it *before* anything
            # fires lets the user correct their aim (or wait for the "Which one?" picker).
            c = self.confidence if self.confidence is not None else 1.0
            col = QColor("#ff5252") if s.risky else QColor("#00e5ff") if c >= 0.6 else QColor("#ffb300")
            p.setPen(QPen(col, 3))
            p.drawRoundedRect(QRectF(s.x - 4, s.y - 4, s.w + 8, s.h + 8), 8, 8)
            if self.confidence is not None:
                self._text(p, QRectF(s.x, s.y - 30, max(s.w, 160), 24), f"{(s.label or '')[:24]}  {c:.0%}", 12,
                           align=Qt.AlignmentFlag.AlignLeft)

        # dwell ring: fills as the dwell progresses so the user can look away to cancel
        if self.progress > 0 and s is not None and s.source == "overlay" and s.id != "menu":
            # On our big tiles, fill a bar along the bottom instead of a ring over the
            # label, so the user can still read what they are about to select.
            p.setPen(Qt.PenStyle.NoPen)
            p.setBrush(QColor("#00e676"))
            p.drawRoundedRect(QRectF(s.x + 10, s.y + s.h - 22, (s.w - 20) * self.progress, 12), 6, 6)
        elif self.gaze and self.progress > 0 and s is not None:
            cx, cy = s.center
            p.setPen(QPen(QColor("#00e676"), 8, cap=Qt.PenCapStyle.RoundCap))
            p.setBrush(Qt.BrushStyle.NoBrush)
            p.drawArc(QRectF(cx - 36, cy - 36, 72, 72), 90 * 16, int(-360 * 16 * self.progress))

        if self.armed is not None:
            a = self.armed
            p.setPen(QPen(QColor("#ff1744"), 6))
            p.drawRoundedRect(QRectF(a.x - 6, a.y - 6, a.w + 12, a.h + 12), 10, 10)
            self._banner(p, f"Blink long to confirm: {a.label}", QColor(180, 20, 30, 230))

        # gaze dot: small and faint on purpose - a big bright cursor is itself an eye magnet
        if self.gaze and self.mode == "awake":
            gx, gy = self.gaze
            p.setPen(Qt.PenStyle.NoPen)
            p.setBrush(QColor(255, 255, 255, 90))
            p.drawEllipse(QRectF(gx - 10, gy - 10, 20, 20))

        zone, prog = self.zone
        if zone and prog > 0:
            p.setBrush(QColor(255, 200, 0, 180))
            p.setPen(Qt.PenStyle.NoPen)
            if zone == "left":
                p.drawRect(QRectF(0, H * (1 - prog) / 2, 12, H * prog))
            elif zone == "right":
                p.setBrush(QColor(255, 40, 40, 200))
                p.drawRect(QRectF(W - 12, H * (1 - prog) / 2, 12, H * prog))
            elif zone == "top":
                p.drawRect(QRectF(W * (1 - prog) / 2, 0, W * prog, 10))
            elif zone == "bottom":
                p.drawRect(QRectF(W * (1 - prog) / 2, H - 10, W * prog, 10))

        if self.mode in ("sleep", "paused"):
            txt = "Paused - close eyes 3 s to resume" if self.mode == "paused" else "Asleep - look at screen to wake"
            p.setBrush(QColor(0, 0, 0, 150))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawRoundedRect(QRectF(W - 460, H - 70, 440, 50), 10, 10)
            self._text(p, QRectF(W - 460, H - 70, 440, 50), txt, 14)

        if self.lock:
            self._banner(p, "🔒 " + self.lock, QColor(120, 60, 0, 235), y=H / 2 - 40, hgt=80)
        if self.emergency_left is not None:
            self._banner(p, f"EMERGENCY ALERT in {self.emergency_left:.0f} s - long blink to cancel",
                         QColor(200, 0, 0, 240), y=H / 2 - 60, hgt=120)
        if self.captions:
            p.fillRect(QRectF(0, H - 130, W, 60), QColor(0, 0, 0, 190))
            self._text(p, QRectF(20, H - 130, W - 40, 60), "🗨 " + self.captions, 20)
        if self.toast:
            self._banner(p, self.toast, QColor(20, 20, 20, 220), y=H - 210)

    def _banner(self, p: QPainter, text: str, bg: QColor, y: float = 100, hgt: float = 70) -> None:
        p.setBrush(bg)
        p.setPen(Qt.PenStyle.NoPen)
        r = QRectF(self.width() * 0.15, y, self.width() * 0.7, hgt)
        p.drawRoundedRect(r, 14, 14)
        self._text(p, r, text, 24)

    @staticmethod
    def _text(p: QPainter, r: QRectF, text: str, size: int,
              align=Qt.AlignmentFlag.AlignCenter, ink: QColor | None = None) -> None:
        flags = int(align | Qt.TextFlag.TextWordWrap)
        pt = round(size * Overlay.text_scale)
        f = QFont("Segoe UI", pt)
        f.setBold(True)
        if Overlay.text_scale > 1:
            # Large text: as big as fits. A clipped label is worse than a smaller one.
            while pt > size:
                br = QFontMetrics(f).boundingRect(r.toRect(), flags, text)
                if br.width() <= r.width() and br.height() <= r.height():
                    break
                pt -= 1
                f.setPointSize(pt)
        p.setFont(f)
        p.setPen(ink or QColor("white"))
        p.drawText(r, flags, text)
