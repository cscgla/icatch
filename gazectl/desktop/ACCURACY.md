# How accurate is gazectl? (Dec 2026)

All numbers below come from tools in `desktop/tools/` and can be re-run.

## Data

* **Our bench recordings**: 4 sessions, one person, laptop webcam at 640x480, 1536x864 screen (`gaze_bench.py`, `gaze_eval.py`, `gaze_diag.py`).
* **MPIIFaceGaze** (Zhang et al. 2017; CC BY-NC-SA 4.0, research use only, so it was not redistributed and not committed). 15 people using their own laptops over days to months, 37,667 webcam frames at 1280x720 (`dataset_extract.py`, `dataset_eval.py`).
  * Protocol: calibrate once from that person's 9 dots on one day, then test on all their other days, with no recalibration. That counts as "after moving", because posture, lighting and head position all change between days.
  * BlazeGaze (the CNN) was trained on p00 to p09 and validated on p10 to p12. **Only p13 and p14 are a fair test of it.**
* Not available without registration, so not used: ETH-XGaze, GazeCapture, Gaze360, EYEDIAP.

## Results (tools/accuracy_report.py, Dec 2026)

Re-run with `python -m tools.accuracy_report <cache> --images <MPIIFaceGaze> --out accuracy_report.csv`
(the full numbers are in `accuracy_report.csv`). Accuracy is the angle between where the
person looked and where gazectl put the cursor, after a 3x4-dot calibration.

* **Conditions.** "Same day" means test frames from the calibration day. "Later days" means the person's other days with no recalibration, which is the realistic case. "+ recal" adds silent recalibration from selections. "Head moved" means frames whose head pose is more than 10° from that person's median. "Dim" means frames with mean face brightness under 60. Blur, dark, occlude and lowres are synthetic perturbations of the same frames.
* **Precision.** It is measured on our 4 bench recordings (one person staring at dots). RMS sample-to-sample is the frame-to-frame shake. SD is the spread around the mean, which includes slow drift.
* **Caveat.** These rows pool all 15 MPIIFaceGaze people. BlazeGaze (the CNN in the eye model) was trained on p00 to p09, so its rows are a little optimistic. On the two people it never saw (p13 and p14), the fair figure is 3.3° on later days (round 4).

| Method | Condition | Mean | Median | P95 | Median cm | P95 cm |
|---|---|---|---|---|---|---|
| iris model (axis+lu) | same day | 5.1 deg | 4.5 deg | 11.4 deg | 3.8 | 9.7 |
| iris model (axis+lu) | later days | 5.2 deg | 4.5 deg | 11.3 deg | 3.9 | 9.7 |
| iris model (axis+lu) | later days + recal | 5.1 deg | 4.4 deg | 11.1 deg | 3.8 | 9.4 |
| iris model (axis+lu) | head moved | 6.9 deg | 6.1 deg | 15.0 deg | 5.4 | 13.0 |
| iris model (axis+lu) | dim | 5.5 deg | 5.0 deg | 11.6 deg | 4.5 | 10.7 |
| iris model (axis+lu) | blur | 5.4 deg | 5.0 deg | 11.3 deg | 4.2 | 9.9 |
| iris model (axis+lu) | dark | 5.4 deg | 4.8 deg | 11.2 deg | 4.3 | 9.8 |
| iris model (axis+lu) | occlude | 6.2 deg | 5.7 deg | 13.0 deg | 4.9 | 11.7 |
| iris model (axis+lu) | lowres | 5.6 deg | 5.1 deg | 11.5 deg | 4.4 | 10.3 |
| iris model (axis+lu) | face not found (%) | 0.28 | | | | |
| eye model, default (geo+cnn+lu) | same day | 3.8 deg | 3.1 deg | 8.6 deg | 2.6 | 8.1 |
| eye model, default (geo+cnn+lu) | later days | 3.4 deg | 2.9 deg | 7.6 deg | 2.5 | 6.9 |
| eye model, default (geo+cnn+lu) | later days + recal | 3.4 deg | 2.9 deg | 7.7 deg | 2.4 | 7.0 |
| eye model, default (geo+cnn+lu) | head moved | 4.4 deg | 3.7 deg | 9.6 deg | 3.3 | 8.6 |
| eye model, default (geo+cnn+lu) | dim | 4.0 deg | 3.5 deg | 9.0 deg | 3.2 | 8.3 |
| eye model, default (geo+cnn+lu) | blur | 4.4 deg | 4.0 deg | 9.1 deg | 3.4 | 8.6 |
| eye model, default (geo+cnn+lu) | dark | 4.3 deg | 3.9 deg | 9.0 deg | 3.3 | 8.2 |
| eye model, default (geo+cnn+lu) | occlude | 5.2 deg | 4.6 deg | 11.3 deg | 3.9 | 10.3 |
| eye model, default (geo+cnn+lu) | lowres | 4.7 deg | 4.3 deg | 9.5 deg | 3.6 | 8.9 |
| eye model, default (geo+cnn+lu) | face not found (%) | 0.28 | | | | |
| iris model (axis+lu), bench stares | precision, raw | RMS sample-to-sample 93 px (3.69 deg) | SD 105 px (4.22 deg) | | | |
| iris model (axis+lu), bench stares | precision, smoothed (One Euro only) | RMS sample-to-sample 50 px (2.00 deg) | SD 95 px (3.83 deg) | | | |
| iris model (axis+lu), bench stares | precision, smoothed (median 5 + One Euro, app default) | RMS sample-to-sample 25 px (1.00 deg) | SD 84 px (3.41 deg) | | | |

