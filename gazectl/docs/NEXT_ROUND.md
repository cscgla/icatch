# Next round: 4 prompts and 32 suggestions

## The 4 prompts (paste one at a time)

**Prompt 1 — Accuracy (web + desktop).** "Raise gaze accuracy in the web SDK and the desktop app, measured offline on MPIIFaceGaze (no live tests). In the web SDK: run the BlazeGaze model in the browser (onnxruntime-web, WebGPU with WASM fallback) and feed its 16-number hidden layer into the per-user ridge, as the desktop does; add the upper-eyelid feature for vertical gaze; one-euro smoothing tuned per user; silent recalibration from confirmed clicks (each click is a free calibration point); drift detection with a one-dot re-aim. Report degrees and px before/after per change, keep only wins, push each."

**Prompt 2 — Web feature parity.** "Bring the web SDK level with the desktop app: zoom-then-pick for dense targets; the one-step group keyboard with word prediction and personal word learning for focused inputs; reading mode (auto-scroll while reading); blink/brow gestures as optional confirm; risky-action confirm tile instead of only 2x dwell; per-site profile (dwell, size) and a caregiver panel; spoken feedback (speechSynthesis). Simulate each with the existing sims (typing wpm, false selections/min, scroll time) and keep only measured wins. Add Playwright tests per feature."

**Prompt 3 — Robustness, speed, accessibility.** "Harden all clients: web SDK in a Web Worker + OffscreenCanvas (main thread under 2 ms/frame), 15 fps when idle, camera loss/permission revoke/tab hidden handling, auto-reconnect to the desktop stream; Android: GPU delegate for MediaPipe, battery mode, foreground-service restarts; desktop: multi-monitor, high-DPI per monitor, sleep/wake recovery. Full WCAG 2.2 AA audit (axe in Playwright), screen-reader announcements, reduced motion, RTL, i18n (EN, 中文, Malay, Tamil). Measure CPU/battery before/after."

**Prompt 4 — Product, privacy, release.** "Make it shippable: npm package @gazectl/web published with semver, changelog, typed API docs and a 5-minute integration guide; signed Windows installer and auto-update; Android release build in Play internal testing; privacy notice and a data-flow diagram (no frames leave the device), opt-in anonymous accuracy metrics; a CI matrix (Windows desktop tests, web unit + Playwright, Android gazecore + assemble) on every PR; a demo video script and a one-page pitch. Don't publish anything public without asking me first."

## 32 suggestions

**Accuracy**
1. BlazeGaze in the browser (onnxruntime-web/WebGPU) + personal head, like desktop.
2. Implicit recalibration from confirmed clicks (every dwell click = a labelled point).
3. Drift detector: when snapped targets are consistently offset, nudge the bias.
4. Upper-eyelid height feature for vertical gaze (desktop: 5.2 → 4.6°).
5. Per-user one-euro smoothing tuned from calibration jitter.
6. Head-pose normalisation so leaning in/out doesn't shift the cursor.
7. 5-dot quick calibration option, full 12-dot when accuracy is poor.

