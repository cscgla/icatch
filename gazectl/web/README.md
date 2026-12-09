# @gazectl/web — eye control for web apps

Lets the people using your site switch on eye control from the site itself, the way
Windows lets a user turn on **Settings › Accessibility › Eye control**. With it on, the
user looks at a button or link and holds their gaze until the ring fills, and it is
clicked.

Switch on → browser asks for the camera → 12-dot calibration (about 20 s, once per browser) → eye control on.

## Three-line integration

```bash
npm i @gazectl/web
node node_modules/@gazectl/web/scripts/copy-assets.mjs public/gazectl   # self-host the tracker (about 23 MB, cached)
```

```html
<script type="module">import "@gazectl/web";</script>
<gazectl-toggle restore></gazectl-toggle>   <!-- put it in your settings / accessibility panel -->
```

`restore` turns eye control back on after a reload for a user who switched it on
(someone who depends on it must not lose it when a page reloads).

### API

```js
import { GazeCtl } from "@gazectl/web";
GazeCtl.on("state", ({ state, error }) => …);    // off | starting | calibrating | on | paused | error
GazeCtl.on("select", ({ element, label }) => …); // something was clicked by gaze
await GazeCtl.enable({ source: "auto", dwell: 1.0 });
GazeCtl.disable(); GazeCtl.isEnabled(); GazeCtl.calibrate();
```

Mark custom clickable things with `data-gaze-click` if they are not buttons, links,
form fields or ARIA widgets (those are found automatically).

### React / Next.js

```jsx
"use client";                                   // Next.js App Router: the toggle uses the camera, so client only
import { GazeCtlToggle, useGazeCtl } from "@gazectl/web/react";

export default function AccessibilitySettings() {
  const { state } = useGazeCtl();
  return <section><h2>Accessibility</h2><GazeCtlToggle restore /> <p>Eye control: {state}</p></section>;
}
```

In Next.js put the assets in `public/gazectl` (the copy command above) and, if you load
the settings component from a server component, import it with
`dynamic(() => import("./AccessibilitySettings"), { ssr: false })`.

## What the user gets

- **The switch** (`<gazectl-toggle>`): a real `role="switch"`, works with mouse, keyboard
  and screen readers; explains the camera use before it is turned on; shows the status
  (starting / calibrating / on / paused / error with the reason); options for the tracker
  source and dwell time; a Recalibrate button.
- **Ways out, always**: a large **Pause eye control** tile in the top-right corner (looked
  at or clicked), the switch itself, or **Esc three times** (for a carer at the keyboard).
- **Scrolling by gaze**: two big tiles, **▲** and **▼**, at the right edge while eye
  control is on. Look at one: after the dwell it scrolls 40% of a screen, then again every
  0.4 s for as long as you keep looking. It scrolls the area you were last reading (a
  chat list, a side panel), otherwise the page. Hide it with `enable({ scrollStrip: false })`.
- **Menu** (☰ Menu tile, top right, next to Pause): a full-screen page of big tiles —
  Back, Forward, Top of page, End of page, Show/Hide scroll arrows, Slower, Faster (dwell
  time, remembered), Recalibrate, **Controls** (every eye movement and what it does),
  Pause, Turn eye control off, Close menu. `GazeCtl.openMenu()` / `openMenu("controls")`
  open it from code; the settings switch has an "Open menu" button and the same Controls list.
- **Clicking by gaze**: the cursor snaps to the nearest button or link (big-target
  snapping) and the ring fills only while the eyes rest (fixation gate); it restarts if
  the gaze wanders off (smart cancel). Buttons such as Pay, Send, Delete need twice as
  long. Form fields are focused rather than clicked.

## Two trackers

| source | how | when |
|---|---|---|
| `camera` | MediaPipe Face Landmarker (WebAssembly, GPU when available) in the tab, iris + head pose, per-user ridge calibration | any laptop with a webcam |
| `desktop` | the gazectl Windows app's local **gaze stream** (`ws://127.0.0.1:8766/gaze`) | the user already uses the desktop app: no second calibration, better accuracy |
| `auto` (default) | `desktop` if the stream answers within 0.7 s, else `camera` | |

The gaze stream follows the idea of GazeStream (an eye-tracking app that broadcasts gaze
points to web pages over a local WebSocket). In the desktop app it is **off by default**:
set `"gaze_stream": true` in `settings.json`, and add your site to
`"gaze_stream_origins"` (local dev servers `http://localhost:*` are allowed by default).
Any other site is refused, so a random web page cannot read where the user looks.

## Privacy

- Camera video is processed **in the page, on the device**. No frame, image or landmark
  leaves the browser; nothing is sent to your server or ours.
- The tracker runtime and model are **self-hosted** from your site (no CDN request).
- Stored in `localStorage`: the on/off choice, options and the calibration (12 numbers).
- The camera is released the moment eye control is turned off.

## Browser support

Chrome / Edge 111+ and Firefox 115+ on desktop (WebAssembly SIMD, `getUserMedia`);
Safari 16.4+ should work but is untested. Needs a secure context (HTTPS or localhost).

## Limits

- Webcam eye tracking is coarse: about 2–4 cm on screen after calibration. Keep targets
  big (at least ~80 px); small, dense links snap to the nearest but may need a second look.
- Calibration is per browser and per seating position; use **Recalibrate** after moving.
- In `desktop` mode the page assumes 100% browser zoom and toolbars at the top of the window.
- Not included yet (desktop app only): on-screen keyboard, zoom-then-pick for dense pages.

## Develop

```bash
npm install
npm run demo        # http://localhost:5173 — sample clinic site with the toggle in "Accessibility settings"
npm test            # 15 unit tests (calibration, smoothing, snapping, dwell)
npm run e2e         # Playwright, 7 tests: fake camera + mocked desktop stream (no real gaze)
```

## Bundlers

The tracker runs in a module Web Worker (`new Worker(new URL("./worker.js", import.meta.url), { type: "module" })`).
Next.js and webpack handle this as-is. With Vite, set `worker: { format: "es" }` in `vite.config.js`.
If the worker can't start, GazeCtl falls back to running on the page's main thread.

## Options added in 0.7

| option | default | what it does |
|---|---|---|
| `confirmRisky` | `true` | Pay / Send / Delete… show Confirm / Cancel tiles before they run |
| `picker` | `true` | Small links close together show "Which one?" as big tiles |
| `keyboard` | `true` | Text fields open the gaze keyboard (letter groups, word prediction, learns your words) |
| `reading` | `false` | Reading mode: the page scrolls while you read at the bottom |
| `speak` | `false` | Says what was selected (speechSynthesis) |
| `eyeModel` | `true` | BlazeGaze eye model in the browser (more accurate; needs the assets from copy-assets) |
| `worker` | `true` | Tracker in a Web Worker |
| `lang` | page / browser | `"en"`, `"zh"`, `"ms"` or `"ta"` (see docs/I18N.md) |
