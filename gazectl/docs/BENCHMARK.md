# Benchmark: the scoreboard

Every accuracy change from now on is scored here, with `web/tools/benchmark.mjs`.

## Results (web SDK methods, 2026-12-09)

| method | same: mean ° | same: median ° | moved: mean ° | moved: median ° | moved: px* | +20 clicks: median ° | +20 clicks: px* | per-person median (moved) | learning in use: median ° | learning in use: px* |
|---|---|---|---|---|---|---|---|---|---|---|
| WebGazer method (eye-patch ridge) | 6.28 | 5.33 | 9.77 | 8.47 | 323 | 8.55 | 326 | 5.61–13.75 | 7.88 | 300 |
| WebGazer method, lambda tuned | 4.65 | 4.03 | 6.79 | 6.05 | 230 | 4.96 | 188 | 4.01–9.20 | 3.71 | 141 |
| BlazeGaze output + affine (WebEyeTrack-style) | 4.14 | 3.49 | 3.63 | 3.12 | 118 | 3.01 | 114 | 2.18–5.25 | 2.87 | 109 |
| gazectl, face points only | 4.64 | 4.12 | 4.86 | 4.31 | 163 | 4.35 | 165 | 3.61–5.35 | 3.80 | 144 |
| gazectl, + eye model | 3.48 | 2.97 | 3.26 | 2.82 | 107 | 2.73 | 103 | 2.00–4.07 | 2.57 | 97 |

Notes on the table:
- **px\***: median error on a 24" 1920×1080 screen at 60 cm.
- 15 people (MPIIFaceGaze p00–p14), 33,530 "moved" frames per method. Every method is
  scored on exactly the same frames.
- **same**: the rest of the calibration session.
- **moved**: every other day, i.e. the person sat down again, with different light and
  head position. This is how the "error after head movement" is measured (see Limits).
- **+20 clicks**: on each other day, the first 20 frames are used as confirmed clicks,
  then the rest of that day is scored.
- **learning in use**: each frame of the other days is predicted from all the clicks
  before it (refit every 5), as in daily use; scored from the 21st frame on.

### Calibration time

| method | calibration |
|---|---|
| gazectl web | 12 dots: 1.5 s intro + 12 × (0.5 s settle + 0.9 s sampling) = **18.3 s** (from the code); clicks afterwards are free |
| WebGazer | paced by the user's clicks (its demo uses 9 points × 5 clicks); not timed here |
| Benchmark protocol (all methods) | 9 dots × 8 frames |

## Method

**Data**
- MPIIFaceGaze, downloaded from the official MPI-INF page.
- It is CC BY-NC-SA, so it is kept outside the repo and is not in any build.

**Face points**
- MediaPipe Face Landmarker, the same model the SDK runs, computed once per frame by
  `desktop/tools/dataset_extract.py`.
- Every method gets the same face points.

**Calibration (identical for every method)**
- 3×3 dots; for each dot, the 8 frames nearest it within 12% of the screen diagonal.
- Taken from the day with the most data.

**Error**
- The angle between the predicted and the true on-screen point, seen from the eye
  (the dataset's 3D eye position and screen size).
- Per frame, with no smoothing for any method.

**Seeds**
- There are no random numbers, so reruns give exactly the same table.

**Run it**
```
desktop> python -m tools.export_web_eval <cache>
desktop> python -m tools.export_bench_patches <cache> <MPIIFaceGaze dir>
web>     node tools/benchmark.mjs <cache>/web --md
```

**The methods**
- **WebGazer method**: the published algorithm (Papoutsaki et al., IJCAI 2016):
  - each eye patch is converted to 10×6 grayscale and histogram-equalised;
  - a ridge regression per screen axis, λ = 1e-5;
  - clicks are added to the training data.
  - WebGazer's code is **not** used. Since 3.x it is GPL-3.0, and this project takes no
    GPL code. The method is reimplemented from the paper.
  - Its eye boxes come from MediaPipe's eye contours, and there is no Kalman filter.
    Real WebGazer may therefore score differently.
  - The "λ tuned" row picks λ by leave-one-dot-out on the calibration frames only. The
    published λ overfits 72 frames of 120 numbers.
- **BlazeGaze output + affine (WebEyeTrack-style)**:
  - WebEyeTrack's eye model (MIT), alone: its 2-number output, mapped to the screen per
    person.
  - Its meta-learned few-shot adaptation is not reproduced.
- **gazectl**: the SDK's own `Calibration`, `OnlineCorrection` and `PersonalHead`
  (`web/src/core.js`):
  - "face points only" is model `axis+lu`;
  - "+ eye model" is `geo+cnn+lu` plus learning from clicks.

## Limits
- **GazeCapture is not included.** Its download needs a registered account; making one
  is the owner's call.
- **Head movement:** the dataset has no continuous 5-minute head-movement recording. The
  "moved" column (other days) is the closest stand-in and is stricter than 5 minutes.
- **Screen and distance:** these are laptop recordings at about 50–60 cm. The "px" column
  converts degrees to a 24" desktop screen at 60 cm.
- **Live use:** not tested with live users (per the project rules: offline measurement
  only).

## Prompt 6: beating the best open tracker by 20%

The target was the best open method in the table: BlazeGaze alone, 3.12° after moving.
Beating it by 20% means ≤ 2.50°. Each try was scored here; only wins are kept.

| try | after moving, median | learning in use | kept? |
|---|---|---|---|
| gazectl now | 2.82° (−9.6% vs BlazeGaze) | 2.57° (−10.5% vs 2.87°) | — |
| Gaussian-process correction of the residuals, in screen space (length-scale by leave-one-dot-out) | 3.04° | — | no: worse |
| The same, over the eye model's hidden layer | 2.86° | — | no |
| Averaging with BlazeGaze-affine (w 0.25 / 0.4) | 2.79° / 2.80° | — | no: 1%, not worth the extra model |
| More clicks in the fixed protocol (50 / 100 / 200) | 2.75 / 2.88 / 3.02° | — | no (the later test frames drift further) |
| Learner settings (window 40–150, half-life 20–60, ridge 30–300), tuned on p00–p09 | — | 2.40–2.43° on p00–p09 (flat) | no change |

**Not reached:** gazectl is about 10% better than the best open method, not 20%.

**Not tried, and why:**
- **Fine-tuning the eye model:** every gaze dataset we can get (MPIIFaceGaze, GazeCapture,
  ETH-XGaze) and UnityEyes are non-commercial. Weights trained on them can't ship
  under the project's rules. A licence-clean dataset would have to be recorded with
  consent; the usability study protocol (prompt 12) could include that.
- **Temporal models (fixation-aware Kalman):** MPIIFaceGaze frames are seconds apart, so
  a temporal filter can't be scored offline. The live pipeline already has median +
  fixation smoothing.
- **Head-pose normalisation by warping:** the eye model's input is already a
  homography-normalised eye strip, and the calibration uses head pose (`geo`).
