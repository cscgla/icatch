"""Turns decisions into real OS input.

Coordinates arrive in Qt logical pixels (what the overlay draws in). pyautogui on
Windows works in physical pixels once the process is DPI-aware (Qt makes it so), so
we multiply by the screen scale. Get this wrong and every click on a 150% scaled
laptop lands a third of the way off target.
"""
from __future__ import annotations

import sys


class Actions:
    def __init__(self, scale: float) -> None:
        import pyautogui
        pyautogui.FAILSAFE = False   # the failsafe is "slam mouse into a corner" - our users can't, and gaze visits corners
        pyautogui.PAUSE = 0
        self.pg = pyautogui
        self.scale = scale if sys.platform != "darwin" else 1.0  # macOS pyautogui already uses points

    def _p(self, x: float, y: float) -> tuple[int, int]:
        return int(x * self.scale), int(y * self.scale)

    def move(self, x: float, y: float) -> None:
        self.pg.moveTo(*self._p(x, y))

    def click(self, x: float, y: float) -> None:
        self.pg.click(*self._p(x, y))

    def scroll(self, clicks: int, x: float | None = None, y: float | None = None) -> None:
        if x is not None:
            self.pg.moveTo(*self._p(x, y))  # Windows scrolls the window *under the mouse*, not the focused one
        self.pg.scroll(clicks * 120 if sys.platform == "win32" else clicks)

    def back(self) -> None:
        # Alt+Left is Back in browsers, Explorer, Settings and most Windows apps.
        if sys.platform == "darwin":
            self.pg.hotkey("command", "[")
        else:
            self.pg.hotkey("alt", "left")

    def home(self) -> None:
        self.pg.hotkey("win", "d") if sys.platform == "win32" else None   # show desktop

    def recents(self) -> None:
        self.pg.hotkey("win", "tab") if sys.platform == "win32" else self.pg.hotkey("ctrl", "up")

    def notifications(self) -> None:
        self.pg.hotkey("win", "n") if sys.platform == "win32" else None

    def type_text(self, text: str) -> None:
        # write() can't type non-ASCII on Windows; paste via clipboard instead so
        # names like "José" or Chinese/Tamil text (common in Singapore) work.
        try:
            from PyQt6.QtWidgets import QApplication
            QApplication.clipboard().setText(text)
            self.pg.hotkey("command" if sys.platform == "darwin" else "ctrl", "v")
        except Exception:
            self.pg.write(text, interval=0.01)

    def key(self, name: str) -> None:
        self.pg.press(name)
