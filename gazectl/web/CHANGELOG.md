# Changelog

All notable changes to `@gazectl/web`. Versions follow [semver](https://semver.org):
- **major**: a breaking API change;
- **minor**: new options or features, off or safe by default;
- **patch**: fixes.

## 0.7.0 (unreleased)

### Added
- `controls` option: an element of the page to hold Pause, Menu and ▲ ▼, laid out by
  the page (e.g. beside a phone mock-up) instead of fixed at the screen edge.
- `menu` option and `MENU_IDS`: show only some menu tiles (e.g. hide Slower/Faster when
  the page sets the hold time itself).
- Opt-in anonymous accuracy metrics (`metricsUrl`). Off unless both the site sets an
  endpoint and the user ticks the box. Never sends frames or landmarks (docs/PRIVACY.md).
- `VERSION` export.
- `openKeyboard()` in the types.

### Changed
- The tracker runs in a Web Worker, loaded from the self-hosted
  `/gazectl/gazectl-worker.js` (`worker`, `workerPath`).
  - Page main-thread time: 22 → 1.4 ms per frame.
  - It falls back to the main thread if a worker can't start.
- 15 frames/s after 2 s without a face; full rate again on the first face frame.

### Hardening and accessibility
- Camera unplugged or blocked: clear message, camera released, comes back by itself.
- Tab hidden and shown again: an unfinished dwell is reset.
- Desktop stream lost: new state `"reconnecting"`, with retries; `source: "auto"` falls
  back to the camera.
- WCAG 2.2 AA (axe) clean.
- Screen-reader announcements, reduced motion, right-to-left pages.
- Languages: English, 中文, Bahasa Melayu, தமிழ் (`lang`). The translations are
  machine-drafted and awaiting native-speaker review.

## 0.6.0
- BlazeGaze eye model in the browser (onnxruntime-web, WebGPU → WASM).
- Upper-eyelid feature.
- Learning from confirmed clicks.
- Accuracy on MPIIFaceGaze after moving: 4.81° → 2.73°.
- Confirm tile for Pay / Send / Delete.
- "Which one?" picker for crowded links.
- Gaze keyboard with word prediction and learning.
- Reading mode, spoken feedback, Options in the toggle.

## 0.5.0 and earlier
- On/off toggle (`<gazectl-toggle>`), webcam tracking, 12-dot calibration.
- Dwell click with smart cancel.
- Scroll strip, gaze menu.
- Desktop-app stream (`source: "desktop"`).
- `useSuspendGazeCtl()`.