### What this round changed

| tried | result | kept? |
|---|---|---|
| **5-frame median before One Euro** (`filters.Median2D`) | frame-to-frame shake 50 → 25 px (2.0° → 1.0°); spread 95 → 84 px. Through the fixation filter, the cursor moves 4.2 → 2.6 times/s while staring, and the dwell ring runs 94% of the time instead of 91%. Cost: +0.07 s to settle on a new target (0.26 → 0.33 s median) | **yes** |
| 9-frame median | shake 11 px, but +0.13 s to settle | no: too laggy |
| stronger One Euro alone (0.5 Hz / 0.003) | shake 22 px but slower than the median and still lets single-frame spikes through | no |
| blink-adjacent frame rejection (±2 frames around eye-closed frames) | no measurable change: the eye-openness gate already drops those frames | no |
| richer eye-model features (+ iris offsets and pose, or CNN + pose only) | later days 2.9° → 3.1° median: worse | no |

### Training (Dec 2026, tools/train_gaze_head.py)

Protocol: leave-subjects-out (3 folds of 5 people; nobody is tested on their own training data). The trained heads replace BlazeGaze's output in the per-user calibration, and the usual later-days test is run. "Unseen" means p13 and p14, the only people the original BlazeGaze was never trained on.

| tried | later days, median (mean / P95) | kept? |
|---|---|---|
| original BlazeGaze output | all 15: 3.0° (3.5 / 7.8); unseen: 3.2° (3.6 / 7.4) | baseline |
| ridge head on the 512-d eye embedding, retrained across people | all 15: 3.6° (4.2 / 9.3); unseen: 3.6° | no |
| MLP head on the embedding, feature-noise augmentation | all 15: 3.7° (4.3 / 9.6); unseen: 3.5° | no |
| fine-tune BlazeGaze's 3 dense layers from its MIT weights (L2-SP, feature-noise augmentation, 5–15 epochs) | all 15: 3.6° (4.2 / 9.4); unseen: 3.4° (3.8 / 8.1). The original weights were already trained on this dataset, and 10 people per fold is too little to beat them | no |
| **per-user personal head** (`personal.py`): ridge on the 16-d last hidden layer, trained on this user's calibration frames plus confirmed picks, on top of recal | strength picked on p00–p09; on held-out p10–p14 with 20 picks: mean 4.15 → 4.04°, median 3.69 → 3.58°, P95 8.79 → 8.18°; better for 13 of 15 people | **yes** |

With only 5 picks, recal alone made things worse than no picks at all (3.57 → 3.87° mean), because a gain and offset fitted to 5 points overshoots. With the personal head, 5 picks give 3.52°. The personal head switches on at 5 picks and changes nothing before that (0 picks: 3.57 → 3.59°).

Accuracy (mean, median and P95) is unchanged by this round. The median filter acts on the cursor's shake, not its bias. The remaining error is a person-specific offset that drifts as the head moves (head moved: 3.7° median vs 2.9°).

### Clicking speed (Dec 2026, tools/zoom_sim.py, eye model, 120 trials)

Mean of seeds 1–3 with everything below kept: 18-px links **88% right, 2.3% wrong, 11.4 s per click**. Seed 3 alone gives 80% / 6%: the simulator's variation between seeds is large.

