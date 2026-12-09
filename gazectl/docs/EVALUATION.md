# Evaluation report (independent-style)

This was written to be checked by someone else. Every number below has a script that
reproduces it, and the limits are stated next to it.

## 1. Accuracy against open trackers (offline)

- **Data.** MPIIFaceGaze (15 people, laptop webcam, several days each).
- **Licence limits.** CC BY-NC-SA, used only offline; the data is not in the repo.
- **Protocol.**
  - Calibration: 3×3 dots, 8 frames each, on the day with the most data.
  - Test: the person's other days, with head pose more than 10° from the calibration day
    ("after moving").
  - Error: median, in degrees.
  - Script: `web/tools/benchmark.mjs`.

| method | median error, after moving |
|---|---|
| WebGazer method (from the paper) | 8.47° |
| same, ridge tuned | 6.05° |
| BlazeGaze + affine | 3.12° |
| gazectl face points | 4.31° |
| **gazectl + eye model** | **2.82°** (2.73° with 20 clicks; 2.57° learning in use) |

**Limits:**
- Laptop webcams in daylight only.
- 15 adults, none with eye or motor conditions.
- Tobii PCEye-class hardware is about 1.7°, so this is still about 1.7× worse.

## 2. Usability, simulated (`web/tools/sim.mjs`)

Simulated eyes with measured jitter, offset and saccades. These are not real users.

| task | result |
|---|---|
| Fitts ring, ISO 9241-9 style | snapping gives about 45% more throughput than dwell under the cursor |
| Talk (AAC) | 34 words/min with the boards, 93 with Quick; Yes / No 97% right with 3× worse tracking |
| Fatigue | accidental selections 8.3 → 7.1 per minute; fatigue detected at 13 min; no false alarm |
| Tremor and nystagmus groups | worst group 8 points below the best (90% vs 83% right) |
| Pursuit vs dots calibration | 2.74° vs 2.82°; 24.8 s from start to on |

## 3. Robustness (offline, same data)

The tables are in `desktop/ACCURACY.md`: dark, blur, occlusion, low resolution and head
turn. Glare made no measurable difference (round 15). Low light, one eye covered and a
sideways head are in `docs/IMPROVEMENTS.md` round 10c.

## 4. What was not shown

- No live users and no clinical population.
- No long-term (weeks) use.
- Accuracy for children, or for people with strabismus or ptosis.

These need the study in `docs/study/`.

## 5. Software checks

- Desktop: pytest (120: 119 + the Chrome extension test).
- Web:
  - 22 unit tests;
  - 25 browser tests, including axe WCAG 2.2 AA in four languages.
- Android: gazecore unit tests.
- CI runs on every pull request.
