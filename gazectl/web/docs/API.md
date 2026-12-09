# @gazectl/web API

The types are in `src/index.d.ts` (`GazeOptions`, `GazeCtlApi`, `StateEvent`). Editors show
them as you type; this page lists the same things with examples.

## Imports

| import | what |
|---|---|
| `import "@gazectl/web"` | registers `<gazectl-toggle>` |
| `import { GazeCtl, VERSION, CONTROLS, collectTargets } from "@gazectl/web"` | the controller |
| `import { GazeCtlToggle, useGazeCtl, useSuspendGazeCtl } from "@gazectl/web/react"` | React |
| `import { core } from "@gazectl/web"` | calibration maths (for tools and tests) |

## `<gazectl-toggle>`

| attribute | meaning |
|---|---|
| `restore` | turn eye control back on after a reload, if the user had it on |
| `source` | `"auto"` (default), `"camera"` or `"desktop"` |
| `dwell` | seconds to hold the gaze (default 1.0) |
| `lang` | `"en"`, `"zh"`, `"ms"`, `"ta"` |

The `change` event carries `{ state, source, error?, accuracyPx? }` in `detail`.

## `GazeCtl`

| member | |
|---|---|
| `enable(options?) → Promise<state>` | starts the camera (or the desktop stream); calibrates the first time |
| `disable({ keepPreference? })` | stops everything and releases the camera; `keepPreference` keeps the user's "on" choice |
| `configure(options)` | changes options, even while it is running |
| `isEnabled()`, `state`, `preferred` | `state`: `off`, `starting`, `calibrating`, `on`, `paused`, `reconnecting`, `error` |
| `pause()`, `resume()` | the same as the Pause tile |
| `calibrate()`, `forgetCalibration()` | |
| `openMenu("main" \| "controls")`, `closeMenu()` | the gaze menu |
| `openKeyboard(input)` | the gaze keyboard for a text field |
| `scroll(-1 \| 1)` | |
| `on("state" \| "gaze" \| "select", fn) → off()` | events |

### Options (`GazeOptions`)

| option | default | |
|---|---|---|
| `source` | `"auto"` | the desktop app's stream if running, else the camera |
| `dwell` | `1.0` | seconds |
| `confirmRisky` | `true` | Confirm / Cancel before Pay, Send, Delete… (`data-gaze-risky` to add or remove) |
| `picker` | `true` | "Which one?" tiles for small links close together |
| `keyboard` | `true` | gaze keyboard for text fields |
| `reading` | `false` | scroll while the user reads the bottom of the page |
| `speak` | `false` | say what was selected |
| `scrollStrip` | `true` | ▲ ▼ tiles at the right edge (left on RTL pages) |
| `eyeModel` | `true` | BlazeGaze eye model in the browser |
| `worker`, `workerPath` | `true`, `"/gazectl/gazectl-worker.js"` | tracker off the main thread |
| `lang` | page, then browser | `"en"`, `"zh"`, `"ms"`, `"ta"` |
| `metricsUrl` | `null` | opt-in anonymous accuracy numbers (docs/PRIVACY.md) |
| `wasmPath`, `modelPath`, `eyeModelPath`, `streamUrl` | `/gazectl/…`, `ws://127.0.0.1:8766/gaze` | where the assets / desktop stream are |

### Events

```js
GazeCtl.on("state", ({ state, source, error, accuracyPx }) => {});
GazeCtl.on("gaze", (p) => {});            // { x, y, fixation } in CSS px, or null (no face)
GazeCtl.on("select", ({ element, label }) => {});
```

## Page markup

| attribute | |
|---|---|
| `data-gaze-click` | make a non-standard element selectable |
| `data-gaze-risky` / `data-gaze-risky="false"` | ask Confirm before it runs / never ask |
| `data-gazectl-ui` | (set by GazeCtl on its own controls) |

## Versioning

The package follows semver; see CHANGELOG.md. Option defaults that change behaviour
for users only change in a minor or major release, and are listed there.
