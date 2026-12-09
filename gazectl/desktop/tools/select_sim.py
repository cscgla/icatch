"""Replay simulator: realistic gaze through the REAL selection pipeline, intent known.

Run:  python -m tools.select_sim [--model iris|cnn] [--phrases N] [--seed S] [--words]

What it measures: false selections per minute (anything selected that the simulated
user did not intend) and seconds per correct selection, typing phrases on the app's
own keyboard. The Controller runs headless (offscreen Qt, fake mouse/keyboard): the
One Euro filter, fixation filter, snapping, dwell, Midas guard, silent recalibration
and keyboard are all the real code. Only the eye tracker is replaced.

Gaze model, built from our bench recordings (tools/gaze_bench.py, 4 sessions):
  * where a look lands = the key's centre + this session's SYSTEMATIC error (an
    affine map fitted to its 16 held-out dots: the gain/offset that recal can learn)
    + a per-look RANDOM error drawn from those dots' leftovers (what nobody can learn)
  * frame-to-frame wobble = a real 5 s stare trace from the same session, mean removed
  * 150 ms saccade from the previous point; the user re-aims after a wrong selection
    by looking at the backspace key, and gives up on a key after 10 s (a "miss")
--model cnn scales the systematic and random errors by 0.67: the ratio of the CNN
model's to the iris model's error on unseen MPIIFaceGaze people (3.3 / 4.9 deg). That
is an approximation - the bench has no CNN output yet.
"""
from __future__ import annotations

import argparse
import os
import sys
import time
import types
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

W, H, FPS = 1536, 864, float(os.environ.get("SIM_FPS", 30))
PHRASES = ["i need water", "please call my wife", "turn off the light", "i am in pain",
           "thank you", "can you help me sit up", "what time is it", "i love you",
           "open the window", "i want to sleep now"]
# Held out from gazectl/predict.py's built-in corpus: measures prediction changes on
# sentences the predictor was not written around (--set heldout).
PHRASE_SET = "train"
# --repeat: every phrase is typed twice and "Insert"ed (predictor.learn), as people who
# type with their eyes repeat themselves; --nolearn turns the learning off to compare.
REPEAT, LEARN = False, True
HELDOUT = ["my back hurts", "can i have some tea", "please turn me over", "i feel sick",
           "where is my phone", "call the nurse please", "i am cold", "can you close the door",
           "i want to go home", "what is for dinner"]


class Pg(types.ModuleType):
    def __init__(self):
        super().__init__("pyautogui"); self.FAILSAFE = True; self.PAUSE = 0

    def __getattr__(self, n):
        if n.startswith("__"):
            raise AttributeError(n)
        return lambda *a, **k: None


def session_models(scale: float):
    """Per bench session: (affine systematic error, random residuals, stare wobble)."""
    from tools.gaze_eval import groups, load, with_hold
    from gazectl.config import data_dir
    out = []
    for p in sorted((data_dir() / "bench").glob("*.npz")):
        d = load(p); pred = with_hold(d)
        T, E = [], []
        for ph in ("val", "move"):
            for (x, y), rows in groups(d, ph):
                m = np.median([pred(d["F"][r]) for r in rows], axis=0)
                T.append((x, y)); E.append(m - (x, y))
        T, E = np.array(T), np.array(E)
        X = np.c_[np.ones(len(T)), T]
        A = np.linalg.lstsq(X, E, rcond=None)[0]            # error = A^T [1, x, y]
        resid = E - X @ A
        st = [r for _, rows in groups(d, "stare") for r in rows]
        S = np.array([pred(d["F"][r]) for r in st]); S -= S.mean(0)
        out.append((A * scale, resid * scale, S))
    return out


class Gaze:
    """Stream of raw predictions the fake calibration hands to the Controller."""

    def __init__(self, sess, rng):
        self.A, self.R, self.S = sess
        self.rng = rng
        self.pos = np.array([W / 2, H / 2]); self.k = 0
        self.aim(self.pos)

    def aim(self, p, same_look: bool = False):
        p = np.asarray(p, float)
        if not same_look:   # a new look gets a new random error; a corrected aim keeps it
            self.rand = self.R[self.rng.integers(len(self.R))]
        err = np.r_[1, p] @ self.A + self.rand
        self.start, self.goal = self.pos.copy(), p + err
        self.t_aim = 0; self.k = self.rng.integers(len(self.S))

    def next(self):
        self.t_aim += 1
        a = min(1.0, self.t_aim / (0.15 * FPS))
        self.pos = self.start + (self.goal - self.start) * a
        self.k = (self.k + 1) % len(self.S)
        return self.pos + self.S[self.k]


