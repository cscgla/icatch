# Release 0.7.0: ready to publish (nothing has been published)

Everything below is prepared and checked locally. **Each step makes something public or
sends it to a store, so each needs the owner's yes.**

## Blocker: licence (undecided)
There is no LICENSE file, and the npm package has no `license` field. Pick one before
anything goes public:
- The **desktop app uses PyQt6, which is GPL v3** (or a commercial Riverbank licence). A
  desktop build given to others must then be GPL v3, or the team buys the commercial
  PyQt licence, or the UI moves to PySide6 (LGPL).
- The web SDK, the Android app and gazecore don't use PyQt. They can take any licence
  that is compatible with their dependencies: MediaPipe and onnxruntime are Apache-2.0
  and MIT, and BlazeGaze is MIT.
- MPIIFaceGaze (CC BY-NC-SA) is used only for offline measurement. It is not in the repo
  or any build.

## What would go public, step by step

| # | step | command / place | what becomes public |
|---|---|---|---|
| 1 | npm | `cd web && npm publish --access public` | `@gazectl/web@0.7.0` (contents: `npm pack --dry-run`, below) |
| 2 | Windows | push tag `v0.7.0` → the `windows-build` workflow makes a **draft** release; then press Publish | `gazectl-0.7.0-setup.exe`, the portable zip, `latest.json` |
| 3 | auto-update | set `update_url` to the published `latest.json` URL in the next build | installed apps start checking that URL |
| 4 | Android | Play Console › gazectl › Testing › Internal testing › upload `android/app/build/outputs/bundle/release/app-release.aab` | the app to the internal testers you list (not the public) |
| 5 | repo | (no step: the repo stays private) | — |

### 1. npm package contents (`npm pack --dry-run`)
These are the package's own files: `src/`, `assets/`, `docs/`, `scripts/copy-assets.mjs`,
README, CHANGELOG and `package.json`. In detail:
- `assets/blazegaze.onnx` (MIT), with `BLAZEGAZE_LICENSE.txt`;
- `assets/gazectl-worker.js`, which bundles MediaPipe tasks-vision (Apache-2.0) and
  onnxruntime-web (MIT).

No dataset files, no keys, no tests.

The scope `@gazectl` must exist on npm and belong to the team: **creating it is an
account step for the owner.**

### 2. Windows code signing
`build.ps1` signs `gazectl.exe` and the setup when the repository has these secrets:
- `GAZECTL_SIGN_PFX`: the base64 of a .pfx file;
- `GAZECTL_SIGN_PASSWORD`.

There is no certificate yet, and none was bought. Without one, the build is unsigned:
- SmartScreen shows "Windows protected your PC";
- the updater still checks the SHA-256 of every download.

### 4. Android
- **Upload key:** generated locally at `android/upload-keystore.jks`, with its passwords
  in `android/keystore.properties`. Both are git-ignored and exist only on this PC.
  - **Back them up somewhere safe.** If they're lost, Play upload-key reset is needed.
  - CI can sign with the `GAZECTL_UPLOAD_*` secrets instead.
- **Version:** versionCode 7, versionName 0.7.0.
- **Play Console Data safety answers:**
  - camera: used, processed on the device, not collected, not shared;
  - no other data collected.
- **Accessibility-service declaration:** Play reviews apps that use
  `AccessibilityService`. The use is "assistive technology for people with motor
  disabilities", and the declaration form is required.

## Checks run for this release
- Web: 21 unit tests and 19 browser tests (including the axe WCAG 2.2 AA audit).
- Desktop: pytest (updater, monitors and the rest).
- Android: gazecore tests, debug build, signed release bundle.
- CI (`.github/workflows/ci.yml`) runs all of these on every pull request.
