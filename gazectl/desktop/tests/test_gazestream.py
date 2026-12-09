"""Local gaze stream: origin allowlist, samples, calibrate command."""
import asyncio
import json

from gazectl.gazestream import GazeStream, origin_allowed


def test_origin_allowlist():
    allow = ["http://localhost:*", "https://app.example.org"]
    assert origin_allowed("http://localhost:5173", allow)
    assert origin_allowed("https://app.example.org", allow)
    assert not origin_allowed("https://evil.example.com", allow)
    assert not origin_allowed(None, allow)


def _client(port, origin, n=3, send=None):
    from websockets.asyncio.client import connect

    async def go():
        out = []
        async with connect(f"ws://127.0.0.1:{port}/gaze", origin=origin) as ws:
            if send:
                await ws.send(json.dumps(send))
            try:
                for _ in range(n):
                    out.append(json.loads(await asyncio.wait_for(ws.recv(), 2)))
            except Exception:
                pass
        return out
    return go()


def test_stream_samples_and_denial():
    s = GazeStream(port=18766, hz=1000)
    cmds = []
    s.on_command = lambda name, p: cmds.append(name)
    s.start()
    assert s.ready.wait(5)

    async def run():
        task = asyncio.create_task(_client(18766, "http://localhost:5173", 4, {"type": "calibrate"}))
        for _ in range(100):
            if s.clients:
                break
            await asyncio.sleep(0.02)
        for i in range(4):
            await asyncio.sleep(0.02)
            s.publish(100.0 + i, 50.0, 1000, 500, True, 0.9) if i < 3 else s.publish(None, None, 1000, 500, False, 0, "away")
        good = await task
        bad = await _client(18766, "https://evil.example.com", 2)
        return good, bad

    good, bad = asyncio.run(run())
    assert good[0]["type"] == "hello"
    assert good[1]["type"] == "status" and "calibrate" in good[1]["features"]   # iCatch v1 handshake
    g = [m for m in good if m["type"] == "gaze"]
    assert g and g[0]["nx"] == 0.1 and g[0]["fixation"] is True
    assert g[0]["space"] == "screen-dip" and g[0]["fixating"] is True and g[0]["tracking"] == "ok"
    assert bad[0]["type"] == "denied" and len(bad) == 1   # nothing after the denial
    assert cmds == ["calibrate"]
