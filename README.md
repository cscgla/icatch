# iCatch

**Use your phone with your eyes.** iCatch helps people with reduced hand control, such as
stroke survivors, send a PayNow transfer, fill in a form or browse social media by looking
and holding, with no tapping or swiping.

This repository holds the iCatch website and a phone emulator where you can try iCatch with
your mouse or, using your webcam, with your eyes. It was built for Hackrift 2026.

> **Demo only.** Every account, payment and post in this project is pretend. No money
> moves and nothing is sent.

Built for Hackrift 2026. See [our Devpost page]()
for the pitch, video and team.

## Contents

- [Features](#features)
- [Pages](#pages)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [How eye control works](#how-eye-control-works)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Privacy](#privacy)
- [Licence](#licence)
- [Acknowledgements](#acknowledgements)

## Features

- **Look and hold to select.** Rest your eyes on a button and a ring fills; when it is full,
  the button is pressed. Mouse, touch and keyboard work too.
- **Safer payments.** Browsing uses a short hold (1.5 s); sending money needs a longer one
  (2.2 s), and Cancel is always on screen.
- **Guided demos** for PayNow, forms with saved answers, a social media feed and the iCatch
  settings.
- **A phone emulator** with working apps: the iCatch settings app (where eye control is
  turned on), a bank, a form and a social feed, plus quick controls and a speech shortcut.
- **Pages for caregivers and clinicians**, and a case study of the problem and the design.

## Pages

| Route | What it is |
| --- | --- |
| `/` | Home page: what iCatch does and how it keeps payments safe |
| `/demos` | Picks one of the four guided demos below |
| `/settings` | Settings demo (a static mock-up; the working settings are in the emulator) |
| `/paynow` | PayNow transfer demo |
| `/forms` | Form demo with saved answers |
| `/socialMedia` | Social media feed demo |
| `/emulator` | The phone emulator, with real eye control |
| `/caregivers` | Setting iCatch up for someone, and information for clinicians |
| `/case-study` | Case study: Mdm Chen, a stroke survivor sending money to her family |

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, Turbopack) and [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org) 5
- [Tailwind CSS](https://tailwindcss.com) 4
- [`@gazectl/web`](gazectl/web), our in-browser eye-tracking SDK, built on
  [MediaPipe](https://ai.google.dev/edge/mediapipe) and
  [ONNX Runtime Web](https://onnxruntime.ai)

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 20.9 or later, with npm
- An internet connection the first time you run the app (it downloads the face landmark
  model once; see [Scripts](#scripts))
- A webcam and a desktop browser, to try eye control (optional): Chrome or Edge 111+, or
  Firefox 115+. Safari 16.4+ should work but is untested.

### Install and run

```bash
git clone https://github.com/cscgla/hackrift26.git
cd hackrift26
npm install
npm run dev
```

Open <http://localhost:3000>. The page reloads as you edit files under `app/` and
`components/`.

### Production build

```bash
npm run build
npm start
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server on port 3000 |
| `npm run build` | Builds the site for production |
| `npm start` | Serves the production build |
| `npm run lint` | Runs ESLint |
| `npm run gazectl:assets` | Copies the eye tracker's runtime and models into `public/gazectl/` |

`npm run dev` and `npm run build` run `gazectl:assets` first. On the first run it downloads
Google's MediaPipe face landmark model; after that, the files are reused. `public/gazectl/`
is generated, so it is ignored by git.

## How eye control works

Eye control is provided by **gazectl** ([`gazectl/`](gazectl)), our eye-control engine. It
includes a Windows desktop app, an Android proof of concept, a Chrome extension and
`gazectl/web`, the in-browser SDK this site uses. The site installs the SDK as a local
dependency (`file:gazectl/web`) and wraps it in [`lib/eye-control.ts`](lib/eye-control.ts).

- **It runs only on `/emulator`.** Turn it on in the iCatch app inside the phone. The browser
  asks for the camera, a short calibration follows, and from then on you select buttons by
  looking at them.
- **To turn it off,** use the switch in the iCatch app, the Pause tile or press Esc three
  times. It also turns off when you leave the page, and comes back on your next visit if you
  left it on.
- **Desktop gaze stream (optional).** If the gazectl desktop app's gaze stream is running at
  `ws://127.0.0.1:8766/gaze`, the site uses it instead of the browser camera. Enable it in
  the desktop app's `settings.json` (installed app: `%LOCALAPPDATA%\gazectl`) with
  `"gaze_stream": true`. Localhost pages are allowed; add a deployed site's origin to
  `"gaze_stream_origins"`.

What each iCatch setting does, and what is still to build:
[docs/gaze/ICATCH_SETTINGS.md](docs/gaze/ICATCH_SETTINGS.md). The gazectl engine itself is
documented in [gazectl/README.md](gazectl/README.md).

## Project structure

```text
app/                 Routes (one folder per page; see Pages)
  emulator/          Phone emulator and its apps
  demos/             Demo picker
components/          Shared UI: nav, footer, emulator apps, home page mock-ups
lib/eye-control.ts   Wrapper around @gazectl/web used by the emulator
docs/gaze/           Notes on the iCatch settings and the gazectl integration
gazectl/             The gazectl eye-control engine (desktop, Android, extension, web SDK)
public/              Images and logos (public/gazectl/ is generated)
```

`lib/gaze/` and `components/gaze/` hold an earlier, desktop-only gaze provider. No page uses
them any more.

## Testing

The website has no automated tests yet. Before opening a pull request, run:

```bash
npm run lint
npm run build
```

gazectl has its own tests:

```bash
# Web SDK: unit tests, then browser end-to-end tests
cd gazectl/web
npm install
npm test
npm run e2e

# Desktop app (Python 3.11 or 3.12)
cd gazectl/desktop
python -m pytest
```

## Deployment

The site is a standard Next.js app, so it can be deployed to any host that runs Next.js,
such as [Vercel](https://vercel.com) or a Node.js server (`npm run build && npm start`).
The build step needs network access the first time, to download the face landmark model.

Browsers allow camera access only on secure origins, so eye control works only over HTTPS
or on `localhost`.

## Contributing

1. Create a branch from `main`.
2. Make your change, keeping to the existing style (Tailwind classes and the iCatch colours
   in [`app/globals.css`](app/globals.css)).
3. Run `npm run lint` and `npm run build`.
4. Open a pull request that describes what changed and how you checked it.

Interactive elements should stay usable by eye: large targets (at least 44 px), a visible
dwell ring and a longer hold for anything that sends money.

## Privacy

- Camera video is processed in the browser and never leaves the device.
- No eye data is stored or sent anywhere. The browser keeps only your calibration settings,
  so you don't have to calibrate on every visit.
- The tracker's runtime and models are served from this site, not from a third-party CDN.

## Licence

The gazectl engine and SDK are released under the MIT licence: see
[gazectl/LICENSE](gazectl/LICENSE) and [gazectl/web/LICENSE](gazectl/web/LICENSE).

The rest of this repository does not have a licence yet, so all rights are reserved by
default.

Third-party components and their licences are listed in
[gazectl/THIRD_PARTY_NOTICES.md](gazectl/THIRD_PARTY_NOTICES.md). PayNow and other product
names are trademarks of their owners; this project is not affiliated with or endorsed by
them.

## Acknowledgements

- [Google MediaPipe](https://ai.google.dev/edge/mediapipe) Face Landmarker (Apache-2.0)
- BlazeGaze from [WebEyeTrack](https://github.com/RedForestAI/WebEyeTrack) by Davalos,
  Zhang, Goodwin and Biswas (MIT)
- [ONNX Runtime](https://onnxruntime.ai) (MIT)
- [Next.js](https://nextjs.org), [React](https://react.dev) and
  [Tailwind CSS](https://tailwindcss.com)
