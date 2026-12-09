"""Emergency alert to a caregiver.

Default channel is an ntfy.sh topic (free, no account): the caregiver installs the
ntfy app on their phone and subscribes to a long random topic name, and gets a
high-priority push that bypasses Do Not Disturb. Any other webhook URL that accepts
a POST also works (Telegram bot, Slack, a nurse-call integration).

The alert also speaks out loud repeatedly, because the nearest help may be in the
next room, not on a phone. Network failure must never stop the audible alarm.
"""
from __future__ import annotations

import threading
import urllib.request


def send_alert(webhook: str, message: str) -> str:
    if not webhook:
        return "No caregiver alert configured (set emergency_webhook in settings.json)."
    try:
        req = urllib.request.Request(webhook, data=message.encode(), method="POST")
        if "ntfy" in webhook:
            req.add_header("Priority", "urgent")   # makes the phone ring through DND
            req.add_header("Tags", "rotating_light")
            req.add_header("Title", "Emergency from eye-control user")
        urllib.request.urlopen(req, timeout=8).read()
        return "Caregiver alerted."
    except Exception as e:
        return f"Alert FAILED to send: {e}"


def fire(webhook: str, message: str, say, on_done) -> None:
    def run():
        for _ in range(3):
            say("Emergency. I need help now.", interrupt=True)
        on_done(send_alert(webhook, message))
    threading.Thread(target=run, daemon=True).start()
