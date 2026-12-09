# Improvement round: 20 items (Dec 2026)

Each item was measured offline before being kept. Nothing here was live-tested.
- Typing: `tools/select_sim.py --model cnn --kb onestep --set heldout`, 12 seeds × 10 held-out phrases.
- Link clicking: `tools/zoom_sim.py --model cnn`, seeds 1–3.
An item is **kept** only if it measured better; otherwise it is **dropped**, with its numbers.

| # | Item | Result | Numbers |
|---|---|---|---|
| 1 | Smart dwell cancel: the ring restarts if the gaze strays more than 1.5 × jitter from where it rested (on our own tiles) | **kept** | keyboard: false selections 1.70 → 1.06 /min, 4.07 → 4.40 wpm (12 seeds); k = 1.0 cost speed (4.02 wpm), k = 2.0 was worse than off. On page links and zoom tiles it cost 91% → 83% right clicks (6 seeds), so those are exempt (back to 91%) |
| 2 | Per-target dwell scaled by size/error ratio (0.8–1.9 s) | dropped | vs 1.06 false/min, 4.40 wpm: ratio 1.0 → 1.63 false/min, 4.39 wpm; 1.5 → 1.04, 3.76 wpm; 2.5 → 0.94, 3.72 wpm. Shorter dwells on big tiles bring back the false selections item 1 removed; longer ones cost speed |
| 3 | Click undo: big Undo tile for 3 s after each click | dropped | 12 seeds × 40 link clicks: wrong clicks left standing 1.9% → 1.5–2.1% across tile sizes (360×120, 600×220) and 3–5 s windows, right clicks 89.2% → 87.5–90.0%; zero stray undos, but most undo looks missed: the tile sits beside links, so the look snapped to a link and opened the zoom. Not a measurable win; the edge Back gesture and Close stay the way back |
| 4 | Snap hysteresis tuned with the simulator | dropped (40 px stays) | keyboard, 12 seeds, false/min · wpm: 0 px 1.37 · 4.03; 20 px 1.14 · 4.10; 30 px 1.22 · 4.16; **40 px 1.05 · 4.39**; 50 px 1.51 · 3.85; 70 px 2.11 · 3.55; 110 px 2.85 · 2.92. The current value is already the best |
| 5 | Personal word learning (words and word pairs from sent messages, saved in words.json) | **kept (re-tuned)** | Learning already existed; the simulator now "Inserts" each phrase. With the old weights (2.0 / 5.0) learning made new sentences *slower*: 4.39 → 3.24 wpm. Swept 0.1–0.5 / 0.5–3.0; 0.3 / 2.0: new sentences 4.39 wpm, false 1.11 /min; every phrase typed twice: 4.37 → 6.78 wpm (false 1.51 → 1.65 /min) |
| 6 | Whole-phrase offers from the first look (empty keyboard) | dropped | with 0.3 / 2.0: new sentences 4.39 → 4.65 wpm, but repeated sentences 6.78 → 6.04 wpm: two phrase tiles at an empty keyboard push out word predictions and are usually not the phrase wanted. Phrases still appear after 2 letters |
| 7 | Letter groups optimised over the corpus (`tools/group_opt.py`, hill-climb on decoder rank) | dropped | found DHSWX / CGMRY / AKLNQ / BEIUV / FJOPT: corpus ambiguity 0.074 → 0 extra looks per word, but held-out typing 4.39 → 4.54 wpm (+3%) while repeated sentences fell 6.78 → 5.75 wpm, and scrambled groups are harder to scan than E T A O I…, which the simulator does not charge for |
| 8 | Zoom: remember the last zoom level per site (open straight at the closer zoom) | dropped | 6 seeds × 40 links: right clicks 90.8% → 78.3%, wrong 1.2% → 11.7%, zooms 483 → 315. The closer zoom is centred on a webcam-error-sized guess, so starting there often leaves the wanted link outside it |
| 9 | Zoom: arrow "nudge" tiles in the margins pan the magnified area | dropped | 12 seeds × 40 links: right 89.2% → 88.3%, wrong 1.9% → 2.3%, 11.0 → 11.3 s per right click. The posterior-centred zoom (earlier round) already holds the wanted link almost every time, so arrows were almost never needed and only added targets |
| 10 | Scroll strip: menu **Scroll…** opens a strip at the right edge (page stays visible); ▲ / ▼ repeat every 0.4 s while looked at | **kept** (Page down tile dropped) | new `tools/scroll_sim.py`, move a page 2500 px, 4 seeds × 8 tasks: old menu → Scroll down (300 px a trip) 66.6 s, 1.8 stray selections, 94% within 300 px of the goal → strip 31.7 s, 0 stray, 100%. With a Page down tile as well: 44 s but 5.8 stray and up to 8000 px overshoot (it fired again as the eyes moved to the arrows), so it was left out. Typing unchanged (4.39 wpm) |
| 11 | Reading mode (More… → Reading mode): the page scrolls a third of a screen after the gaze rests 0.8 s in the bottom third; a long blink pauses it | **kept** (off until turned on) | new `tools/reading_sim.py`, 120 lines read with the bench gaze error, 4 seeds: 6.0 → 4.6 min, time not reading 14.9 → 0 s per screen, 0 lines skipped; 1 seed had 8 early scrolls (gaze error put a line above the bottom third inside it), each moving the text up a third, no line lost |
| 12 | App switcher: open windows as big tiles in our own panel | dropped | simulated switch to 1 of 6 windows, 4 seeds × 12: Windows Task View (thumbnails ~360×230, picked through snapping) 11.7 s, 43/48 right, 0 wrong; own panel 11.8 s, 44/48, 0 wrong. Task View's thumbnails are already bigger than the gaze error, so the menu keeps "Recent apps" |
| 13 | Calibration quality per region + 3-dot local refine of the worst region | dropped | MPIIFaceGaze, 15 people: worst 3×3 region found on the calibration day, 3 samples there used as refine dots (Gaussian-weighted local offset), tested on the later days. Mean error 3.51° → 3.52° / 3.61° / 3.91° (refine width ⅙, ⅓, ⅔ of the screen); the worst region itself got worse (3.79° → 3.85–4.09°). A region that is worst on one day isn't worst on the next; per-day drift is what silent recalibration already fixes |
| 14 | Low-light detection with a tip; auto exposure / gain through OpenCV | **tip kept**, exposure dropped | MPIIFaceGaze: frames with face brightness < 60 are off by 4.0° vs 3.4° (eye model) and 5.5° vs 5.2° (iris), so a dim face costs ~18% accuracy. The tracker now measures face brightness (every 4th pixel of the face box, negligible cost); 10 s under 60 → a spoken + on-screen tip, at most once per 5 min. Setting camera exposure / gain could not be measured without a live camera (their effect differs per webcam driver and can wash out the image), so it was not added |
| 15 | Glasses glare: detect specular highlights in the eye crop and down-weight those frames | dropped | MPIIFaceGaze, 33,500 later-day frames, share of near-white (>235) pixels in the eye strip vs eye-model error: none 3.53°, 0.1–1% 3.64°, 1–5% 3.40°, 5–15% 3.10°, >15% 2.99°. Frames with glare are no worse (BlazeGaze copes with it), so down-weighting them would only throw away good frames |
| 16 | CPU saver: 15 fps when awake but idle for 10 s | dropped | new `tools/cpu_bench.py` (recorded frames, no camera): 22.9 ms CPU per frame → one core 69% at 30 fps, 34% at 15 fps, 11% at 5 fps (sleep). But link clicking right after a 12 s look-away, 24 seeds × 40: 87.1% → 84.2% right, 10.2% → 13.0% not clicked; and typing held at 15 fps throughout rose from 0.92 to 1.53 false selections /min. The existing 5 fps sleep mode (no face for a while) keeps the big saving |
| 17 | Start-up: lazy-load the models, show "Ready" sooner | dropped (already lazy) | new `tools/startup_bench.py` (recorded frames instead of the camera): window up at 0.66 s, first tracked face at 1.82 s (median of 4). The speech model already loads on first use. Pre-importing MediaPipe / onnxruntime in a thread from launch: 1.82 → 1.74 s, within run-to-run noise, so not worth the extra code. (A fresh profile without the bundled face model downloads it first: 5–18 s; the zip ships the model, so users don't pay that) |
| 18 | Crash safety: tracker watchdog; 3 backups of settings and calibration | **kept** | fault injection (`tests/test_crash_safety.py`), recovered before → after: a camera/model exception mid-run ended the tracker thread (no control until restart) → reopened, frames continue; a corrupt settings.json crashed the app at start → loads its last good copy; a corrupt calibration.json forced a recalibration → restored from `.bak1`. 0/3 → 3/3. Backups keep the last 3 distinct versions (`.bak1` newest) |
| 19 | Accessibility: high-contrast theme, large text, spoken feedback | **kept** (all three off by default; settings `high_contrast`, `large_text`, `speak_selections`) | WCAG contrast of tile text: default theme lowest 6.3:1 normal and 3.2:1 on the highlighted tile (a lighter tile under white text) → high contrast: 21:1 (white on black), 15:1 (black on the yellow highlighted tile), 10:1 (risky, white on dark red); WCAG AAA asks 7:1. Large text: labels up to 1.3× and shrunk only as far as needed to fit the tile (checked by rendering the menu and keyboard offscreen). Spoken feedback says each chosen tile's name, except on the keyboard |
| 20 | Caregiver page (tray → Caregiver settings…, mouse) + usage export | **kept** | changing the dwell time: before, 7 steps including hand-editing settings.json (one typo stopped the app starting, until item 18); now 4 clicks (tray, Caregiver settings…, set the number, Save) and the file written is always valid (`tests/test_caregiver.py`). New: per-day CSV export of looks, letters, letters saved by predictions, Backs, emergencies and low-light warnings, from the local metrics log |

**Kept: 1, 5, 10, 11, 14 (tip), 18, 19, 20. Dropped with numbers: 2, 3, 4, 6, 7, 8, 9, 12, 13, 15, 16, 17.**
New measuring tools from this round: `tools/scroll_sim.py`, `tools/reading_sim.py`, `tools/group_opt.py`, `tools/cpu_bench.py`, `tools/startup_bench.py`; `select_sim.py` gained `--repeat` / `--nolearn` / `--opt`.

## Round 3 (Android speed, parity, installer)

| Item | Result | Kept? |
|---|---|---|
| Eye model on NNAPI (CPU fallback) | emulator selftest 137 -> 113 ms/run, identical outputs | kept |
| Eye model on its own thread at 10 Hz | landmark pipeline never waits for it | kept |
| int8 (dynamic) model | 3.8x slower on CPU (5.2 -> 19.6 ms desktop) | dropped |
| fp16 model | converter produced no loadable graph | dropped |
| Direct one-step warp | saves 4.4 ms but shifts output 0.004 | dropped |
| ABI split + R8 release + compressed eye model | arm64 APK 172.8 -> 39.9 MB | kept |
| Android smart dwell cancel + scroll strip (auto-repeat) | ported from desktop #1 / #10, gazecore tests | kept |

## Round 4: web accuracy (MPIIFaceGaze, offline)

Bench: `web/tools/mpii_eval.mjs` runs the web SDK's own code on all 15 people, with the same
protocol as `desktop/tools/dataset_eval.py`: calibrate once on 9 dots, then test on other days.
The data comes from `desktop/tools/export_web_eval.py` and stays outside the repo.
Medians are after moving (other days); in brackets, p13 and p14 only, the two people
the eye model never saw in training.

| change | before | after | kept? |
|---|---|---|---|
| upper-eyelid feature (axis → axis+lu) | 4.81° 197 px (4.87°) | 4.31° 177 px (4.46°) | kept |
| head-ray model without eye model (axis+lu → geo+lu) | 4.31° | 4.42° | dropped |
| BlazeGaze in browser (geo+cnn+lu) | 4.31° 177 px (4.46°) | 2.82° 116 px (3.17°) | kept |
| browser port vs desktop output, 40 p14 frames | – | correlation 1.0000 / 0.9999, mean diff 0.003 | ok |
| click-learning only (20 clicks) | 2.82° 116 px (3.17°) | 2.78° 115 px (3.27°) | only with the head |
| click-learning + personal eye head | 2.82° 116 px (3.17°) | 2.73° 111 px (2.97°) | kept |
| one-dot re-aim (offset from the first frames of a session) | 2.82° | 2.94° | dropped |
| one-euro smoothing per user | MPIIFaceGaze is single photos, with no time series | not measurable | not added |

Desktop: it already runs geo+cnn+lu, click-learning and the personal head (3.0°, 124 px
after moving). The re-aim was a loss on the web, so it was not tried there.

## Round 5: desktop features in the web SDK

Simulator: `web/tools/sim.mjs`, the web counterpart of the desktop's `select_sim`, `zoom_sim`
and `reading_sim`. It runs the SDK's own selection code; only the eye tracker is replaced,
by a gaze model sized to the web's measured error (111 px median, round 4). 6 seeds each.
A browser test (`web/e2e`) covers each kept feature.

| feature | before → after | kept? |
|---|---|---|
| Confirm / Cancel tile for Pay, Send, Delete… (replaces 2× dwell) | accidental payments 0.73 → 0 /min; an intended payment takes 3.48 → 3.79 s | kept (on) |
| "Which one?" picker for links too close together | right link 16% → 70%, wrong link 84% → 13% (2.4% more timeouts), 1.7 → 3.4 s per right click | kept (on) |
| One-step group keyboard + prediction (vs plain letter keys with the same predictions) | new sentences 2.76 → 4.35 wpm, false selections 13.6 → 9.6 /min | kept (on) |
| Personal word and phrase learning | repeated sentences 4.13 → 5.65 wpm | kept |
| Reading mode | time spent scrolling instead of reading, 120 lines: 15.4 s → 0; total 5.11 → 4.85 min | kept (off until turned on) |
| Per-site dwell profile (dense site 1.3 s, big-button app 0.8 s) | dense: wrong 12.9% → 16.3%; big buttons: wrong 18.3% → 22.9%; no faster | dropped |
| Blink / eyebrow confirm | false triggers need face data with blendshapes; none offline | not added |
| Spoken feedback (speechSynthesis) and caregiver options in the toggle | no simulator metric; same as the desktop's kept item 19/20 | kept (speech off) |

## Round 6: hardening and accessibility

| item | measured | result |
|---|---|---|
| Tracker in a Web Worker (`web/src/worker.js`), with a fallback to the main thread | `web/tools/perf.mjs`, real face frames (dataset photos as a fake camera, headless Chrome, CPU delegate): main-thread time per frame 22.1 ms → 1.4 ms (max 42 → 4.6 ms); page main-thread busy 100% → 6% | kept |
| Idle rate: 15 frames/s after 2 s without a face; the first face frame returns to full rate (unlike the desktop's dropped CPU saver, it never slows tracking while a face is there or while paused) | frames processed with no face: 44 → 13.4 /s; with a face unchanged (26.5 /s) | kept |
| Camera unplugged or permission revoked | browser test: clear message, camera released, no dead cursor; turns back on by itself when a camera appears (`devicechange`) | kept |
| Back from another tab | dwell and fixation reset, so eye movement elsewhere can't finish a click | kept |
| Desktop gaze stream dropped | browser test: "Reconnecting…", then back on; with source "auto", falls back to the camera after 3 tries | kept |
| Desktop: choose the monitor (`Settings.screen`); clicks use that monitor's origin and scale (Qt 6 positions are native px) | unit test with a 150% second monitor; per-monitor DPI awareness was already on; sleep/wake is covered by the existing tracker watchdog (#18) | kept |
| Android: MediaPipe GPU delegate, falling back to CPU | emulator: GPU unavailable there → "face landmarker on CPU" (no crash) | kept |
| Android: battery mode (battery saver on, or ≤15% and not charging → 15 fps) | emulator: battery saver on → "battery mode on (15 fps)", off → "off (30 fps)"; real battery not measured (emulator only) | kept |
| Android: START_STICKY foreground service | emulator: app process killed → service recreated, landmarker restarted | kept |
| WCAG 2.2 AA (axe-core in Playwright) on the switch, controls, menu, keyboard, Confirm | 0 violations | kept as a test |
| Screen readers: selections and panels announced in the live region, even with speech off | browser test | kept |
| Reduced motion, right-to-left pages, EN / 中文 / Malay / Tamil (machine-drafted, docs/I18N.md) | browser tests | kept |

The desktop's `tests/test_extension.py` also failed before this round's changes (checked
with the changes stashed); it is not caused by them.

## Round 7: items 26–29 (web SDK)

| item | measured | result |
|---|---|---|
| 26 First-run tutorial: after the first calibration, accuracy as a plain grade (Good < 80 px, OK < 140 px, else "Poor: recalibrate"), then a 3-target practice with the score and a Recalibrate tile if needed; also in the menu as Practice | browser test + axe | kept |
| 27 Caregiver view in the toggle: use per day (selections, minutes, help calls, 30 days) and accuracy at each calibration, all on the device. Settings code ("GZ1-…") copied on the caregiver's device and pasted on the user's: set-up from afar with no server | browser test (code moves dwell + options between two browser profiles) + axe | kept |
| 28 "Call for help" menu tile: Confirm first, then a full-screen alert, "I need help" spoken every 4 s for 2 min, and an `emergency` event for the site to notify someone its own way. The SDK itself calls nothing | browser test + axe | kept |
| 29 Fatigue: `FatigueMonitor` learns the user's own fixation jitter and blink rate over the first 2 min; tired = jitter 1.35x baseline or blinks 2x baseline. While tired, selecting is 0.3 s slower (not saved) and a break is suggested | `tools/sim.mjs fatigue`, 30 min sessions, 6 seeds, eyes tiring from minute 10 to 1.8x jitter by 15: detected at 13.2 min; no false alarm in 30 fresh minutes. Accidental selections while tired 8.3 → 7.1 /min (−15%), at 1.70 → 2.00 s per intended click. Milder tiring (1.4x): detected at 15.7 min, 8.8 → 7.7 /min | kept (fewer accidental clicks is worth 0.3 s while tired); `fatigue: false` turns it off |

Also from the CI run: GazeCtl's own tiles (Menu, Pause, arrows) now win over page
buttons underneath them. On Linux fonts, the demo's settings button sat under the Menu
tile, and looking at Menu clicked it.

## Round 8: prompt 7, selection speed (simulator, web SDK pipeline)

New: `tools/sim.mjs fitts`, an ISO 9241-9 style task.
- 9 targets on a ring; resting stares every 5 selections count false selections.
- Same simulated eyes for every mode (2.73° error), 1.0 s dwell, 6 seeds.
- "plain" = the target under the cursor only. This is how a product without snapping
  behaves.

| W×D px | plain: bits/s · wrong · missed · false/min | gazectl snap: bits/s · wrong · missed · false/min |
|---|---|---|
| 64×300 | 1.11 · 27% · 54% · 0.2 | 1.56 · 62% · 0% · 1.9 |
| 96×300 | 0.88 · 39% · 19% · 0.5 | 1.34 · 64% · 0% · 2.0 |
| 96×500 | 1.06 · 14% · 40% · 0.4 | 1.64 · 41% · 0% · 3.3 |
| 128×500 | 0.94 · 23% · 20% · 0.5 | 1.42 · 35% · 0% · 3.9 |

What the table shows:
- Snapping gives about 45% more throughput and never leaves a target unreachable.
- With targets this small and this close (about 100 px apart, smaller than the gaze
  error), it picks the neighbour often.
- That is the case the SDK handles with "Which one?" tiles (round 5: right link
  16% → 70%), which this task leaves off.

| tried | result | kept? |
|---|---|---|
| Bayesian target posterior (Gaussian on rectangle distance, leaky evidence) instead of the nearest target | wrong 62/64/41/35% → 51/38/30/34%, but missed up to 20% and false selections while resting up to +60% | no |
| + dwell 0.7×/0.85× when the posterior is ≥ 0.97/0.85 | throughput −14%…+5%, false selections while resting +18…85% | no |
| strict posterior (p ≥ 0.8 to fill the ring) | wrong 11–23%, but missed 8–75% | no |

**Typing (unchanged from round 5):** the one-step group keyboard does 4.35 wpm, or 5.65
wpm on repeated phrases, against 2.76 for a letter-per-key dwell keyboard.

**Not tried this round:**
- an on-device neural language model: none with a licence-clean, small enough model
  was picked;
- dwell-free swipe typing.

**Product comparison:** Windows Eye Control and Tobii Dynavox publish no throughput or
wpm figures that we could verify, so none are quoted. The "plain" mode stands in for
a dwell-on-cursor default.

## Round 9: prompt 9, calibration nobody notices

| item | measured | result |
|---|---|---|
| "Follow the moving star": one 3:2 Lissajous loop over the screen in 20 s, each frame labelled with the star's position 0.1 s earlier (pursuit lag); cross-validation leaves out 12 path stretches | `tools/pursuit_eval.mjs` emulates the pursuit with the dataset's frames along the path (MPIIFaceGaze has no pursuit recordings), same number of frames as the dots: after moving 2.82° (dots) → **2.74°** (star); without the lag correction 2.76° | kept, now the default (`calibration: "dots"` for the old one) |
| Time to productive, new user | 12 dots: 18.3 s of calibration; star: 21.5 s; end-to-end in a browser (model load, star, first gaze) 24.8 s | under the 30 s target; the star is not faster, it is the "game" the prompt asked for |
| Silent calibration from use | already there: every confirmed click is a calibration point (round 4); in use the error falls to 2.57° (docs/BENCHMARK.md) | kept |
| 3-second re-aim when drift is detected | measured in round 4: a one-dot re-aim did not beat learning from clicks | not added |

Caveat: the star's accuracy is from an emulation. Real smooth pursuit has catch-up
saccades and a gain below 1. A live check (the usability study) should confirm it
before the dots are retired for good.

## Round 10: prompt 10, Talk (AAC) in the web SDK

The menu has a new **Talk** page:
- phrase boards (Needs, Feelings, Talk) with symbols, in EN / 中文 / Melayu / தமிழ்
  (machine-drafted);
- spoken by the device's own voices;
- **Quick**: the most-used phrases, learned from use;
- **Yes / No**: two half-screen tiles. A partner asks the questions out loud and the user
  answers with them (partner-assisted scanning);
- **Said before**: the last 50 things said.

All of it stays on the device.

`tools/sim.mjs talk`, 6 seeds, same simulated eyes:

| mode | rate | errors |
|---|---|---|
| Phrase board (board, then phrase) | **34 words/min**, 5.0 s per phrase | 0.20 wrong phrases per phrase |
| Quick page (used phrases) | **93 words/min**, 1.7 s | 0.26 |
| for comparison: gaze keyboard (round 5) | 4.35 words/min | – |
| Yes / No, normal tracking | 1.4 s per answer | 100% right |
| Yes / No, 3× worse tracking | 1.4 s | **97% right** (board: 0.56 wrong per phrase) |

- A wrong phrase is said 1 time in 5. The user can say the right one next, at about 5 s.
  A confirm step would halve the rate, so it was not added.
- With poor tracking, Yes / No is the mode to use.
- Not done:
  - neural on-device text-to-speech (it uses the system voices);
  - symbol sets beyond emoji (licensed AAC symbol sets were not added).

## Round 10b: prompt 8, works for everyone (tremor and nystagmus)

`tools/sim.mjs shake`, 40 clicks per user on 8 buttons:

| group | right | wrong | s per click |
|---|---|---|---|
| no shake | 90% | 10% | 1.66 |
| tremor 5 Hz, 35 px | 83% | 17% | 1.61 |
| strong tremor 6 Hz, 60 px | 87% | 13% | 1.70 |
| nystagmus 3 Hz, 70 px | 87% | 13% | 1.71 |

- The worst group is 8 points below the best: well inside the prompt's "no group more
  than 25% worse".
- Widening the filters for shaky users (median 15, fixation radius 2.5× the shake) was
  tried. It made every group worse (right 80–83%), so it was dropped.

## Round 11: prompt 11, control everything (desktop)

**Smart home** (`gazectl/homeassistant.py`), through Home Assistant's own local REST API:
- Opt-in: a caregiver sets the address, a token and the allowed devices.
- Addresses off this network are refused.
- Locks and alarms are risky tiles, so they need Confirm. Undo switches the last device
  back.
- Tests use a fake Home Assistant. No real home was contacted.

**Game keys** panel: arrows (repeat while looked at), Space, Enter and Esc, as virtual
keys for games and slideshows.

Already in place:
- the extension works on all sites;
- UI Automation targets;
- the Android accessibility service.

Not done: a phone/desktop handoff (it needs two devices to test).

## Round 12: prompt 12, trust and proof

Docs:
- `docs/THREAT_MODEL.md` (10 threats and what stops each);
- `docs/EVALUATION.md` (methods, numbers, limits);
- `docs/study/PROTOCOL.md` and `CONSENT.md` (2-week remote study, **not run**).

Desktop caregiver page:
- caregiver PIN (salted PBKDF2; the PIN itself is never stored);
- origin allowlist for the gaze stream;
- smart-home fields.

Already in place:
- signed-update checks;
- the privacy page with the data-flow diagram.

Reproducible builds are not proven: PyInstaller stamps the build time.

## Round 10c: prompt 8, works for everyone (camera conditions)

MPIIFaceGaze p10–p14 (500 frames each).
- Calibrated on clean frames of the main day, tested on the other days with the change
  applied.
- Median error of the default eye model, with the iris-only model in brackets.
- `tools/dataset_extract.py --perturb ...`, `tools/dataset_eval.py --perturb ...`.

| condition | face not found | error |
|---|---|---|
| clean | 0.7% | 3.7° (4.7°) |
| dark (half light) | 0.7% | 3.8° |
| dim room at night (¼ light + sensor noise) | 13.2% | 4.9° (5.7°) |
| 10% of face covered | 3.0% | 4.5° |
| one eye covered (patch, closed, lost) | 1.8% | 6.3° (7.3°) |
| heavy synthetic glasses glare on both eyes | 2.1% | 9.7° (13.0°) |
| **lying on one side (face turned 90°)** | 15.1% | **24.2° → 3.8°** with auto-rotation (kept) |

- **Kept: auto-rotation (desktop tracker).**
  - When the eye line is more than 60° from level, the frame is turned in quarter turns
    until the face is upright.
  - After 2 s with no face, it tries the next quarter turn.
  - Normal head roll (under 60°) never flips it.
- Glare: the synthetic glare covers the whole iris, so it is a worst case. Real glare in
  MPIIFaceGaze made no difference (round 15).
- Not fixed:
  - one eye: the eye model uses both eyes; a one-eye mode needs retraining;
  - the dim room: the light warning already tells the user to add light.
- Prompt 8 groups not testable offline:
  - skin tone, age, glasses, ptosis, strabismus (no licence-clean labelled data);
  - children.

  They are in the usability study (docs/study).
