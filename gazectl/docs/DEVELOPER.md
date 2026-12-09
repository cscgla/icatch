# gazectl developer guide

## Architecture (desktop)

```
camera ─► tracker.py ─► calibration.py ─► recal.py ─► filters/fixation ─► snapping/intent ─► zoom / dwell / FaceClick ─► actions
         MediaPipe 478     per-user ridge     silent        One Euro +        nearest tile /       zoom.py, snapping.DwellSelector,   pyautogui,
         landmarks, head   map, 12 dots,      recalibration fixation gate     posterior over       gestures.FaceClick                 Chrome bridge,
         pose, blendshapes cross-validated    from picks                      targets (intent.py)                                     UI Automation
         + BlazeGaze CNN
```

| Module | What it does |
|---|---|
| `app.py` | `Controller`: wires everything; all panels (menu, keyboard, zoom, picker, payment slider); calibration flow; tray; `main()` (`--mouse`, `--selftest`, single instance) |
| `tracker.py` | Camera + MediaPipe FaceLandmarker (VIDEO mode, 2 faces, blendshapes). `GazeFeatures.vector()` = 12 numbers: iris h/v, yaw, pitch, nose x/y, head ray hx/hy, distance, CNN x/y, upper-lid height |
| `appearance.py` | BlazeGaze eye-appearance CNN (WebEyeTrack, MIT) on onnxruntime, 1 thread |
| `calibration.py` | Linear, per-axis ridge models (`axis`, `geo`, `geo+cnn`, `+lu` adds the eyelid for y); ridge strength chosen by leave-one-dot-out; `cv_px` = honest error |
| `recal.py` | Online affine correction per axis from confirmed picks, undo-aware, persisted per calibration |
| `filters.py`, `fixation.py` | One Euro smoothing; the cursor only moves after the eyes settle |
| `snapping.py`, `intent.py` | Nearest-target snapping with hysteresis; Bayesian target posterior (gaze likelihood, dwell, learned routine); `DwellSelector` with the Midas-touch guard |
| `zoom.py` | Magnifier geometry (1/4 of the screen to ~3x; a second level at 1/8) |
| `gestures.py` | Blinks, sleep/wake/pause, `FaceClick` (mouth/eyebrow click) |
| `predict.py` | Offline word and phrase prediction, learned per user |
| `ai_tiles.py` | Claude API: suggested action tiles, replies, voice commands |
| `safety.py`, `emergency.py` | Face lock and liveness, payment risk score, carer alert |
| `bridge.py` + `extension/` | WebSocket bridge to the Chrome extension (exact web targets, typing) |
| `uia_targets.py` | Windows UI Automation targets for desktop apps |
| `config.py` | Settings dataclass; data folder (`desktop/data` from source, `%LOCALAPPDATA%\gazectl` installed, `GAZECTL_HOME` overrides) |

The design rule: webcam gaze error (2–3 cm) is bigger than most targets. So nothing small is
pressed on a guess. Selection goes through big tiles, the magnifier and an undo-aware
dwell, and the gaze map keeps learning from what the user confirms.

## Tests

```powershell
cd desktop
$env:QT_QPA_PLATFORM = "offscreen"
python -m pytest -q --deselect tests/test_extension.py::test_extension_reports_targets_clicks_and_types
```

`test_extension.py` also needs Playwright and `GAZECTL_CHROME` pointing at Chrome; that
one test is known to fail without them. Android: `cd android; .\gradlew.bat :gazecore:test`.

## Measuring accuracy (no live user needed)

