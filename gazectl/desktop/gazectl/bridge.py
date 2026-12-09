"""Localhost WebSocket bridge to the Chrome extension.

Why a browser extension at all: pixel-level clicking on a web page works, but the
extension knows exactly where every link/button is (for snapping), can click the
element itself (immune to small coordinate errors), can type into a field without
synthesising keystrokes, and can hand the AI a clean element list instead of making
it guess from pixels.

Bound to 127.0.0.1 only - nothing on the network can drive the user's browser.
"""
from __future__ import annotations

import asyncio
import json
import threading
import time

from .snapping import Target


class ChromeBridge:
    def __init__(self, port: int = 8765) -> None:
        self.port = port
        self._loop: asyncio.AbstractEventLoop | None = None
        self._clients: set = set()
        self._lock = threading.Lock()
        self._targets: list[Target] = []
        self._page: dict = {}
        self._updated = 0.0
        self.zoom_correction = 1.0   # set by the app: Qt logical px per page CSS px

    # ---------- called from the GUI thread ----------
    def start(self) -> None:
        threading.Thread(target=self._run, name="chrome-bridge", daemon=True).start()

    def targets(self) -> list[Target]:
        with self._lock:
            # Stale after 3 s: if Chrome lost focus and didn't tell us, we must not snap
            # to invisible buttons on top of some other app.
            return list(self._targets) if time.monotonic() - self._updated < 3.0 else []

    def page(self) -> dict:
        with self._lock:
            return dict(self._page)

    @property
    def connected(self) -> bool:
        return bool(self._clients)

    def send(self, msg: dict) -> bool:
        if not self._loop or not self._clients:
            return False
        data = json.dumps(msg)
        for ws in list(self._clients):
            asyncio.run_coroutine_threadsafe(ws.send(data), self._loop)
        return True

    def click(self, target_id: str) -> bool:
        return self.send({"type": "click", "id": target_id})

    def set_text(self, target_id: str | None, text: str) -> bool:
        return self.send({"type": "set_text", "id": target_id, "text": text})

    def scroll(self, dy: int) -> bool:
        return self.send({"type": "scroll", "dy": dy})

    # ---------- asyncio side ----------
    def _run(self) -> None:
        from websockets.asyncio.server import serve

        async def handler(ws):
            self._clients.add(ws)
            try:
                async for raw in ws:
                    self._on_message(json.loads(raw))
            except Exception:
                pass
            finally:
                self._clients.discard(ws)

        async def main():
            self._loop = asyncio.get_running_loop()
            async with serve(handler, "127.0.0.1", self.port, max_size=8 * 1024 * 1024) as server:
                await server.serve_forever()

        try:
            asyncio.run(main())
        except OSError as e:
            print(f"[bridge] port {self.port} unavailable: {e}")

    def _on_message(self, m: dict) -> None:
        if m.get("type") != "targets":
            return
        if not m.get("focused", True):
            with self._lock:
                self._targets, self._updated = [], time.monotonic()
            return
        k = self.zoom_correction
        items = [Target(id=i["id"], x=i["x"] * k, y=i["y"] * k, w=i["w"] * k, h=i["h"] * k,
                        label=i.get("label", "")[:80], source="chrome", risky=bool(i.get("risky")),
                        payload={"role": i.get("role", ""), "editable": bool(i.get("editable")),
                                 "ctx": (i.get("ctx") or "")[:600]})
                 for i in m.get("items", [])]
        with self._lock:
            self._targets, self._updated = items, time.monotonic()
            self._page = {"url": m.get("url", ""), "title": m.get("title", ""), "dpr": m.get("dpr", 1.0)}