| change | before → after | kept? |
|---|---|---|
| zoom centred on the intent-weighted mean of the likely targets, for users whose gaze error is ≤180 px | 18 px links: 85 → 92% right (seed 1), 71 → 92% (seed 2); 11.7 → 10.9 s and 15.7 → 10.6 s per click; wrong clicks 2–3% → 0–1%. With the iris model it hurt (62 → 45%), so it stays off above 180 px | **yes** |
| direct click without the zoom when the target is ≥80% likely and at least half the gaze error in size | 96 px buttons: 4.9 → 4.1 s per click, wrong 0% both; 64 px buttons and links unchanged | **yes** |
| the same with a ≥90% bar | skipped almost no zooms | no |
| shorter dwell (×0.4 / 0.6 / 0.8) on a link whose dwell only opens the zoom | worse on 2 of 3 seeds: e.g. seed 1 92 → 71–79% right, wrong 0 → 4–11% | no |
| the same with targets ≥0.3x the error | 64 px buttons: wrong clicks 1 → 2% | no |

### Typing speed (Dec 2026, tools/select_sim.py --set heldout, eye model, grouped keyboard, 6 seeds)

| change | words/min | false selections (6 runs) | kept? |
|---|---|---|---|
| before | 2.54 | 34 | |
| built-in starter sentences, so word pairs are predicted from the first use (`predict.CORPUS`) | **3.40** | 37 | **yes** |
| + ~400 extra everyday words | 3.35 | 39, more timeouts | no |
| extra words only | 2.69 | 33 | no |

| **one-step group typing** (one look per letter; the word is decoded from the group sequence, `predict.decode`; now the default) | **4.30** (from 3.28 two-step, same runs) | 72 (from 35; about 1.5 vs 0.8 per min, each costs one ⌫); timeouts 45 → 2 | **yes** |
| the same without the slower dwell on groups that fit no known word | 3.76 | 151 | no |

The test sentences (`HELDOUT`) are not in the starter corpus.

### Head movement: one-dot re-aim (Dec 2026, MPIIFaceGaze later days, eye model)

| on each later day | all frames: mean / median / P95 | head >10° off: mean / median / P95 | kept? |
|---|---|---|---|
| nothing | 3.45 / 2.96 / 7.67° | 4.42 / 3.75 / 9.57° | |
| one centre dot, full offset | 3.33 / 2.87 / 7.38° | 4.36 / 3.72 / 9.25° | no |
| **one centre dot, half offset** (auto, after a lasting 10° pose change) | **3.20 / 2.75 / 7.09°** | **4.24 / 3.63 / 9.01°** | **yes** |
| five dots (~10 s) | 3.11 / 2.67 / 6.89° | 4.15 / 3.51 / 8.98° | no: much slower for a little more |

### AI suggested replies (Dec 2026, tools/reply_eval.py, claude_cli backend, 40 calls in total)

20 incoming messages (from a nurse, family or a pharmacy), each labelled before the run with the one answer the person most likely wants. A message counts as matched if one of the 4 suggestions contains it.

| prompt | matched | kept? |
|---|---|---|
| before ("varied: yes / no / question / longer") | 18/20; 17/19 on the 19 used for the comparison | |
| **after** (one reply per offered choice, a clear yes and no, a concrete request when help is offered, a warm one) | **19/19** | **yes** |