**Selection & interaction (web)**
8. Zoom-then-pick for dense links (desktop has it).
9. Confirm tile for risky actions (Pay/Send/Delete) instead of only 2× dwell.
10. Gaze keyboard with word prediction + personal learning (desktop #5: 4.37 → 6.78 wpm).
11. Reading mode auto-scroll (desktop #11: 6.0 → 4.6 min per 120 lines).
12. Optional blink/eyebrow confirm for users who can, configurable.
13. Adaptive dwell: shorter on targets the user picks often, longer on new ones.
14. Target magnet: enlarge the hit area of small buttons while the gaze is near.
15. Voice commands as a second channel (Web Speech API, opt-in).

**Robustness & speed**
16. Run tracking in a Web Worker with OffscreenCanvas (smooth page, lower CPU).
17. Idle mode: 5–10 fps when no face/paused (battery on laptops).
18. Handle camera unplug, permission revoke, tab hidden, sleep/wake cleanly.
19. Auto-reconnect to the desktop gaze stream; fall back to camera mid-session.
20. Android: MediaPipe GPU delegate and NNAPI landmark model; battery saver.
21. Desktop: per-monitor DPI and multi-monitor gaze.

**Accessibility & UX**
22. axe-core WCAG 2.2 AA audit in Playwright for the toggle, menu, overlays.
23. Spoken feedback for selections and state changes (speechSynthesis).
24. High-contrast and large-tile themes in the web SDK (desktop has them).
25. Languages: English, Chinese, Malay, Tamil (Singapore users).
26. Guided first-run tutorial with a practice page and accuracy score.

**Care & safety**
27. Caregiver dashboard in the web app: usage, accuracy over time, settings remote-set.
28. Emergency tile in the web menu (desktop has the webhook alert).
29. Fatigue detection (blink rate, slower fixations) → suggest a break, lengthen dwell.

**Product & engineering**
30. Publish @gazectl/web to npm with semver, typed docs and a CDN-free asset helper.
31. CI on every PR: desktop pytest, web vitest + Playwright, Android gazecore + build.
32. Opt-in anonymous accuracy telemetry (cv_px, false selections) to tune defaults.
33. Signed installer + auto-update; Play Store internal track for Android.
34. Privacy page + data-flow diagram; licence decision (blocked on you).

## World-class round: 8 more prompts

Each one names a benchmark to beat and how to measure it offline. Webcam tracking will
not match a dedicated infrared tracker (Tobii) on raw accuracy, so the aim is to beat
every webcam-based tool on accuracy and to beat everyone on how usable it is per degree
of error. Don't claim "best in the world" without these numbers.

**Prompt 5 — Benchmark against the field.** "Build tools/benchmark: run gazectl, WebGazer.js (MIT), and any other open webcam gaze tracker on the same held-out MPIIFaceGaze and GazeCapture-style subsets (official downloads only; research data and weights stay out of the repo and the app). Report mean/median angular error, px at 60 cm on a 24" screen, error after 5 min of head movement, and calibration time. Publish a results table in docs/BENCHMARK.md with method and seeds. This becomes the scoreboard for every later prompt."

**Prompt 6 — Best webcam accuracy.** "Using docs/BENCHMARK.md as the scoreboard, beat the best open webcam tracker by at least 20% median error. Try, one at a time and keep only measured wins: a light appearance model fine-tuned with a licence-clean dataset (or synthetic eyes rendered with UnityEyes-style tools if the licence allows), test-time adaptation from implicit click labels, a per-user Gaussian-process correction over the ridge, temporal models (fixation-aware Kalman), and head-pose normalisation by warping the face to a canonical camera. Report each step's numbers."

**Prompt 7 — Fastest and most accurate selection.** "Beat Windows Eye Control and Tobii Dynavox's default dwell on the simulator benchmarks: Fitts'-style target selection (throughput in bits/s), typing wpm on held-out phrases, and false selections per minute, with matched simulated noise. Try: probabilistic target selection (Bayesian over targets using gaze history + target priors from the DOM/UI tree), adaptive dwell per target confidence, eye-typing with a language model (on-device small LM, no cloud) for whole-word and phrase prediction, and dwell-free swipe typing by gaze path. Keep only wins; publish throughput and wpm vs the published numbers for those products."

**Prompt 8 — Works for everyone.** "Make it work for users that commercial trackers fail: glasses with glare, dark and light skin tones, low light, droopy eyelids, nystagmus/tremor, one working eye, head on a pillow (rotated 90°), wheelchair-mounted camera angles. Build a fairness test set from licence-clean sources and synthetic augmentations; report error per group; fix the worst groups first (exposure control, per-eye models, rotation-invariant features, tremor filtering). The goal: no group more than 25% worse than the best."

**Prompt 9 — Calibration nobody notices.** "Replace the dot calibration with a 20-second 'follow the moving star' smooth-pursuit game plus silent ongoing calibration from use, and match the 12-dot accuracy (measured offline on recordings). Add a 3-second re-aim when drift is detected. Target: a new user productive in under 30 s, beating every product's onboarding time."

**Prompt 10 — Communication first (AAC).** "Turn the web and desktop apps into a full AAC tool that beats Look to Speak and commercial AAC boards: phrase boards with symbols, quick-phrases learned from use, speak-out with natural on-device TTS in 4 languages, a 'yes/no' mode for very low accuracy, partner-assisted scanning fallback, and conversation history. Measure communication rate (words/min) and errors in the simulator."

**Prompt 11 — Control everything.** "Let gaze control the whole device, not just one site: a browser extension for all sites (reuse extension/), deeper Windows UI Automation (menus, ribbons, games via virtual keys), Android full accessibility actions, smart-home control (Home Assistant via local API, opt-in), and a phone/desktop handoff using the local gaze stream. Every action has an undo or confirm where it matters."

**Prompt 12 — Trust, safety and proof.** "Make it the most trustworthy option: a threat model (gaze is sensitive data), signed releases and reproducible builds, a privacy page with the data-flow diagram, origin-allowlist UI for the gaze stream, a caregiver lock, an independent-style evaluation report (methods, numbers, limits), and a 2-week remote usability study protocol with consent forms ready for real users (do not run it; I will). No public posting without my approval."
