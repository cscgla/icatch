"""Trust and safety: who is steering, are they really looking, and is this payment odd?

Gaze control hands a bank app to anyone whose eyes the camera sees. Three guards:

1. FaceGuard.multi_face   more than one face in view -> lock. A visitor leaning in
                          must never be able to steer a payment (and with two faces,
                          we can't be sure which face's gaze we're following anyway).
2. FaceGuard.not_live     no blink for 30 s AND the irises perfectly still for 10 s ->
                          that's a photo or a frozen camera, not a person. Real eyes make
                          micro-saccades and blink; even people with ALS usually blink
                          within 30 s. One blink unlocks.
3. FaceGuard.away         head turned far away -> the gaze estimate is meaningless, so
                          it is dropped (never clicks) rather than extrapolated.

RiskScorer is the "unusual payment" check: rules, framed as a risk score, because the
judgement must be explainable to a carer and must work offline.
"""
from __future__ import annotations

import json
import re
import statistics
import time
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path

PAYMENT = re.compile(r"\b(pay|paynow|transfer|send money|checkout|check out|place order|buy|purchase|top ?up|"
                     r"withdraw|donate)\b", re.I)
AMOUNT = re.compile(r"(?:S\$|SGD|\$|USD|RM)\s?([0-9][0-9,]*(?:\.[0-9]{1,2})?)|([0-9][0-9,]*(?:\.[0-9]{2}))\s?(?:SGD|dollars)",
                    re.I)
RECIPIENT = re.compile(r"\b(?i:to|recipient|payee|pay to|send to)\s*[:\-]?\s*([A-Z][\w'-]*(?:[ \t]+[A-Z][\w'-]*){0,3})")
SCAM_WORDS = re.compile(r"\b(urgent|immediately|gift ?cards?|crypto|bitcoin|usdt|investment|guaranteed returns?|"
                        r"police|ica|mas officer|bank officer|safety account|verify your account|lottery|prize|"
                        r"customs|parcel fee|tax refund)\b", re.I)


@dataclass
class FaceGuard:
    multi_unlock_s: float = 1.0
    no_blink_s: float = 30.0
    still_window_s: float = 10.0
    still_eps: float = 0.0015          # std of iris ratio; live eyes measured ~0.005-0.02
    max_yaw: float = 35.0
    max_pitch: float = 30.0
    enabled: bool = True
    _single_since: float = 0.0
    _multi: bool = False
    _last_blink: float | None = None
    _closed: bool = False
    _hist: deque = field(default_factory=lambda: deque(maxlen=400))

    def update(self, t: float, n_faces: int, ear: float | None, ear_closed: float,
               h: float | None = None, v: float | None = None,
               yaw: float = 0.0, pitch: float = 0.0) -> str:
        """Returns 'ok', 'multi_face', 'not_live' or 'away'."""
        if not self.enabled:
            return "ok"
        if n_faces > 1:
            self._multi, self._single_since = True, t
            return "multi_face"
        if self._multi:
            if t - self._single_since < self.multi_unlock_s:
                return "multi_face"
            self._multi = False
        if n_faces == 0 or ear is None:
            return "ok"     # no face: the gesture layer handles that (nothing can click)
        if self._last_blink is None:
            self._last_blink = t
        # blink = closed then reopened
        if ear < ear_closed:
            self._closed = True
        elif self._closed:
            self._closed = False
            self._last_blink = t
        if h is not None:
            self._hist.append((t, h, v))
        if abs(yaw) > self.max_yaw or abs(pitch) > self.max_pitch:
            return "away"
        if t - self._last_blink > self.no_blink_s:
            recent = [(a, b) for (tt, a, b) in self._hist if t - tt <= self.still_window_s]
            if len(recent) > 20:
                sh = statistics.pstdev(a for a, _ in recent)
                sv = statistics.pstdev(b for _, b in recent)
                if sh < self.still_eps and sv < self.still_eps:
                    return "not_live"
        return "ok"


@dataclass
class Risk:
    level: str                  # "none" (not a payment), "normal", "high"
    reasons: list[str]
    amount: float | None
    recipient: str


def parse_amount(text: str) -> float | None:
    vals = []
    for m in AMOUNT.finditer(text or ""):
        s = (m.group(1) or m.group(2) or "").replace(",", "")
        try:
            vals.append(float(s))
        except ValueError:
            pass
    # The largest amount on a confirm screen is the total (fees and balances are smaller
    # in nearly every flow we looked at); over-estimating only makes the check stricter.
    return max(vals) if vals else None


def parse_recipient(text: str) -> str:
    m = RECIPIENT.search(text or "")
    return m.group(1).strip() if m else ""


class RiskScorer:
    def __init__(self, path: Path | None = None, big_amount: float = 500.0) -> None:
        self.path = path
        self.big_amount = big_amount
        self.history: list[dict] = []
        if path and path.exists():
            try:
                self.history = json.loads(path.read_text(encoding="utf-8"))
            except ValueError:
                self.history = []

    @staticmethod
    def is_payment(label: str) -> bool:
        return bool(PAYMENT.search(label or ""))

    def score(self, label: str, context: str, site: str) -> Risk:
        if not self.is_payment(label):
            return Risk("none", [], None, "")
        amount = parse_amount(context) or parse_amount(label)
        recipient = parse_recipient(context)
        reasons = []
        past = [h["amount"] for h in self.history if h.get("site") == site and h.get("amount")]
        if amount is not None:
            if len(past) >= 3:
                med = statistics.median(past)
                if amount > max(3 * med, med + 200):
                    reasons.append(f"${amount:,.0f} is much more than usual (usually about ${med:,.0f})")
            elif amount >= self.big_amount:
                reasons.append(f"${amount:,.0f} is a large amount")
        else:
            reasons.append("couldn't read the amount on screen")
        known = {h.get("recipient", "").lower() for h in self.history if h.get("recipient")}
        if recipient and recipient.lower() not in known:
            reasons.append(f"first payment to {recipient}")
        scam = sorted({w.group(0).lower() for w in SCAM_WORDS.finditer(context or "")})
        if scam:
            reasons.append("scam warning words on screen: " + ", ".join(scam[:3]))
        # Any one unusual signal earns the slow path. Missing the amount alone does not:
        # many checkout buttons don't show it, and crying wolf trains people to ignore warnings.
        serious = [r for r in reasons if not r.startswith("couldn't")]
        return Risk("high" if serious else "normal", reasons, amount, recipient)

    def record(self, risk: Risk, site: str) -> None:
        self.history.append({"site": site, "amount": risk.amount, "recipient": risk.recipient, "ts": time.time()})
        self.history = self.history[-200:]
        if self.path:
            self.path.write_text(json.dumps(self.history), encoding="utf-8")