Caveats:
- The sample is small and the keyword match is crude. One miss was "Not yet, maybe in 30 minutes", which does mean "later".
- The run used about 550k input tokens (mostly the CLI's own cached context) and about 8k output tokens. The CLI reported about $0.71 for the last 34 calls; the cost of the first 6 was not captured.

### Android: eye model + personal head (Dec 2026)

- **Personal head on the iris model.** Android calibrates on the iris-only features, so the personal head was re-measured on that base (MPIIFaceGaze, later days):

  | picks | mean | median | P95 |
  |---|---|---|---|
  | 0 | 5.57 → 5.26° | 4.92 → 4.54° | 12.0 → 11.4° |
  | 20 | 5.66 → 5.05° | | 11.9 → 10.8° |

  Ridge 100 was best (300: 5.10, 1000: 5.22). Unlike on the desktop eye model, it already helps with no picks, so it starts right after calibration.
- **Port check.** The same p14 image was run on the emulator (debug self-test) and on the desktop. gaze_output was (−0.332, 0.174) vs (−0.323, 0.152), and the 16 hidden values agree within about 0.03.
- **Speed.** 113 ms per run on the x86 emulator, where the ARM code is translated, so the model runs at most 25% of the time. A real phone was not measured.
- **APK size.** The debug APK grew 113.8 → 164.6 MB, nearly all of it ONNX Runtime's native libraries.
- **Bug fixed during the check.** A phone or emulator with no front camera used to crash-loop the service. It now shows a notice.

### Robustness (round 4, p10 to p14, 500 frames each, later days)

| condition | iris model | CNN model | face not found |
|---|---|---|---|
| clean | 5.1 | 3.8 | 0.7% |
| head turned 10-20° | 7.2 | 3.7 | - |
| head turned ≥20° | 14.6 | 6.8 | - |
| 10% of face occluded | 5.9 | 4.6 | 3.0% (p12: 14%) |

## Comparison

* Tobii PCEye 5: under 18 mm, about 1.7°. We are about **2x worse** even with the CNN.
* L2CS-Net: 3.92° on MPIIGaze, measured across people with no calibration. We get 3.3° with a 9-dot calibration.
* iTracker: 1.3 to 2.5 cm on phones and tablets at 20 to 40 cm. We get about 2.7 cm at laptop distance.

## Hit rates per frame (p13/p14, later days, before fixation averaging and snapping)

| target | iris model | CNN model |
|---|---|---|
| 10 x 7 cm tile | 56% | 79% |
| 7 x 5 cm menu tile | 38% | 59% |
| 4.9 x 3.5 cm keyboard key | 21% | 41% |
| 2 x 0.8 cm web link | 2% | 5% |

Vertical error is larger than horizontal: 1.7 vs 1.4 cm median with the CNN.

## Round 5 changes (Dec 2026)

Measured with two new replay simulators that drive the real selection pipeline with
gaze traces from our bench recordings (`tools/select_sim.py` types 8 phrases on the
app keyboard; `tools/zoom_sim.py` clicks links 18 px tall), and on MPIIFaceGaze.
"CNN" in the simulators means the bench errors scaled to the CNN model's measured
error ratio (0.67); the bench recordings have no CNN output of their own.

| Change | Measure | Before | After |
|---|---|---|---|
| Letter priors + second backspace in the prediction row | keyboard false selections/min, CNN / iris | 12.5 / 15.8 | 4.5 / 6.0 |
| same | seconds per correct selection, CNN | 12.4 | 7.3 |
| Zoom view 3x instead of 2.3x | links clicked right, CNN / iris | 68% / 28% | 87% / 40% |
| same | wrong link clicked, CNN | 28% | 12% |
| Upper-eyelid height as a y feature | vertical error after moving, iris model / CNN model | 2.97 / 1.65 cm | 2.47 / 1.56 cm |
| same | overall error after moving, iris model | 5.2 deg | 4.6 deg |

Tried and dropped (numbers got worse): undoing the calibration's vertical shrinkage
(MPIIFaceGaze 5.2 -> 6.4 deg), lower-eyelid feature (no gain over the upper lid alone),
bigger minimum zoom tiles (87% -> 75%), triggering the zoom earlier (no change),
adaptive keyboard dwell down to 0.8 s (CNN: 4.5 -> 5.5 false selections/min, 1.27 -> 1.02 wpm).

Still weak: typing is slow (about 1 word per minute in simulation with the CNN error
level); with the iris-only error level some phrases cannot be finished because the
bottom keyboard rows are hard to reach. The simulators use one person's 4 recordings.

### Zoom-then-pick by default (after the round-4 live test)

Every look at a web/app target with others nearby now opens the zoom view, and in a
dense area a second zoom (2x more) comes before any click. `tools/zoom_sim.py`, links
18 px tall: wrong link clicked 10% -> 2% (CNN) and 47% -> 3% (iris); right link 87% ->
83% (CNN) and 40% -> 58% (iris); seconds per right click 8.0 -> 12.4 (CNN). Slower,
but a wrong click is the expensive mistake.

### After the round-5 live test

Live: calibration came out at cv 323 px (vs 175 in round 4), and the head-turn pause
blocked selection for minutes (head 25-33 deg from the calibration pose). Offline fixes:
- 12 calibration dots (3 columns x 4 rows): MPIIFaceGaze after moving 3.0 -> 2.9 deg,
  vertical 1.56 -> 1.49 cm (CNN model); 4.6 -> 4.5 deg (iris model). 4x4 was no better.
- The head-turn reference now follows a lasting posture (20 s time constant), so the
  pause can no longer become a lockout.
