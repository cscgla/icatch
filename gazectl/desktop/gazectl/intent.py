"""Target prediction: which element does the user *mean*, not just where do they look.

Webcam gaze is off by 50-150 px; buttons are 20-40 px. Nearest-target snapping
(snapping.snap) treats that as geometry. This module treats it as inference:

    P(target | gaze samples, context)  is proportional to
        likelihood(samples | target)    distance, scaled by THIS user's measured shakiness
      x evidence over time              many steady samples beat one lucky sample
      x prior(target | context)         what usually comes next in this flow

The result is a ranked list with probabilities. The controller snaps to the top
target, shows it (highlight + confidence) *before* anything fires, and if the top
probability is low when the dwell completes it asks ("Which one?") instead of guessing.

Why a posterior instead of a fancier geometric rule: it makes the three signals the
judges asked about (shakiness, steadiness, flow) commensurable, and the AI-off
baseline is just "prior = 1, sigma = huge" i.e. plain nearest-target snapping.
"""
from __future__ import annotations

import json
import math
import re
from collections import Counter, deque
from dataclasses import dataclass, field
from pathlib import Path

from .snapping import Target

# Words that finish a step in a flow. After the user has typed into a field, these are
# much more likely to be the next target than another link.
SUBMIT = re.compile(r"\b(send|submit|search|next|continue|done|ok|go|reply|save|post|pay|confirm)\b", re.I)
AMOUNT_FIELD = re.compile(r"(amount|\$|sgd|s\$|how much)", re.I)
KEYPAD = re.compile(r"^\s*([0-9]|\.|00|backspace|del|⌫)\s*$", re.I)


@dataclass
class Context:
    site: str = ""                     # host of the page, "" for native apps
    prev_label: str = ""               # what the user selected last (on this site)
    typed_recently: bool = False       # text was inserted into a field in the last ~20 s
    amount_screen: bool = False        # an amount-like field is visible and empty/focused


@dataclass
class Ranked:
    target: Target
    p: float


@dataclass
class IntentModel:
    sigma_px: float = 70.0             # per-user gaze jitter, from the calibration profile
    window: int = 18                   # ~0.6 s of samples at 30 fps
    path: Path | None = None
    use_prior: bool = True             # False = the "AI off" baseline for the A/B test
    freq: dict[str, Counter] = field(default_factory=dict)        # site -> label counts
    trans: dict[str, Counter] = field(default_factory=dict)       # "site|prev" -> next label counts
    _pts: deque = field(default_factory=lambda: deque(maxlen=18))

    # ---------------------------------------------------------------- persistence
    @classmethod
    def load(cls, path: Path, sigma_px: float = 70.0) -> "IntentModel":
        m = cls(sigma_px=sigma_px, path=path)
        if path.exists():
            try:
                d = json.loads(path.read_text(encoding="utf-8"))
                m.freq = {k: Counter(v) for k, v in d.get("freq", {}).items()}
                m.trans = {k: Counter(v) for k, v in d.get("trans", {}).items()}
            except (ValueError, OSError):
                pass   # a corrupt history must never stop the user from clicking
        return m

    def save(self) -> None:
        if self.path:
            self.path.write_text(json.dumps({"freq": self.freq, "trans": self.trans}), encoding="utf-8")

    # ---------------------------------------------------------------- learning
    def learn(self, ctx: Context, label: str) -> None:
        """Called on every confirmed selection. Labels, not element ids: ids change on
        every page load, labels ("Send", "Mum") are what repeat in a routine."""
        if not label:
            return
        lab = label.lower()[:40]
        self.freq.setdefault(ctx.site, Counter())[lab] += 1
        self.trans.setdefault(f"{ctx.site}|{ctx.prev_label.lower()[:40]}", Counter())[lab] += 1
        self.save()

    # ---------------------------------------------------------------- inference
    def prior(self, t: Target, ctx: Context) -> float:
        if not self.use_prior or t.source == "overlay":
            return 1.0   # our own tiles are huge and deliberate; no need to bias them
        lab = t.label.lower()[:40]
        p = 1.0
        # Learned routine: what this user picks on this site, and after the last pick.
        p += 0.3 * min(10, self.freq.get(ctx.site, Counter()).get(lab, 0))
        p += 1.5 * min(6, self.trans.get(f"{ctx.site}|{ctx.prev_label.lower()[:40]}", Counter()).get(lab, 0))
        # Flow rules: after typing, the submit-type button is the likely next step.
        if ctx.typed_recently and SUBMIT.search(t.label) and len(t.label.split()) <= 4:
            p *= 3.0
        # On an amount screen the keypad digits are the likely next targets.
        if ctx.amount_screen and KEYPAD.match(t.label):
            p *= 2.0
        # Never let the prior *pull* the user onto a risky control: a payment button
        # must win on gaze evidence alone (it still needs the slider afterwards).
        if t.risky:
            p = min(p, 1.0)
        return min(p, 12.0)

    def push(self, x: float | None, y: float | None) -> None:
        if x is None:
            self._pts.clear()   # a blink or look-away breaks the chain of evidence
        else:
            self._pts.append((x, y))

    def rank(self, targets: list[Target], ctx: Context, radius: float) -> list[Ranked]:
        if not self._pts:
            return []
        px, py = self._pts[-1]
        cand = [t for t in targets if t.distance(px, py) <= radius]
        if not cand:
            return []
        sig = self.sigma_px * math.sqrt(2)
        n = len(self._pts)
        scores = []
        for t in cand:
            # Likelihood of the samples if the user aims at a uniformly random point of
            # the target and gaze adds Gaussian noise of this user's sigma: the noise
            # mass over the box, divided by its area. Dividing by area matters: inside a
            # big card that contains a small link, the link explains the look better.
            # Averaged over the window = how long AND how steadily they've looked; recent
            # samples weigh more so a deliberate saccade wins within ~0.3 s.
            num = den = 0.0
            area = max(t.w, 4.0) * max(t.h, 4.0)
            for i, (x, y) in enumerate(self._pts):
                w = 0.5 + i / n
                mx = 0.5 * (math.erf((t.x + t.w - x) / sig) - math.erf((t.x - x) / sig))
                my = 0.5 * (math.erf((t.y + t.h - y) / sig) - math.erf((t.y - y) / sig))
                num += w * mx * my / area
                den += w
            scores.append(num / den * self.prior(t, ctx))
        z = sum(scores) or 1.0
        out = [Ranked(t, s / z) for t, s in zip(cand, scores)]
        out.sort(key=lambda r: -r.p)
        return out


def pick(ranked: list[Ranked], current: Target | None, switch_margin: float = 0.12) -> Ranked | None:
    """Hysteresis on probability: keep the current target unless another is clearly
    more likely, so the dwell ring doesn't restart every time noise nudges the ranks."""
    if not ranked:
        return None
    if current is not None:
        cur = next((r for r in ranked if r.target.id == current.id), None)
        if cur is not None and ranked[0].p - cur.p < switch_margin:
            return cur
    return ranked[0]