def make_controller(gaze: Gaze, model_cnn: bool):
    sys.modules["pyautogui"] = Pg()
    from PyQt6.QtWidgets import QApplication
    app = QApplication.instance() or QApplication([])
    from gazectl import app as appmod
    from gazectl.calibration import Calibration
    appmod.TrackerThread.start = lambda self: None
    appmod.ChromeBridge.start = lambda self: None
    appmod.Speaker.say = lambda self, text, interrupt=False: None
    c = appmod.Controller(app)
    c.W, c.H = W, H
    cal = Calibration(np.zeros(3), np.zeros(3), np.zeros(4), np.ones(4), 0.3, 100.0, 150.0 if model_cnn else 220.0)
    cal.ref_pose = (0.0, 0.0)
    cal.predict = lambda f: tuple(gaze.next())
    c.cal = cal
    from gazectl.recal import OnlineCorrection
    c.recal = OnlineCorrection(W, H)
    return c


def run(model: str, n_phrases: int, seed: int, use_words: bool, tweak=None) -> dict:
    rng = np.random.default_rng(seed)
    sessions = session_models(0.67 if model == "cnn" else 1.0)
    tmp = Path(os.environ.get("TEMP", "/tmp")) / f"gazesim-{os.getpid()}"
    tmp.mkdir(exist_ok=True)
    os.environ["GAZECTL_HOME"] = str(tmp); os.environ["APPDATA"] = str(tmp)
    clock = [1000.0]
    time.monotonic = lambda: clock[0]
    from gazectl.tracker import GazeFeatures
    stats = dict(false=0, correct=0, miss=0, seconds=0.0, chars=0)
    order = list(range(n_phrases)) * (2 if REPEAT else 1)
    for ph_i in order:
        phrase = (HELDOUT if PHRASE_SET == "heldout" else PHRASES)[ph_i % len(PHRASES)]
        gaze = Gaze(sessions[ph_i % len(sessions)], rng)
        c = make_controller(gaze, model == "cnn")
        if tweak:
            tweak(c)
        from gazectl.gestures import Mode
        c.gest.mode = Mode.AWAKE
        c._kb_ai = lambda: None   # no network calls from a stray "AI replies" look
        c.say = lambda *a, **k: None
        c.typed = ""
        c.open_keyboard()
        t0 = clock[0]
        give_up = 0
        # cap: a phrase the user cannot finish in 3 simulated minutes counts as given up
        while c.typed != phrase and give_up < 40 and clock[0] - t0 < 180:
            panel = c.overlay.panel
            if panel is None or panel.title != "Keyboard":
                c.open_keyboard(); continue
            want = phrase[len(c.typed)] if phrase.startswith(c.typed) else None
            onestep = c._kb_onestep() and want not in (None, " ")
            whole = next((t.label for t in panel.targets if t.label == "“" + phrase + "”"), None)
            if whole and phrase.startswith(c.typed.strip()):
                label = whole   # a remembered whole phrase is offered: one look finishes it
            elif onestep:
                # one-step keyboard: groups of the word's letters, then the decoded word
                word = phrase[len(c.typed):].split(" ")[0]
                seq = c._kb_seq
                ok = len(seq) <= len(word) and all(word[i] in g for i, g in enumerate(seq))
                labels = {t.label for t in panel.targets}
                if word in labels:
                    label = word
                elif not ok:
                    label = "⌫"
                elif len(seq) < len(word):
                    from gazectl.app import KEY_GROUPS
                    label = next(" ".join(g.upper()) for g in KEY_GROUPS if word[len(seq)] in g)
                else:
                    label = "Spell…"
            elif want is None:
                label = "⌫"
            elif use_words:
                # take a predicted word if it completes the current word correctly
                cur = c.typed.rsplit(" ", 1)[-1]
                word = phrase[len(c.typed) - len(cur):].split(" ")[0]
                label = word if any(t.label == word for t in panel.targets) and len(word) > len(cur) + 1 else \
                    ("space" if want == " " else want.upper())
            else:
                label = "space" if want == " " else want.upper()
            tgt = next((t for t in panel.targets if t.label == label), None)
            if tgt is None and len(label) == 1:
                # grouped keyboard: look at the group tile with this letter, or Back
                tgt = next((t for t in panel.targets if " " in t.label and label in t.label.split(" ")), None) or                     next((t for t in panel.targets if t.label == "Back"), None)
            if tgt is None:
                give_up += 1; continue
            gaze.aim(tgt.center)
            aim = np.array(tgt.center, float); last_fix = clock[0]
            before = c.typed
            fired = []
            orig = c._select
            c._select = lambda t, orig=orig: (fired.append(t), orig(t))
            start = clock[0]
            while not fired and clock[0] - start < 10.0:
                clock[0] += 1 / FPS
                # live-looking eyes (the FaceGuard locks on perfectly still irises), with
                # a 0.15 s blink every ~4 s
                blink = (clock[0] % 4.0) < 0.15
                c.on_sample(GazeFeatures(clock[0], *rng.normal(0, 0.01, 2), 0, 0, 0.5, 0.5, 0.05 if blink else 0.3))
                # Visual feedback: people see the highlight land on the wrong key and look
                # a bit to the other side to drag it over. Every 0.6 s, if the cursor isn't
                # on the target, shift the aim point by 60% of the visible miss (aim stays
                # within 5% beyond the screen edge - you can't look further than that).
                g = c.overlay.gaze
                if g is not None and clock[0] - last_fix > 0.6 and (c.snapped is None or c.snapped.id != tgt.id):
                    aim = np.clip(aim + 0.6 * (np.array(tgt.center) - np.array(g)), [-0.05 * W, -0.05 * H], [1.05 * W, 1.05 * H])
                    gaze.aim(aim, same_look=True); last_fix = clock[0]
            c._select = orig
            if not fired:
                stats["miss"] += 1; give_up += 1; continue
            if fired[0].id == tgt.id:
                stats["correct"] += 1
            else:
                stats["false"] += 1
                if c.overlay.panel is None or c.overlay.panel.title != "Keyboard":
                    c.typed = before   # Close/Insert/Send by mistake: user reopens, text kept
        if LEARN and c.typed == phrase:
            c.predictor.learn(phrase)   # what Insert / Send do
        stats["seconds"] += clock[0] - t0
        stats["chars"] += len(phrase) if c.typed == phrase else 0
        print(f"  {phrase!r}: typed {c.typed!r} in {clock[0] - t0:.0f}s", file=sys.stderr, flush=True)
    mins = stats["seconds"] / 60
    stats["false_per_min"] = stats["false"] / mins
    stats["s_per_correct"] = stats["seconds"] / max(1, stats["correct"])
    stats["wpm"] = stats["chars"] / 5 / mins
    return stats


