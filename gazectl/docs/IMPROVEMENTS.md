# Improvement round: 20 items (Dec 2026)

Each item was measured offline before being kept. Nothing here was live-tested.
- Typing: `tools/select_sim.py --model cnn --kb onestep --set heldout`, 12 seeds × 10 held-out phrases.
- Link clicking: `tools/zoom_sim.py --model cnn`, seeds 1–3.
An item is **kept** only if it measured better; otherwise it is **dropped**, with its numbers.

| # | Item | Result | Numbers |
|---|---|---|---|
| 1 | Smart dwell cancel: the ring restarts if the gaze strays more than 1.5 × jitter from where it rested | **kept** | false selections 1.70 → 1.06 /min, 4.07 → 4.40 wpm (12 seeds); k = 1.0 cost speed (4.02 wpm), k = 2.0 was worse than off; link clicking unchanged (seeds 1–3 identical) |
