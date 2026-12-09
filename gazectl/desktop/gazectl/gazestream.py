"""Local gaze stream: publishes the user's gaze to web apps on this computer.

Idea taken from GazeStream (github.com/mauriciopartnoy/GazeStream, no licence, so no code
copied): an eye-tracking app that broadcasts gaze points on a localhost WebSocket at
`/gaze` so a web page can react to where the user looks, and accepts a few commands
back (start calibration). The SCCN GazeStream (Lab Streaming Layer) does the same for
lab software. Here the web SDK (web/) can use this stream instead of tracking in the
browser, so a user who already calibrated the desktop app does not calibrate again.

Wire format: each gaze message carries two vocabularies, so both clients work:
  * @gazectl/web (web/): x, y, nx, ny, fixation, confidence, state, ts;
  * the iCatch Next.js app's adapter (repo lib/gaze/adapters/gazectl.ts, "v1"):
    v, t, space="screen-dip", fixating, tracking, mode; plus a "status" message on
    connect and "calibration" events. It sends {"type": "calibrate" | "pause" | "ping"}.

Privacy rules, because gaze reveals what someone reads:
  * off by default (Settings.gaze_stream), bound to 127.0.0.1 only;
  * only pages whose Origin is on the allowlist get samples; any other origin is told
    "denied" and closed, so a random website cannot watch the user's eyes;
  * only the gaze point leaves the app - never camera frames.
"""
from __future__ import annotations

import asyncio
import json
import threading
import time
from fnmatch import fnmatch

PATH = "/gaze"
# Local development servers and the bundled demo. A deployed web app is added by the
# user (or caregiver) in settings.json "gaze_stream_origins".
DEFAULT_ORIGINS = ("http://localhost:*", "http://127.0.0.1:*", "http://localhost", "http://127.0.0.1")


def origin_allowed(origin: str | None, allowlist) -> bool:
    if not origin:
        return False     # browsers always send Origin; a missing one is not a web page
    return any(fnmatch(origin, pat) for pat in allowlist)


class GazeStream:
    def __init__(self, port: int = 8766, origins=DEFAULT_ORIGINS, hz: float = 30.0) -> None:
        self.port = port
        self.origins = tuple(origins)
        self.min_dt = 1.0 / hz
        self.on_command = None          # callable(name, params) on the GUI side, optional
        self.status_fn = None           # callable() -> dict for the v1 "status" message
        self.mode = "awake"             # awake | paused | sleep, set by the app
        self._loop: asyncio.AbstractEventLoop | None = None
        self._clients: set = set()
        self._last = 0.0
        self.ready = threading.Event()

    @property
    def clients(self) -> int:
        return len(self._clients)

    def start(self) -> None:
        threading.Thread(target=self._run, name="gaze-stream", daemon=True).start()

    def publish(self, x, y, w: int, h: int, fixation: bool, confidence: float, state: str = "ok") -> bool:
        """Called every tracker frame; sends at most `hz` times a second. x/y None = no gaze
        (eyes closed, looking away, locked): sent as a sample with x = y = null so the
        page hides its cursor instead of keeping a stale one."""
        now = time.monotonic()
        if not self._clients or not self._loop or now - self._last < self.min_dt:
            return False
        self._last = now
        has = x is not None and y is not None
        ts = time.time() * 1000
        self._broadcast({"type": "gaze", "v": 1, "ts": ts, "t": ts, "state": state,
                         "x": round(x, 1) if has else None, "y": round(y, 1) if has else None,
                         "nx": round(x / w, 4) if has else None, "ny": round(y / h, 4) if has else None,
                         "fixation": bool(fixation), "fixating": bool(fixation), "confidence": round(float(confidence), 3),
                         "space": "screen-dip", "tracking": TRACKING.get(state, state) if has else
                         ("no-face" if state == "ok" else TRACKING.get(state, state)), "mode": self.mode})
        return True

    def event(self, msg: dict) -> None:
        """Any other message to all clients now (e.g. calibration progress)."""
        if self._clients and self._loop:
            self._broadcast(msg)

    def _broadcast(self, msg: dict) -> None:
        data = json.dumps(msg)
        for ws in list(self._clients):
            asyncio.run_coroutine_threadsafe(self._send(ws, data), self._loop)

    def _status(self) -> dict:
        s = {"type": "status", "v": 1, "version": _version(), "camera": "ok",
             "features": ["gaze", "calibrate", "pause"]}
        if self.status_fn:
            try:
                s.update(self.status_fn())
            except Exception:
                pass
        return s

    @staticmethod
    async def _send(ws, msg):
        try:
            await ws.send(msg)
        except Exception:
            pass

    def _run(self) -> None:
        from websockets.asyncio.server import serve

        async def handler(ws):
            origin = ws.request.headers.get("Origin")
            if ws.request.path != PATH or not origin_allowed(origin, self.origins):
                await ws.send(json.dumps({"type": "denied", "origin": origin,
                                          "reason": "origin not allowed in gazectl settings"}))
                await ws.close(1008, "not allowed")
                return
            await ws.send(json.dumps({"type": "hello", "app": "gazectl", "version": _version(), "hz": round(1 / self.min_dt)}))
            await ws.send(json.dumps(self._status()))
            self._clients.add(ws)
            try:
                async for raw in ws:
                    try:
                        m = json.loads(raw)
                    except ValueError:
                        continue
                    # Only harmless commands: a page may ask for calibration or a pause,
                    # never a click or keystroke.
                    name = m.get("command") or m.get("type")
                    if name == "hello":
                        await ws.send(json.dumps(self._status()))
                    elif name in ("calibrate", "pause") and self.on_command:
                        self.on_command(name, m.get("parameters") or m)
            except Exception:
                pass
            finally:
                self._clients.discard(ws)

        async def main():
            self._loop = asyncio.get_running_loop()
            async with serve(handler, "127.0.0.1", self.port) as server:
                self.ready.set()
                await server.serve_forever()

        try:
            asyncio.run(main())
        except OSError as e:
            print(f"[gazestream] port {self.port} unavailable: {e}")
            self.ready.set()


# guard states (safety.py) -> the v1 "tracking" words
TRACKING = {"ok": "ok", "multi_face": "multi-face", "away": "away", "not_live": "not-live", "locked": "away"}


def _version() -> str:
    from . import __version__
    return __version__
