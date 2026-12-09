"""Offline next-word / word-completion prediction for the gaze keyboard.

Each saved keystroke saves ~1.2 s of dwell, so even a crude predictor pays for itself.
We combine a built-in list of common (and care-setting) words with a personal
history that learns the user's own words (names of family, medications, Singlish
particles) and ranks them above generic English after a couple of uses.
LLM-written full replies live in ai_tiles.py; this module is the instant, offline part.
"""
from __future__ import annotations

import json
import re
from collections import Counter

from .config import data_dir

BASE = """i you the a to and is it in of my me for that what please can not yes no
on have be do with this are was at so we he she they your will just like get go
want need help water pain nurse doctor call toilet hungry thirsty cold hot tired
sleep bed turn pillow medicine thank thanks love okay ok sorry hurt head back leg
arm chest breathe breathing now later today tomorrow morning night home family
mum dad son daughter wife husband friend phone tv music light open close window
door more less little bit time how when where why who could would should feel
feeling good bad better worse very much come here there up down left right lah
already eat drink food rice tea coffee wash hair face teeth glasses read watch""".split()
# Starter sentences: seed which word usually follows which (bigrams) before the user has
# typed anything. Everyday and care-setting talk, written for gazectl. Tools/select_sim.py
# measures this on HELDOUT sentences that are NOT in this list: CNN model, 6 seeds,
# 2.54 -> 3.40 words/min, false selections 34 -> 37. A ~400-word extra vocabulary on
# top added nothing (3.35) and more timeouts, so it was dropped.
CORPUS = """i need help
i need the toilet
i need to go to the toilet
i need to sleep
i need some water please
i am hungry
i am thirsty
i am tired
i am hot
i am in pain
i am okay
i am feeling better
i feel tired
i feel better today
i feel pain in my chest
it hurts here
my head hurts
my leg hurts
my stomach hurts
please help me
please come here
please turn on the light
please turn off the tv
please turn the fan on
please open the door
please close the window
please call my son
please call my daughter
please call the doctor
please give me my glasses
please give me some water
can you help me
can you call my family
can you turn on the tv
can you open the window
can you get the nurse
can you move my pillow
can i have a drink
can i have some water
can i go outside
what time is it
what day is it today
where is my phone
where are my glasses
when is the doctor coming
when can i go home
who is coming today
thank you very much
thank you for your help
i love you
i want to go outside
i want to watch tv
i want to listen to music
i want to talk to you
i want to sit up
i want to lie down
turn me on my side
i would like some tea
i would like to rest
yes please
no thank you
not now
maybe later
see you tomorrow
good morning
good night""".splitlines()


PRIOR_BIGRAM = 2.0

# Extra words for one-step group typing (decode()) only: there a word must be in the
# vocabulary to be typed in one look per letter. They are not offered as predictions
# (as predictions they measured no better, see CORPUS). Written for gazectl.
DECODE_EXTRA = """about all an as but by from if or out one some there their them then than
these those our us his her him its been being had has did does done am were
know think see look take make say said tell told give put keep let try ask
use find show talk wait stop start move sit stand lie walk rest stay over
again also only still too well really maybe sure fine nice great alright
something nothing anything everything someone anyone everyone thing things
day week month year hour minute soon late early before after while
next last first new old big small long short warm cool wet dry clean dirty
hand foot feet neck shoulder stomach tummy throat eye eyes ear nose mouth
sick ill dizzy itchy sore weak tight numb pressure blood fever cough hurts
dinner lunch breakfast snack soup bread milk juice sugar salt fruit cake
blanket sheet towel clothes shirt shoes socks shower bath bathroom room
chair wheelchair car outside inside garden fan aircon heater
carer visitor brother sister grandma grandpa baby children kids name friends people
happy sad angry scared worried bored lonely upset calm comfortable
yesterday tonight weekend money pay card shop buy send message email text news
game movie radio volume louder quieter switch charge charger battery""".split()


# Characters typed before whole remembered phrases are offered. 0 (from the first look)
# was mixed in tools/select_sim.py: +6% wpm on new sentences, -11% on repeated ones,
# because two phrase tiles at an empty keyboard push out word predictions.
MIN_PHRASE_PREFIX = 2
# Weight of each earlier use of a word (USER_W) and word pair (USER_BIGRAM_W). Was
# 2.0 / 5.0: a handful of sent messages then outranked the built-in words and made new
# sentences SLOWER than with no learning at all (3.24 vs 4.39 wpm). At 0.3 / 2.0 new
# sentences type at 4.39 wpm and repeated ones at 6.78 (was 4.37); docs/IMPROVEMENTS.md #5.
USER_W, USER_BIGRAM_W = 0.3, 2.0


