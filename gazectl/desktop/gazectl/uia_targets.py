"""Clickable elements of the foreground *desktop* app via Windows UI Automation.

The Chrome extension covers web pages. Everything else (File Explorer, WhatsApp
Desktop, Settings, the taskbar...) exposes its buttons through UIA, the same API
screen readers use, so we can snap to them too.

Honest limits: UIA walks are slow (50-800 ms depending on the app), so this runs in
a background thread about once a second and results lag a little after a screen
change. Apps that draw their own UI without accessibility (many games, some Electron
apps with accessibility off) expose nothing; there, gaze falls back to raw pixels
with bigger dwell tolerance. macOS/Linux equivalents are not implemented.
"""
from __future__ import annotations

import logging
import sys
import threading
import time

from .snapping import Target

log = logging.getLogger("gazectl.uia")

CLICKABLE = {"ButtonControl", "HyperlinkControl", "MenuItemControl", "TabItemControl", "ListItemControl",
             "CheckBoxControl", "RadioButtonControl", "EditControl", "ComboBoxControl", "TreeItemControl",
             "SplitButtonControl", "DataItemControl"}
# Window-frame controls. Round 2 live test: Maximize (x2), Minimize and Size fired by
# accident, because title bars sit along the top edge where webcam gaze often lands, and
# "Size" put the window into move/resize mode. Nobody needs these by gaze; the menu has
# Home and Recent apps for switching windows.
FRAME_NAMES = {"minimize", "maximize", "restore", "close", "size", "move", "system", "system menu",
               "minimise", "maximise"}
# These are window-frame buttons wherever they appear (the retest still selected
# Chrome's "Minimize", whose parent is not a title bar). Only "Close" can also be an
# app's own button, so only it gets the parent check.
ALWAYS_FRAME = FRAME_NAMES - {"close"}
FRAME_PARENTS = {"TitleBarControl"}


def keep_target(name: str, control_type: str, parent_type: str = "") -> bool:
    """Should this UI Automation element be a gaze target?
    Drops window-frame buttons and nameless elements: a nameless element can't be
    announced or shown in the zoom view, and in the live test the nameless ones were
    mostly decoration that snapping grabbed by mistake."""
    if control_type not in CLICKABLE or not name.strip():
        return False
    if parent_type in FRAME_PARENTS or name.strip().lower() in ALWAYS_FRAME:
        return False
    # A frame name with an unknown parent is dropped to be safe; a "Close" inside an
    # app's own dialog or pane (known, non-frame parent) is kept.
    return not (name.strip().lower() in FRAME_NAMES and not parent_type)


RISKY_WORDS = ("delete", "remove", "send", "pay", "purchase", "buy", "confirm", "transfer", "uninstall")


class UiaTargets:
    def __init__(self, scale: float, skip_process_names: tuple[str, ...] = ("chrome.exe",)) -> None:
        self.scale = scale              # UIA reports physical px; the overlay works in Qt logical px
        self.skip = skip_process_names  # Chrome is covered (better) by the extension
        self.available = sys.platform == "win32"
        self._targets: list[Target] = []
        self._lock = threading.Lock()
        self.foreground_name = ""
        self.skip_active = False

    def start(self) -> None:
        if self.available:
            threading.Thread(target=self._loop, name="uia", daemon=True).start()

    def targets(self) -> list[Target]:
        with self._lock:
            return list(self._targets)

    def _loop(self) -> None:
        try:
            import uiautomation as auto
        except ImportError:
            log.warning("'uiautomation' not installed - desktop-app snapping disabled")
            return
        import psutil
        with auto.UIAutomationInitializerInThread():
            while True:
                try:
                    self._scan(auto, psutil)
                except Exception as e:  # UIA throws on windows that close mid-walk; just retry
                    log.debug("uia scan: %s", e)
                time.sleep(1.0)

    def _scan(self, auto, psutil) -> None:
        win = auto.GetForegroundControl()
        if win is None:
            return
        top = win.GetTopLevelControl() or win
        try:
            pname = psutil.Process(top.ProcessId).name().lower()
        except Exception:
            pname = ""
        self.foreground_name = top.Name or ""
        if pname in self.skip or pname.startswith("python"):
            self.skip_active = True
            with self._lock:
                self._targets = []
            return
        self.skip_active = False
        out: list[Target] = []
        deadline = time.monotonic() + 0.8
        for ctl, _depth in auto.WalkControl(top, maxDepth=12):
            if time.monotonic() > deadline or len(out) > 400:
                break  # partial results beat a frozen cursor
            if ctl.ControlTypeName not in CLICKABLE or ctl.IsOffscreen:
                continue
            name = (ctl.Name or "").strip()
            parent = ""
            if name.lower() in FRAME_NAMES:   # only then pay for the extra UIA call
                try:
                    parent = ctl.GetParentControl().ControlTypeName
                except Exception:
                    parent = ""
                # A "Close" button inside an app's own dialog is legitimate; one on a
                # title bar, or a bare frame name on a top-level window, is not.
                if not parent or parent in FRAME_PARENTS or parent == "WindowControl":
                    parent = "TitleBarControl"
            if not keep_target(name, ctl.ControlTypeName, parent):
                continue
            r = ctl.BoundingRectangle
            if r.width() < 6 or r.height() < 6:
                continue
            s = self.scale
            out.append(Target(id=f"uia:{len(out)}", x=r.left / s, y=r.top / s, w=r.width() / s, h=r.height() / s,
                              label=name[:80], source="uia",
                              risky=any(w in name.lower() for w in RISKY_WORDS),
                              payload={"type": ctl.ControlTypeName, "context": self.foreground_name[:200]}))
        with self._lock:
            self._targets = out
