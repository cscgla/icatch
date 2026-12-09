"""Loads the real Chrome extension in Chromium and drives it through the bridge.

Skipped unless Playwright + a Chromium are available:
  pip install playwright && playwright install chromium
"""
import functools
import http.server
import os
import threading
import time
from pathlib import Path

import pytest

pw = pytest.importorskip("playwright.sync_api")
EXT = Path(__file__).resolve().parents[2] / "extension"
FIX = Path(__file__).parent / "fixtures"


def test_extension_reports_targets_clicks_and_types(tmp_path):
    from gazectl.bridge import ChromeBridge
    b = ChromeBridge(8765)
    b.start()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(
        http.server.SimpleHTTPRequestHandler, directory=str(FIX)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with pw.sync_playwright() as p:
        kw = {"executable_path": os.environ["GAZECTL_CHROME"]} if os.environ.get("GAZECTL_CHROME") else {}
        try:
            ctx = p.chromium.launch_persistent_context(str(tmp_path / "prof"), headless=True, **kw,
                                                       args=[f"--disable-extensions-except={EXT}",
                                                             f"--load-extension={EXT}"])
        except Exception as e:
            pytest.skip(f"no chromium: {e}")
        page = ctx.new_page()
        page.goto(f"http://127.0.0.1:{srv.server_port}/page.html")
        for _ in range(40):
            time.sleep(0.25)
            if b._targets:
                break
        labels = {t.label: t for t in b._targets}
        assert "Open chat" in labels and labels["Send"].risky
        b.click(labels["Open chat"].id)
        time.sleep(0.5)
        assert page.title() == "clicked"
        ed = next(t for t in b._targets if t.payload["editable"] and t.payload["role"] == "div")
        b.set_text(ed.id, "Hello from my eyes")
        time.sleep(0.5)
        assert page.inner_text("#ed") == "Hello from my eyes"
        # div-soup button (span + JS listener, no role) must still be found and clickable
        sp = next(t for t in b._targets if t.label == "Sign in")
        b.click(sp.id)
        time.sleep(0.5)
        assert page.title() == "span clicked"
        # a plain <div> with a click listener and no pointer cursor: only hook.js can find it
        rx = next(t for t in b._targets if t.label == "Like")
        b.click(rx.id)
        time.sleep(0.5)
        assert page.title() == "div clicked"
        # Thumbnail link with no text borrows the caption next to it
        assert any(t.label == "Cat plays piano" for t in b._targets), [t.label for t in b._targets]
        # A cursor:pointer wrapper around a link must not become a second target
        assert sum(1 for t in b._targets if "Video two" in t.label or "Some channel" in t.label) == 1, [t.label for t in b._targets]
        ctx.close()
    srv.shutdown()
