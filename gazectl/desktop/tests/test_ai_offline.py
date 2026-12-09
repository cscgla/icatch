"""AI tiles against a local fake API server: checks the request we send and that
hallucinated element ids are dropped. (A live call needs an API key; see README.)"""
import http.server
import json
import threading

from gazectl import ai_tiles
from gazectl.snapping import Target


def test_tiles_request_and_id_guard(monkeypatch):
    seen = {}
    reply = {"tiles": [
        {"label": "Open chat with Mum", "action": "click", "element_id": "c1", "text": "", "risky": False},
        {"label": "Made-up button", "action": "click", "element_id": "c999", "text": "", "risky": False},
        {"label": "Say yes", "action": "speak", "element_id": "", "text": "Yes please", "risky": False},
    ]}

    class H(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            seen["path"] = self.path
            seen["beta"] = self.headers.get("anthropic-beta")
            seen["body"] = json.loads(self.rfile.read(int(self.headers["content-length"])))
            out = json.dumps({"id": "msg_1", "type": "message", "role": "assistant", "model": "claude-opus-5-5",
                              "content": [{"type": "text", "text": json.dumps(reply)}],
                              "stop_reason": "end_turn", "stop_sequence": None,
                              "usage": {"input_tokens": 1, "output_tokens": 1}}).encode()
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)

        def log_message(self, *a):
            pass

    srv = http.server.HTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    monkeypatch.setenv("ANTHROPIC_BASE_URL", f"http://127.0.0.1:{srv.server_port}")
    monkeypatch.setattr(ai_tiles, "screenshot_jpeg", lambda: b"\xff\xd8fakejpeg")

    ai = ai_tiles.AIClient("claude-opus-5-5")
    tiles = ai.suggest_tiles([Target("c1", 0, 0, 10, 10, label="Mum", source="chrome")], {"title": "WhatsApp"},
                             ["Do you want lunch?"])
    srv.shutdown()

    assert [t.label for t in tiles] == ["Open chat with Mum", "Say yes"]   # c999 dropped
    b = seen["body"]
    assert b["model"] == "claude-opus-5-5"
    assert b["output_config"]["format"]["type"] == "json_schema"
    assert b["fallbacks"] == "default" and "server-side-fallback-2026-07-01" in seen["beta"]
    assert b["messages"][0]["content"][0]["type"] == "image"
    assert "Do you want lunch?" in b["messages"][0]["content"][1]["text"]



def _fake_server(reply, seen):
    class H(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            seen["body"] = json.loads(self.rfile.read(int(self.headers["content-length"])))
            out = json.dumps({"id": "msg_2", "type": "message", "role": "assistant", "model": "claude-opus-5-5",
                              "content": [{"type": "text", "text": json.dumps(reply)}],
                              "stop_reason": "end_turn", "stop_sequence": None,
                              "usage": {"input_tokens": 1, "output_tokens": 1}}).encode()
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)

        def log_message(self, *a):
            pass
    srv = http.server.HTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def test_voice_command_plan_is_text_only_and_guarded(monkeypatch):
    seen = {}
    reply = {"summary": "Pay Mum $20 by PayNow", "possible": True, "steps": [
        {"action": "type", "element_id": "amt", "text": "20"},
        {"action": "click", "element_id": "ghost", "text": ""},
        {"action": "click", "element_id": "pay", "text": ""}]}
    srv = _fake_server(reply, seen)
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    monkeypatch.setenv("ANTHROPIC_BASE_URL", f"http://127.0.0.1:{srv.server_port}")
    ai = ai_tiles.AIClient("claude-opus-5-5")
    ts = [Target("amt", 0, 0, 10, 10, label="Amount", source="chrome", payload={"editable": True}),
          Target("pay", 0, 20, 10, 10, label="Pay", source="chrome", risky=True)]
    plan = ai.plan_command("pay mum twenty dollars", ts, {"title": "PayNow"})
    srv.shutdown()
    assert [st["element_id"] for st in plan["steps"]] == ["amt", "pay"]    # ghost id dropped
    content = seen["body"]["messages"][0]["content"]
    assert all(c["type"] == "text" for c in content), "no screenshot for voice plans (latency)"
    assert "pay mum twenty dollars" in content[0]["text"]