| Tool | Measures |
|---|---|
| `tools/select_sim.py` | Types phrases on the real keyboard with gaze replayed from bench recordings: wrong selections/min, seconds per selection, words/min. `--model iris\|cnn`, `--kb grid\|groups\|onestep`, `--set heldout`, `--repeat` (each phrase twice, learning on), `--nolearn`, `--opt name=value` |
| `tools/zoom_sim.py` | Clicks 18-px links through intent, zoom and picker: right / wrong / none |
| `tools/scroll_sim.py` | Scrolls a page 2500 px through the menu or the scroll strip (`--panel`): seconds, stray selections, distance off |
| `tools/reading_sim.py` | Reads 120 lines with the bench gaze error: `--mode reading` (auto-scroll) vs `strip` |
| `tools/group_opt.py` | Hill-climbs the one-step keyboard's letter groups on the built-in corpus |
| `tools/cpu_bench.py`, `tools/startup_bench.py` | CPU per frame and launch-to-first-frame on recorded MPIIFaceGaze frames (no camera) |
| `tools/gaze_bench.py` | 70 s live dot test; saves raw landmarks to `data/bench/` |
| `tools/gaze_eval.py` | Re-scores model changes on those bench recordings |
| `tools/dataset_extract.py`, `tools/dataset_eval.py` | MPIIFaceGaze (download it yourself; CC BY-NC-SA, research only, never commit it): per-person calibrate-once error, after moving, with silent recal, per axis; `--grid 3x4`, `--perturb` |
| `tools/gaze_diag.py` | Gain/offset diagnosis of a recording |
| `tools/gesture_check.py` | Live blendshape values against the FaceClick threshold |
| `tools/accuracy_report.py` | Mean / median / P95 accuracy across conditions (MPIIFaceGaze) and precision (bench stares); writes `desktop/accuracy_report.csv` |
| `tools/reply_eval.py` | How often one of the AI's 4 suggested replies says what the person wanted (20 labelled messages). `--backend api` uses an API key; `--backend claude_cli` (dev only) calls the signed-in Claude Code CLI headless. The app itself never uses the CLI. `--max-calls` caps usage |
| `tools/train_gaze_head.py` (+ `head_experiments.py`) | Training experiments on BlazeGaze's internal layers: cross-subject heads with leave-subjects-out folds, and the per-user personal head |

### Training and dataset licences

* MPIIFaceGaze is CC BY-NC-SA 4.0, for research only. Anything fitted on it stays out of the git repo and the shipped app or zip. That covers heads, fine-tuned weights and embeddings.
* Such files go under `D:/Projects/Hackrift/datasets/models` (`--models`) or next to the dataset cache, and the app never loads them.
* The app ships only two things:
  * the original BlazeGaze weights (WebEyeTrack, MIT). `gazectl/assets/blazegaze.onnx` exposes one extra output, `dense_1`, and the weights are unchanged.
  * the per-user personal head (`gazectl/personal.py`), trained on this computer from the user's own calibration and picks.

The rule we follow: keep a change only if these numbers improve. The results are in
`desktop/ACCURACY.md`, including what was tried and dropped.

## Building the Windows app

```powershell
cd desktop
powershell -ExecutionPolicy Bypass -File packaging\build.ps1
```

- `packaging/gazectl.spec` is the PyInstaller one-folder, windowed build. It bundles
  MediaPipe, onnxruntime, the BlazeGaze model and the face model (fetched once by the
  script).
- `build.ps1` builds `dist\gazectl\`, runs `gazectl.exe --selftest` (loads both models,
  no camera, exits 0), zips it to `dist\gazectl-<version>-portable.zip`, and runs Inno
  Setup 6 (`packaging/gazectl.iss`) when it's installed: a per-user installer with a
  Start-menu shortcut and optional desktop shortcut and start at sign-in.
- `.github/workflows/windows-build.yml` does the same on `windows-latest` for tags `v*`
  and attaches the zip and setup.exe to the GitHub release.
- The version is in `desktop/gazectl/__init__.py`.

## Android

`android/gazecore` is plain Kotlin, shared logic with unit tests: calibration, filters,
dwell, intent, `OnlineCorrection`, `FaceClick`, `pickerRows`, `KEY_GROUPS`. `android/app`
is the accessibility service (`GazeAccessibilityService`), the camera service (MediaPipe
LIVE_STREAM with blendshapes), the overlay and the gaze keyboard IME. Build:
`.\gradlew.bat :app:assembleDebug`. Not yet on Android: the magnifier picture, head-pointer
UI and the eye model.
