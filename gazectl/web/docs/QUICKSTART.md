# Add eye control to your web app in 5 minutes

## 1. Install (1 min)

```bash
npm i @gazectl/web
node node_modules/@gazectl/web/scripts/copy-assets.mjs public/gazectl
```

The second line copies the tracker into your static folder, so **nothing loads from a
CDN at run time**. It copies:
- the face model;
- the eye model;
- the WebAssembly runtime;
- the worker (about 30 MB in total, cached by the browser after the first visit).

Use your framework's static folder: `public/` for Next.js, Vite and CRA.

## 2. Put the switch in your settings page (2 min)

Plain HTML:

```html
<script type="module">import "@gazectl/web";</script>
<gazectl-toggle restore></gazectl-toggle>
```

React or Next.js (App Router):

```jsx
"use client";
import { GazeCtlToggle } from "@gazectl/web/react";
export default function Accessibility() { return <GazeCtlToggle restore />; }
```

`restore` keeps eye control on across reloads for a user who turned it on.

## 3. Try it (1 min)

1. Open the page and switch **Eye control** on.
2. Allow the camera.
3. Look at the 12 dots.
4. Look at any button for about 1 second: the ring fills and it is clicked.

To turn it off, use the switch, the **Pause eye control** tile, or press **Esc** three times.

## 4. Make your page gaze-friendly (1 min)

- Buttons, links, form fields and ARIA widgets are found automatically.
- For anything else that is clickable, add `data-gaze-click`.
- Pay, Send, Delete, Buy and similar get a Confirm / Cancel step by themselves.
  - To give another action that step, add `data-gaze-risky`.
  - To take it away from a button, add `data-gaze-risky="false"`.
- Big targets work best. Gaze error is about 100 px, and crowded small links get a
  "Which one?" chooser.

## Next

- Listen to events: `GazeCtl.on("state" | "select" | "gaze", …)` (see docs/API.md).
- Options: language, dwell time, reading mode, spoken feedback, the desktop app's
  better tracker (`source: "auto"`).
- Privacy wording for your own notice: docs/PRIVACY.md.
