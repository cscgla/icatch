"""Search letter groups for the one-step keyboard (docs/IMPROVEMENTS.md #7).

Cost of a layout = over every word of the built-in corpus (gazectl/predict.py CORPUS,
NOT the simulator's held-out phrases), how many other words the decoder ranks above it
once all its groups are chosen; each of those is an extra look or a Spell... detour.
Hill-climbs by swapping two letters between groups, from the current layout, so the
group sizes stay the same. The winner must then also win in tools/select_sim.py.

Run:  python -m tools.group_opt [--iters 4000] [--seed 0]
"""
from __future__ import annotations

import argparse
import os
import random
import sys
import tempfile

os.environ.setdefault("GAZECTL_HOME", tempfile.mkdtemp())


def cost(groups: list[str], pred, texts: list[tuple[str, str]]) -> float:
    gi = {c: g for g in groups for c in g}
    bad = 0
    for prev, w in texts:
        if any(ch not in gi for ch in w):
            continue
        got = pred.decode(prev, [gi[ch] for ch in w], 8)
        bad += got.index(w) if w in got else 8
    return bad / len(texts)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--iters", type=int, default=3000)
    ap.add_argument("--seed", type=int, default=0)
    a = ap.parse_args()
    from gazectl.app import KEY_GROUPS
    from gazectl.predict import CORPUS, Predictor
    pred = Predictor()
    texts = []
    for line in CORPUS:
        ws = line.split()
        texts += [((" ".join(ws[:i]) + " ") if i else "", w) for i, w in enumerate(ws)]
    rng = random.Random(a.seed)
    cur = list(KEY_GROUPS)
    best_c = cost(cur, pred, texts)
    print(f"start {cur} cost {best_c:.3f}", flush=True)
    for it in range(a.iters):
        g1, g2 = rng.sample(range(5), 2)   # the last group (z ' ?) stays put
        i, j = rng.randrange(len(cur[g1])), rng.randrange(len(cur[g2]))
        new = list(cur)
        a1, a2 = new[g1][i], new[g2][j]
        new[g1] = new[g1][:i] + a2 + new[g1][i + 1:]
        new[g2] = new[g2][:j] + a1 + new[g2][j + 1:]
        c = cost(new, pred, texts)
        if c <= best_c:
            cur, best_c = new, c
            if it % 50 == 0:
                print(f"{it} {cur} {best_c:.3f}", file=sys.stderr, flush=True)
    print(f"best {[''.join(sorted(g)) for g in cur]} cost {best_c:.3f}")


if __name__ == "__main__":
    main()