class Predictor:
    def __init__(self) -> None:
        self.path = data_dir() / "words.json"
        self.user: Counter[str] = Counter()
        self.phrases: Counter[str] = Counter()   # whole messages the user has sent before
        self.bigram: dict[str, Counter[str]] = {}
        if self.path.exists():
            d = json.loads(self.path.read_text(encoding="utf-8"))
            self.user = Counter(d.get("user", {}))
            self.bigram = {k: Counter(v) for k, v in d.get("bigram", {}).items()}
            self.phrases = Counter(d.get("phrases", {}))
        # Base words get a descending prior so "i" outranks "teeth" until the user says otherwise.
        self.base = {w: (len(BASE) - i) / len(BASE) for i, w in enumerate(BASE)}
        self.prior_bigram: dict[str, Counter[str]] = {}
        for line in CORPUS:
            ws = line.split()
            self.base.update({w: self.base.get(w, 0.05) for w in ws})
            for a, b in zip(ws, ws[1:]):
                self.prior_bigram.setdefault(a, Counter())[b] += 1

    def suggest(self, text: str, n: int = 4) -> list[str]:
        words = re.findall(r"[\w']+", text.lower())
        partial = "" if text.endswith(" ") or not text else (words[-1] if words else "")
        prev = words[-2] if partial and len(words) > 1 else (words[-1] if words and not partial else "")
        scores: Counter[str] = Counter()
        for w, s in self.base.items():
            scores[w] += s
        for w, c in self.user.items():
            scores[w] += USER_W * c          # personal words dominate quickly
        for w, c in self.bigram.get(prev, {}).items():
            scores[w] += USER_BIGRAM_W * c          # and what usually follows the previous word, even more
        pb = self.prior_bigram.get(prev, {})
        tot = sum(pb.values())
        for w, c in pb.items():
            scores[w] += PRIOR_BIGRAM * c / tot   # built-in: below anything the user has typed twice
        cands = [w for w, _ in scores.most_common() if w.startswith(partial) and w != partial]
        return cands[:n]

    def decode(self, text: str, seq: list[str], n: int = 4) -> list[str]:
        """One-step group typing: words whose first len(seq) letters fall in the chosen
        letter groups, most likely first (same scores as suggest(), so context and the
        user's own words count). Whole-length matches come before longer completions."""
        words = re.findall(r"[\w']+", text.lower())
        prev = words[-1] if words and (not text or text.endswith(" ")) else ""
        k = len(seq)
        score = self._scores(prev)
        for w in DECODE_EXTRA:
            score.setdefault(w, 0.01)
        fit = [w for w in score if len(w) >= k and all(w[i] in seq[i] for i in range(k))]
        fit.sort(key=lambda w: (len(w) != k, -score[w]))
        return fit[:n]

    def _scores(self, prev: str) -> dict[str, float]:
        scores: Counter[str] = Counter()
        for w, s in self.base.items():
            scores[w] += s
        for w, c in self.user.items():
            scores[w] += USER_W * c
        for w, c in self.bigram.get(prev, {}).items():
            scores[w] += USER_BIGRAM_W * c
        pb = self.prior_bigram.get(prev, {})
        tot = sum(pb.values())
        for w, c in pb.items():
            scores[w] += PRIOR_BIGRAM * c / tot
        return dict(scores)

    def vocabulary(self) -> set[str]:
        return set(self.base) | set(self.user)

    def suggest_phrases(self, text: str, n: int = 2) -> list[str]:
        """Whole earlier messages that start with what's typed so far. People who type
        with their eyes repeat themselves a lot ("Can you turn me over please"), and one
        look at a whole phrase replaces 20-30 letter dwells."""
        pre = text.strip().lower()
        if len(pre) < MIN_PHRASE_PREFIX:
            return []
        hits = [p for p, _ in self.phrases.most_common() if p.lower().startswith(pre) and p.lower() != pre]
        return hits[:n]

    def learn(self, sentence: str) -> None:
        if 1 < len(sentence.strip()) <= 120:
            self.phrases[sentence.strip()] += 1
        words = re.findall(r"[\w']+", sentence.lower())
        self.user.update(words)
        for a, b in zip(words, words[1:]):
            self.bigram.setdefault(a, Counter())[b] += 1
        self.path.write_text(json.dumps({"user": self.user, "bigram": self.bigram,
                                               "phrases": dict(self.phrases.most_common(300))}), encoding="utf-8")