def _tweak(c, a) -> None:
    c.S.kb_layout = a.kb
    if os.environ.get("GROUPS"):   # letter groups to compare (tools/group_opt.py)
        from gazectl import app as appmod
        appmod.KEY_GROUPS[:] = os.environ["GROUPS"].split(",")
    for kv in a.opt:
        k, v = kv.split("=", 1)
        if k.isupper():   # a module constant, e.g. predict.MIN_PHRASE_PREFIX=0
            import gazectl.predict as pm
            setattr(pm, k, type(getattr(pm, k))(v)); continue
        setattr(c.S, k, type(getattr(c.S, k))(v))
    # settings read at construction time (dwell spread) are re-applied here
    k = c.S.dwell_spread_k
    c.dwell.spread_px = k * 60.0 if k else None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="iris", choices=["iris", "cnn"])
    ap.add_argument("--phrases", type=int, default=10)
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--words", action="store_true", help="use word predictions when offered")
    ap.add_argument("--kb", default="grid", choices=["grid", "groups", "onestep"])
    ap.add_argument("--set", default="train", choices=["train", "heldout"])
    ap.add_argument("--opt", action="append", default=[], help="Settings override name=value, to compare variants")
    ap.add_argument("--repeat", action="store_true")
    ap.add_argument("--nolearn", action="store_true")
    a = ap.parse_args()
    global PHRASE_SET, REPEAT, LEARN
    REPEAT, LEARN = a.repeat, not a.nolearn
    PHRASE_SET = a.set
    s = run(a.model, a.phrases, a.seed, a.words or a.kb == "onestep", tweak=lambda c: _tweak(c, a))
    print(f"{a.model}{' +words' if a.words else ''} {a.kb}: {s['false_per_min']:.2f} false/min, "
          f"{s['s_per_correct']:.2f} s per correct selection, {s['wpm']:.2f} wpm, "
          f"{s['false']} false / {s['correct']} correct / {s['miss']} timeouts")


if __name__ == "__main__":
    main()
