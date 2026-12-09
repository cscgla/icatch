# gazectl × iCatch /emulator: integration analysis

Status: research only. No code was changed. The gazectl snapshot analysed is **v0.5.0**
(`gazectl/desktop/gazectl/__init__.py`), untracked in this repo at the time of writing
(2026-12-09). gazectl is a first version and a newer one will replace the folder, so
§12 lists everything this analysis depends on.

Convention: **UNKNOWN – needs confirmation from gazectl engineer** marks anything the code
does not settle. "Verified in code" means I read the code path. It does not mean I ran it.
Nothing was executed.

---

## 1. Summary

- **gazectl does not give the browser any gaze data.** It is a Windows desktop app
  (Python, PyQt6). It owns the webcam, estimates gaze, and acts on the OS itself: it moves
  the real mouse cursor, clicks, types, and draws a full-screen overlay. Its only browser
  link is a localhost WebSocket (`ws://127.0.0.1:8765`) to its own Chrome extension.
  That link carries **lists of clickable elements** (browser → app) and **click, type and
  scroll commands** (app → browser). It never carries gaze coordinates.
- Because of that, a "gaze stream to the web page" has to be **added on the gazectl side**,
  or we accept the stopgap in §8.2. This is the main blocker.
- The Python process opens the webcam (OpenCV DirectShow, 640×480). The browser does not
  and should not: on Windows the camera is effectively single-user.
- Internally gaze is in **screen logical pixels (Qt DIPs) of the primary monitor**, origin
  top-left, at **~30 Hz** while awake (5 Hz asleep). It goes through a 5-sample median,
  a One Euro filter, a fixation filter and online drift correction, with ~250 ms latency.
- **Calibration is a full-screen, gazectl-owned Qt overlay:** 12 dots (3×4 grid, 8%
  margin) plus a 4 s centre hold, about 40 s in total. It persists to `calibration.json` in
  gazectl's data folder. It **cannot be triggered from a web page** in v0.5.0.
- **Accuracy is the big UX risk.** Live calibration error was **175–323 px**. The phone's
  screen is **360 × 740 CSS px** and app icons are **56 px**. Snapping or magnetism toward
  the nearest dwell target is needed. Raw hover will not work reliably.
- /emulator is one client component. It switches between 4 in-phone apps with
  `useState<AppId | null>` and has no sub-routes. The phone frame is a plain `div` with
  **no ref or id**.
- The dwell logic (`useHold`) is **copied 5 times**, in two signature variants, and wired
  to `onPointerEnter/Leave` and `onFocus/Blur` on about 15 button components. It runs on
  `requestAnimationFrame`. Durations are 1.0 s (keypad), 1.5 s (default) and 2.2 s (send
  and confirm bars).
- A Settings app exists inside the phone (`components/settings.tsx`), but it is cosmetic:
  calibration status is hard-coded to "Good", **Recalibrate has no handler and no dwell**,
  and none of its state is shared or persisted. The app has no global state, context or
  storage.
- **Recommendation:** gazectl adds a "pointer-only" mode and a gaze and status stream
  (proposed in §8.1). One TypeScript adapter maps it to a virtual pointer clipped to the
  phone. Phase 1 drives the existing buttons with synthetic pointer events, with no
  per-button rewrite. Phase 2 adds a shared dwell hook with snapping. Calibration stays
  full-screen and is run by gazectl. The in-phone Settings app only triggers it and shows
  the result.

---

## 2. gazectl architecture & how to run

### 2.1 Layout

| Folder | Language | What it is | Relevant to the browser? |
|---|---|---|---|
| `desktop/gazectl/` | Python (~74% of repo) | The real product: Windows tray app. Camera → MediaPipe → per-user calibration → filters → snapping/intent → dwell/zoom/gestures → OS actions. Full-screen click-through overlay (PyQt6). | **Yes.** It is the only gaze source. |
| `desktop/tools/`, `desktop/tests/` | Python | Offline accuracy tools (bench recordings, MPIIFaceGaze), pytest suite | No (useful only to measure accuracy) |
| `desktop/packaging/` | PyInstaller / Inno Setup | Builds `gazectl.exe`, a portable zip and `setup.exe` | Only for how it is shipped |
| `extension/` | JS (~3%) | Chrome MV3 extension "gazectl bridge": reports clickable elements to the desktop app and executes its click and type commands | Partly. It shows the existing WebSocket protocol, but it is **not a gaze client**. |
| `android/` | Kotlin (~22%) | Proof of concept: accessibility service, camera service, overlay, gaze keyboard IME, shared `gazecore` lib | No (in-process `GazeBus` only, no network output) |
| `docs/` | Markdown | USER_GUIDE, DEVELOPER, COMPARISON, IMPROVEMENTS | Background |

### 2.2 Desktop pipeline (from `docs/DEVELOPER.md`, verified in code)

```
camera (cv2, 640x480, DirectShow)
  → tracker.py      MediaPipe FaceLandmarker (VIDEO mode, 2 faces, blendshapes) + BlazeGaze ONNX CNN
                    → GazeFeatures (iris h/v, yaw, pitch, nose, head ray, distance, CNN x/y, eyelid)
  → calibration.py  per-axis ridge regression → screen (x, y) in Qt logical px
  → recal.py        online affine drift correction learned from confirmed picks
  → personal.py     per-user CNN head offset
  → filters.py      Median2D(n=5) → OneEuro2D(min_cutoff=2.0, beta=0.01)
  → fixation.py     I-DT fixation filter (cursor moves only when gaze settles)
  → snapping/intent nearest target / Bayesian posterior over targets
  → DwellSelector   1.6 s default (profile tunes 1.2–2.2 s), Midas-touch guard
  → actions.py      pyautogui moveTo/click/hotkeys, or ChromeBridge.click(id)
```

Threads: `TrackerThread` (camera and inference), `ChromeBridge` (asyncio WebSocket
server), `UiaTargets` (Windows UI Automation scan), plus the GUI thread that does all
state changes (`app.py: Controller.on_sample`).

What gazectl does to the machine while running (relevant because it would fight our
web UI):

- **Moves the real OS cursor** (`app.py:395-401`), only when no gazectl panel is open and
  only if the cursor would move more than 25 px. It moves to the **snapped target's
  centre** if there is one, otherwise to the gaze point.
- **Clicks** after its own dwell. On a web page it goes through the extension
  (`bridge.click(id)`), otherwise through `pyautogui.click`.
- Opens **full-screen panels**: a zoom/magnifier when targets are ambiguous, a menu (the
  blue dot top-right), a keyboard and a payment slider. Also speaks (TTS), listens (STT),
  pastes text and sends hotkeys (Alt+Left, Win+D…).

### 2.3 How to run (from README, verified against code)

- **OS:** Windows 10/11 64-bit. The full app is Windows-only (UI Automation, DirectShow,
  DPI calls). Some code has macOS/Linux branches (`actions.py`, `tracker.py`, `config.py`)
  but the docs say "Windows only". **macOS/Linux viability: UNKNOWN – needs confirmation
  from gazectl engineer.**
- **Python:** 3.11 or 3.12.
- **From source:**
  ```powershell
  cd gazectl\desktop
  py -3.12 -m venv .venv
  .venv\Scripts\activate
  pip install -r requirements.txt
  python -m gazectl            # entry: gazectl/__main__.py → app.main()
  ```
  Flags: `--mouse` (test mode: the mouse acts as gaze, F8 = eyes closed, no calibration),
  `--selftest` (loads the models, no camera, exits 0).
- **Installed:** `gazectl-<version>-setup.exe` or the portable zip → `gazectl.exe`. **No
  release artifacts are in this folder**, so build them with `desktop\packaging\build.ps1`
  or run from source.
- **Dependencies** (`requirements.txt`): mediapipe, opencv-python, numpy, PyQt6,
  pyautogui, websockets≥13, uiautomation, psutil, pynput, pyttsx3, sounddevice,
  faster-whisper (~150 MB model on first mic use), anthropic, mss, Pillow, onnxruntime,
  pytest. The install is heavy. Only a subset is needed for gaze.
- **First run from source** downloads `face_landmarker.task` (~3.7 MB) from Google
  storage. After that it runs offline.
- **Single instance:** `data/gazectl.lock`. A second copy exits.
- **Webcam:** close Teams, Zoom and other camera apps first.

### 2.4 Who accesses the webcam?

**The Python process** (`tracker.py: cv2.VideoCapture(camera_index, cv2.CAP_DSHOW)`,
640×480). The browser never touches the camera, and our web app must not call
`getUserMedia` while gazectl runs: on Windows the second opener usually fails.

---

## 3. Gaze data output (protocol, format, sample payload, coordinates)

### 3.1 What exists in v0.5.0

| Channel | Exists? | Notes |
|---|---|---|
| WebSocket gaze stream | **No** | |
| HTTP / SSE | **No** | |
| JS library | **No** | Only the Chrome extension, which does not receive gaze |
| File output | **No** for live gaze. `metrics.csv` logs events (selections, gestures, calibration), not gaze samples. | |
| OS cursor | **Yes, indirectly** | `pyautogui.moveTo`. Throttled (more than 25 px), snapped to targets, suppressed while gazectl panels are open |
| Qt overlay | Yes | Drawn on screen, not machine-readable |

### 3.2 The existing WebSocket (`bridge.py` ↔ `extension/background.js`)

- **Server:** `ChromeBridge` in the gazectl process, `websockets.asyncio.server.serve`
  on **`127.0.0.1:8765`** (`Settings.bridge_port`), `max_size` 8 MiB. **No Origin check,
  no auth.**
- **Client:** the extension's MV3 service worker, `ws://127.0.0.1:8765`. It reconnects
  every 3 s and sends `{"type":"ping"}` every 20 s.
- **Direction and messages:**

Browser → gazectl (the only type the server reads is `targets`):
```json
{
  "type": "targets",
  "focused": true,
  "url": "http://localhost:3000/emulator",
  "title": "iCatch",
  "dpr": 1.25,
  "items": [
    { "id": "c12", "x": 812, "y": 433, "w": 56, "h": 56,
      "label": "UoG Bank", "role": "button", "editable": false, "risky": false }
  ]
}
```
`x/y/w/h` are **screen DIPs**. `content.js:toScreen()` converts viewport CSS px using
`window.screenX/Y`, `outerWidth/innerWidth` (to recover page zoom) and the toolbar height.
`ctx` (≤600 chars of surrounding text) is only present for risky controls. When Chrome
loses focus it sends `{"type":"targets","focused":false,"items":[]}`. The server treats
targets older than 3 s as stale.

gazectl → browser (broadcast to **every** connected client):
```json
{"type":"click","id":"c12"}
{"type":"set_text","id":"c7","text":"hello"}
{"type":"scroll","dy":300}
```
`content.js` also handles `{"type":"back"}`, but no sender for it was found in `bridge.py`.
gazectl does Back with an Alt+Left hotkey.

**Implication:** none of these messages tells the browser where the user is looking.
If our page connected to 8765 today it would only receive click commands meant for the
extension.

### 3.3 Internal gaze representation (what a future stream would most likely expose)

| Property | Value in v0.5.0 (verified in code) |
|---|---|
| Space | Qt **logical px** (DIPs) of the **primary screen** (`app.primaryScreen().geometry()`), origin top-left. `actions.py` multiplies by `devicePixelRatio` for pyautogui. |
| Range | Can be **off-screen** (x < 0 or x > W). The gesture layer uses that for "looked off the edge". |
| Missing | `None` when there is no face, the eyes are closed (EAR < 0.65 × calibrated open EAR), the guard is not `ok`, or the CNN returned NaN. |
| Rate | `TrackerThread` loop at `awake_fps` = **30** (sleep 5). Actual rate depends on CPU and camera. |
| Smoothing | Median 5 → One Euro → fixation filter (see §5). |
| Extra per frame | `fixating` (bool), snapped target, `confidence` (target posterior, not gaze quality), mode, guard state. |
| Latency | ~250 ms median (p90 ~281 ms) cursor-behind-eyes, per comments in `config.py` |

**Proposed** sample payload. It does not exist yet. It is shown so the gazectl engineer
can confirm or correct it:
```json
{"type":"gaze","v":1,"t":1733740000123,"x":964.2,"y":511.8,"space":"screen-dip",
 "fixating":true,"tracking":"ok","mode":"awake"}
```

**UNKNOWN – needs confirmation from gazectl engineer:** whether the next version streams
gaze at all, on which port, in which coordinate space (screen DIPs vs physical px vs
normalised), which stage (raw, smoothed, or fixation-filtered), and at what rate.

---

## 4. Calibration

| Aspect | v0.5.0 behaviour (verified in code) |
|---|---|
| Procedure | `Controller.start_calibration()` → 12 dots (`nine_points(W,H,cols=3,rows=4)`, 8% margin) → 4 s centre hold. Per dot: 0.7 s settle + 1.3 s collect (at least 12 samples, at most 4 s). A 3 s voice intro first. About 40 s total. |
| UI | **Its own UI:** the Qt overlay dims the whole screen, draws a shrinking yellow dot and the text "Look at the yellow dot", with TTS prompts. A "Start" tile then gates selection. |
| Screen area | **The whole primary screen.** Dot positions are absolute screen pixels. |
| Quality gate | Fails if `cv_px > 0.6·min(W,H)` or fewer than 2/3 of the dots are usable. Then it keeps the old calibration and retries after 3 s. Result toast: good < 150 px, usable < 300 px, otherwise rough. |
| Triggers | First start with no `calibration.json`; tray menu "Recalibrate"; in-app menu "More… → recalibrate"; automatically when the CNN stops producing output; plus a **one-dot "re-aim"** after a lasting head-pose change (`auto_reaim`). |
| Triggerable from a web page? | **No.** There is no API or message for it. |
| Model | Per-axis ridge regression. Model `geo+cnn+lu` when the CNN is available, `axis` otherwise. `cv_px` = leave-one-dot-out error (the honest accuracy number). |
| Persistence | Yes. `calibration.json`, `correction.json` (drift), `personal.json`, `profile.json` in the data dir: `gazectl/desktop/data/` from source (gitignored), `%LOCALAPPDATA%\gazectl` when installed, or `GAZECTL_HOME`. Loaded on start, so no recalibration is needed after a restart. |
| Self-correction | Silent recalibration from confirmed selections (`recal.py`). **It only learns from gazectl's own selections.** In a pointer-only mode it would learn nothing unless we feed confirmations back. |
| Screen-size dependence | The calibration file stores **no screen size or DPI**. **Behaviour after a resolution, scaling or monitor change: UNKNOWN – needs confirmation from gazectl engineer.** It is probably invalid. |
| `--mouse` mode | No calibration. An identity map from mouse position. |

---

## 5. Smoothing, confidence & tracking-lost signals

| Signal | Where | Exposed outside the process? |
|---|---|---|
| Median filter, n=5 (resets after a 0.3 s gap) | `filters.Median2D` | No |
| One Euro, min_cutoff 2.0 Hz, beta 0.01 | `filters.OneEuro2D` (a tremor profile may go heavier) | No |
| Fixation filter: radius ≥ 90 px (raised to 1.5× the user's jitter), onset 0.10 s, glide 0.08 s. Outputs `fixating`. | `fixation.FixationFilter` | No |
| Dwell blink tolerance (~200 ms), pause while not fixating, Midas-touch guard (double dwell until the gaze moves 60 px from the last selection), spread-cancel | `snapping.DwellSelector` | No. **Worth copying into our web dwell.** |
| Calibration accuracy `cv_px` | `Calibration.cv_px` | Only in a toast and `metrics.csv` |
| "Confidence" | `Controller.confidence`: **probability of the snapped target** from the intent model (1.0 for its own tiles). This is **not** a gaze-quality confidence. | No |
| No face | `Tracker.read()` returns `None` → no gaze | No |
| Eyes closed | EAR below threshold → no gaze; long blink = confirm; 3 s closed = pause | No |
| Safety guard | `FaceGuard.update()` → `'ok' \| 'multi_face' \| 'not_live' \| 'away'` (yaw > 35° or pitch > 30°). Anything but `ok` drops gaze. | No |
| Head turned from calibration pose (>25°) | `_head_turned` → selection paused, cursor still shown | No |
| Mode | `Mode.SLEEP / AWAKE / PAUSED` (`gestures.py`). Sleep after 30 s with no face, wake after 2 s of looking. | No |
| Camera error | `TrackerThread.failed` → toast "Camera error: …" | No |
| Bridge connected | `ChromeBridge.connected` | Only implicitly: the socket accepts or refuses |

**Bottom line:** there are plenty of good signals internally, and **none of them reach a
client**. A status message is needed (proposed in §8.1).

---

## 6. /emulator page structure

### 6.1 Files

```
app/layout.tsx                 RootLayout: <Nav/> {children} <Footer/>  (no providers)
app/emulator/page.tsx          "use client"; EmulatorPage, HomeScreen, AppIcon, DockIcon, useHold (copy 1)
app/emulator/notch.tsx         Notch (status bar: time, signal, wifi, battery). Also imported by every app
components/form-app.tsx        FormApp           ("Yoodle Forms")   useHold (copy 2)
components/payNowFlow.tsx      PayNowFlow        ("UoG Bank")       useHold (copy 3)
components/socialMediaApp.tsx  SocialMediaApp    ("Liklok")         useHold (copy 4)
components/settings.tsx        SettingsApp       ("iCatch")         useHold (copy 5) + a local GazeRing copy
components/gaze-ring.tsx       GazeRing (shared ring indicator)
```

Separate standalone routes also exist: `app/forms`, `app/paynow`, `app/socialMedia` and
`app/settings`. `app/settings/page.tsx` holds a **different, older, non-dwell copy of
`SettingsApp`**. The emulator uses `components/settings.tsx`.

### 6.2 Hierarchy and navigation

```
EmulatorPage  [state: openApp: "forms" | "uogBank" | "socialMedia" | "settings" | null]
└─ div.flex.min-h-screen.items-center.justify-center   (page background)
   └─ div  ← PHONE FRAME: relative h-[760px] w-[380px] overflow-hidden rounded-[3rem]
          border-[10px] border-black   → inner screen 360×740 CSS px. No ref, no id.
      ├─ openApp === null      → <HomeScreen onOpen={setOpenApp}/>
      │     wallpaper SVG, <Notch/>, 4-col grid of <AppIcon/> (dwell 1.5 s),
      │     hint pill, page dots, dock of 4 <DockIcon/> (no handlers, no dwell), home indicator
      ├─ "forms"       → <FormApp onExit/>         internal: step, submitted, answers
      ├─ "uogBank"     → <PayNowFlow onExit/>      internal: screen home|transfer|amount|comment|cancel|done
      ├─ "socialMedia" → <SocialMediaApp onExit/>  internal: screen feed|comment, picked, liked
      └─ "settings"    → <SettingsApp onExit/>     internal: screen settings|safety + toggles
```

- Navigation is **state only**. There are no sub-routes and the URL never changes. Each
  app calls `onExit()` to return home, and it **unmounts**, losing its state.
- `apps[].href` (e.g. `/uogBank`) is unused because all four apps set `inPhone`. The
  route `/uogBank` does not exist.
- The phone is centred by flexbox under the global `<Nav/>` and above `<Footer/>`. Its
  **screen position depends on viewport size and scroll**, and on a 768-px-tall laptop the
  760 px phone plus the nav will not fit without scrolling.

### 6.3 Phone boundary

There is no ref, id or data attribute on the frame (`app/emulator/page.tsx:296`). The
usable screen is the frame's padding box: 360×740 CSS px inside a 10 px border, with
rounded corners (3rem) and `overflow-hidden`. The integration needs a
`ref`/`data-phone-screen` on this element (a one-line change), and its
`getBoundingClientRect()` must be re-read on scroll and resize.

### 6.4 Settings app

It exists (`components/settings.tsx`) and is opened from the "iCatch" home icon. Its
contents:

- **Eye tracking** On/Off, with a dwell toggle "Pause/Resume". This is local state only.
- **Calibration** "Good" (hard-coded) plus a **"Recalibrate" button with no `onClick` and
  no dwell**.
- **Hold time** Short 1.0 / Normal 1.5 / Long 2.2 s, and **Button size** Normal/Large.
  Both are local state, **not wired** to any `useHold` duration.
- Voice toggles (read aloud, speech to text, selection sound).
- "Safety and help" sub-screen: extra confirm for payments; "If eye tracking stops"
  → Alert my caregiver / Let me use touch.
- Save and Back both just call `onExit()`. Nothing is persisted.

### 6.5 Global state

**None.** There is no React context, store, `localStorage`, `sessionStorage` or cookie
anywhere in `app/` or `components/` (grep-verified).

---

## 7. Current dwell system

### 7.1 Mechanism (identical in all 5 copies)

```ts
useHold(onComplete, holdMs)               // app/emulator/page.tsx, components/settings.tsx
useHold(onComplete, enabled, holdMs?)     // form-app.tsx, payNowFlow.tsx, socialMediaApp.tsx
  → { progress: 0..1, begin(), cancel() }
```
- `begin()` starts a `requestAnimationFrame` loop. Progress is `(now − start) / holdMs`.
  At 1 it resets progress to 0 and calls `onComplete()` **once**. It does not re-arm
  until a new `begin()`.
- `cancel()` stops the loop and resets progress to 0. There is **no tolerance for brief
  loss**: a single `pointerleave` resets the dwell.
- Every dwell button wires the same handlers: `onPointerEnter={begin}`,
  `onPointerLeave={cancel}`, `onPointerCancel={cancel}` (missing in `payNowFlow.tsx`),
  `onFocus={begin}`, `onBlur={cancel}`, and `onClick` → `cancel(); activate()`
  (a click still works).
- Progress lives in per-button React state, so each button re-renders every frame while
  it dwells.

### 7.2 Dwell components (~15, all hand-written per file)

| File | Components | Duration |
|---|---|---|
| `app/emulator/page.tsx` | `AppIcon` (label fills blue left→right) | 1500 ms |
| `components/settings.tsx` | `HoldButton`, `HoldToggleButton`, `HoldTimeOption`, `SizeOption`, `HoldRow`, `IfStopsOption`, `ToggleRow` | 1500 ms |
| `components/form-app.tsx` | `RadioOption` (`<label>`, disabled once checked), `BackButton`, `DoneButton`, inline "Look to continue/submit" button | 1500 ms |
| `components/payNowFlow.tsx` | `GazeTarget`, `GazeBack`, `DoneButton`, `HoldBar`, `KeypadKey`, `BankTileButton` (only PayNow is interactive) | 1500 ms; keypad **1000 ms**; HoldBar **2.2 s** (continue) / 1.5 s |
| `components/socialMediaApp.tsx` | `GazeTarget`, `HoldBar`, `SideAction`, `BackButton`, `NextPost` | 1500 ms; "Hold to send" **2.2 s** |

Not dwell-enabled: `DockIcon`s, Settings "Recalibrate", text inputs.

### 7.3 Visual indicators

- `GazeRing`, an SVG ring filling clockwise. It is shared in `components/gaze-ring.tsx`,
  and `settings.tsx` has its own local copy.
- Left→right colour fills on the AppIcon label, keypad keys, option tiles and toggle
  tracks.
- Tailwind `hover:` styles (scale, border, ring). These depend on **real CSS `:hover`**.
- There is **no on-screen cursor or gaze dot**.

### 7.4 Gaze-relevant gaps

1. No tolerance for brief loss, so gaze jitter across a button edge restarts the dwell.
2. No fixation gating and no Midas-touch guard. After a screen change, a stationary
   pointer over a new button either never starts a dwell (no new `pointerenter` until
   the pointer moves) or chains a selection. Which one happens depends on how the pointer
   source behaves. **Verify** with whichever virtual-pointer approach is chosen.
3. Durations are scattered constants, not driven by Settings.
4. Every button is its own island, so no central place can do snapping.

---

## 8. Proposed integration approach

### 8.1 Recommended: gazectl "pointer-only" mode + gaze stream → one browser adapter

```
 webcam ─► gazectl (Python, Windows)                       Browser (Next.js /emulator)
          tracking + calibration + filters                  ┌───────────────────────────────┐
          [pointer-only: no clicks/panels/OS cursor]        │ lib/gaze/providers/gazectl.ts │ ← ONLY file that
          ws://127.0.0.1:<port>  ── gaze/status/calib ──►   │   (wire format → GazeSample)  │   knows gazectl
                                 ◄── calibrate/pause ────   ├───────────────────────────────┤
                                                            │ GazeProvider context          │
                                                            │ screen→client mapping         │
                                                            │ clip to phone rect + snapping │
                                                            │ virtual pointer → dwell       │
                                                            └───────────────────────────────┘
```

**Asks for the gazectl engineer (proposed, for discussion):**

1. **Pointer-only (headless) mode**, e.g. `--pointer-only` or a setting. Tracking,
   filtering, calibration and safety guards stay on. Its own dwell, clicks, zoom, menu dot,
   keyboard, OS cursor moves, TTS and STT are all off.
2. **Gaze stream** about 30 Hz: `{"type":"gaze","v":1,"t","x","y","space":"screen-dip","fixating","tracking","mode"}`.
   Send the fixation-filtered point, and optionally the raw smoothed point as well.
3. **Status**, on connect and on change:
   `{"type":"status","v":1,"version","camera":"ok|error","calibrated":bool,"cv_px","screen":{"w","h","dpr"}}`.
4. **Calibration control:** client → `{"type":"calibrate"}`. Server →
   `{"type":"calibration","state":"started|point|done|failed","i","n","cv_px","reason"}`,
   with gazectl drawing its own full-screen dots.
5. **Pause/resume**, plus optional **feedback** `{"type":"selected","x","y"}` so its silent
   recalibration can keep learning.
6. **Security:** a separate port from the extension bridge, or a `hello` handshake, plus an
   **Origin allowlist** (e.g. `http://localhost:3000`). Today any site open in the browser
   could connect to 8765.

**Browser adapter responsibilities:**

1. Connect and reconnect (3 s backoff, like `background.js`), parse messages, and emit
   typed `GazeSample`/`GazeStatus`.
2. Map screen DIPs to client CSS px. This is the inverse of `content.js:toScreen()`:
   `z = outerWidth/innerWidth` (snap to 1 within 3%), `border = (outerWidth − innerWidth·z)/2`,
   `left = screenX + border`, `top = screenY + (outerHeight − innerHeight·z) − border`, and
   `clientX = (x − left)/z`, `clientY = (y − top)/z`. In browser fullscreen/kiosk on the
   primary monitor this collapses to `clientX ≈ x`, `clientY ≈ y`. **Recommend running
   the demo fullscreen on the primary monitor.**
3. **Clip to the phone:** read the phone screen rect (ref) every frame or on
   scroll/resize. Outside it the pointer is "absent" and dwell cancels. Add a small
   hysteresis band so the edge doesn't flicker.
4. Render a gaze dot inside the phone (`pointer-events: none`), clipped by the phone's
   `overflow-hidden`.
5. Gate on `tracking !== "ok"`, `mode !== "awake"` or disconnect: the pointer is absent and
   a banner is shown. That banner is where the Settings "If eye tracking stops" choice
   plugs in later.

### 8.2 Stopgap if gazectl can't change in time (no gazectl code change; **untested hypothesis**)

Run gazectl v0.5.0 as-is, **without** the Chrome extension, and let it move the OS cursor.
The browser then sees real pointer events and the existing `onPointerEnter` dwell works
unchanged. To stop gazectl clicking on its own, set `"dwell_override_s": 999` in
`settings.json` **after** calibrating, because the post-calibration "Start" tile also needs
a dwell. Drawbacks:

- The cursor moves only in jumps of more than 25 px and snaps to UIA targets, if Chrome
  exposes any. Whether it does is UNKNOWN.
- The cursor is **not** limited to the phone.
- The real mouse and gaze fight each other.
- gazectl's menu dot and voice remain.

Use it for a demo only.

### 8.3 Making dwell buttons accept gaze without rewriting each button

**Phase 1 (no per-button changes): synthetic pointer events.** A `GazePointerDispatcher`
inside the phone does a hit test each frame with `document.elementFromPoint(x, y)`. When
the hit element changes, it dispatches bubbling `pointerout`/`pointerover` (with
`relatedTarget`) to the old and new elements. React derives `onPointerEnter`/`onPointerLeave`
from `pointerover`/`pointerout` at its root, so every existing `useHold` button should start
and cancel dwell unchanged. **Verify with React 19.3** before relying on it.

Points to handle:
- CSS `:hover` will not apply to synthetic events. Mirror it with a `data-gaze-hover`
  attribute, plus Tailwind `data-[gaze-hover]:` variants where the visual matters.
- While gaze mode is on, swallow trusted mouse and pointer events inside the phone (a
  capture listener on the frame), so the real mouse doesn't fight. Lift this for the
  "Let me use touch" setting.
- Add a ~200 ms loss tolerance in the dispatcher (don't emit `pointerout` for one-frame
  misses or blinks). Hold the current element while `fixating === false`.
- Add a Midas guard: after a click, require the gaze to move about 60 px or wait 2× the
  dwell before a new `pointerover` (copying `DwellSelector`).

**Phase 2 (recommended for accuracy): one shared `useDwell` + target registry + snapping.**
Merge the 5 `useHold` copies into one `lib/gaze/useDwell.ts` that returns
`{ ref, progress, handlers }`. Each dwell element registers its rect. The dispatcher then
**snaps** the gaze to the nearest registered target within a radius (start around 120 px,
tune from `cv_px`), keeps the current target until another is clearly closer
(hysteresis), and drives progress directly. Durations come from a `GazeSettings` context,
which also wires up Settings → Hold time. The button components only swap `useHold` for
`useDwell`. Their markup stays.

Why phase 2 matters: with 175–323 px error and 56 px icons, raw `elementFromPoint` will
often land on the wrong icon or on empty wallpaper. Snapping is how gazectl itself copes.

---

## 9. Proposed adapter interface (TypeScript sketch)

Only `lib/gaze/providers/gazectl.ts` knows gazectl's wire format. Everything else imports
`lib/gaze/types.ts`. Per AGENTS.md, check `node_modules/next/dist/docs/` before
implementing. For example, `NEXT_PUBLIC_*` env vars are still documented in Next 16.5.

```ts
// lib/gaze/types.ts: provider-agnostic contract (no gazectl knowledge)
export type Unsubscribe = () => void;

export type ConnectionState = "idle" | "connecting" | "connected" | "disconnected" | "error";
export type TrackingState =
  | "ok" | "no-face" | "eyes-closed" | "multi-face" | "not-live" | "away" | "paused" | "asleep" | "unknown";

/** One gaze estimate in SCREEN coordinates (CSS px == DIP at 100% zoom), origin = primary screen top-left. */
export interface GazeSample {
  t: number;                 // ms, performance.now() timebase (adapter converts)
  screenX: number | null;    // null = no usable gaze this frame
  screenY: number | null;
  fixating: boolean | null;  // null = provider doesn't report it
  tracking: TrackingState;
}

export interface GazeStatus {
  connection: ConnectionState;
  calibrated: boolean | null;
  accuracyPx: number | null;          // gazectl cv_px; drives snap radius & "Good/Usable/Rough"
  screen?: { width: number; height: number; dpr: number };
  providerVersion?: string;           // e.g. "gazectl 0.5.0"
  error?: string;                     // e.g. "camera unavailable"
}

export type CalibrationEvent =
  | { state: "started"; mode: "external" | "driven" }
  | { state: "point"; index: number; total: number; screenX?: number; screenY?: number }
  | { state: "done"; accuracyPx: number | null }
  | { state: "failed"; reason: string }
  | { state: "cancelled" };

export interface GazeCapabilities {
  /** none: can't calibrate from web; external: provider draws its own UI; driven: web draws dots */
  calibration: "none" | "external" | "driven";
  pause: boolean;
  fixationFlag: boolean;
  selectionFeedback: boolean;         // provider can learn from confirmed selections
}

export interface GazeProvider {
  readonly id: string;                // "gazectl" | "mouse" | "replay"
  readonly capabilities: GazeCapabilities;
  connect(): Promise<void>;
  disconnect(): void;
  onSample(cb: (s: GazeSample) => void): Unsubscribe;
  onStatus(cb: (s: GazeStatus) => void): Unsubscribe;
  onCalibration(cb: (e: CalibrationEvent) => void): Unsubscribe;
  startCalibration(): Promise<void>;  // rejects if capabilities.calibration === "none"
  cancelCalibration(): void;
  setPaused(paused: boolean): void;
  /** "driven" calibration only: web tells the provider which screen point is shown now. */
  calibrationPointShown?(index: number, screenX: number, screenY: number): void;
  /** Optional feedback so provider-side drift correction keeps learning. */
  reportSelection?(screenX: number, screenY: number): void;
}
```

```ts
// lib/gaze/providers/gazectl.ts: THE ONLY MODULE THAT KNOWS GAZECTL (sketch)
// Wire format below is the PROPOSED v1 (§8.1), not what v0.5.0 does: v0.5.0 has no gaze messages.
type GazectlMsg =
  | { type: "gaze"; v: 1; t: number; x: number | null; y: number | null; fixating?: boolean; tracking?: string; mode?: string }
  | { type: "status"; v: 1; version?: string; camera?: "ok" | "error"; calibrated?: boolean; cv_px?: number;
      screen?: { w: number; h: number; dpr: number } }
  | { type: "calibration"; state: string; i?: number; n?: number; cv_px?: number; reason?: string };

export function createGazectlProvider(opts: { url?: string; reconnectMs?: number } = {}): GazeProvider {
  const url = opts.url ?? process.env.NEXT_PUBLIC_GAZECTL_URL ?? "ws://127.0.0.1:8766"; // port TBD with engineer
  // - WebSocket with reconnect (3 s, like extension/background.js)
  // - send {"type":"hello","client":"icatch","v":1} on open
  // - map tracking/mode strings → TrackingState; unknown → "unknown" (never throw on new fields)
  // - ignore unknown message types (forward-compatible)
  // - startCalibration → send {"type":"calibrate"}; resolve on "started", surface "done"/"failed" via onCalibration
  // capabilities: { calibration: "external", pause: true, fixationFlag: true, selectionFeedback: <if supported> }
  ...
}
```

```ts
// lib/gaze/providers/mouse.ts: dev/demo fallback (no gazectl needed)
// Emits GazeSample from real mousemove (screenX/screenY), tracking "ok", capabilities.calibration = "none".

// lib/gaze/screen-to-client.ts: inverse of extension/content.js toScreen(); pure, unit-testable
export function screenToClient(x: number, y: number, w: Window = window): { x: number; y: number };

// app-side (no gazectl knowledge):
// lib/gaze/GazeProvider.tsx      React context: { provider, status, latestSample }
// lib/gaze/usePhonePointer.ts    (phoneRef) → { x, y, inside, fixating } in phone-local px, with hysteresis
// lib/gaze/GazePointerLayer.tsx  draws the gaze dot + runs the Phase-1 synthetic-event dispatcher
// lib/gaze/useDwell.ts           Phase-2 shared dwell hook with target registry + snapping
```

Swapping gazectl versions then means editing `providers/gazectl.ts` only, and only when
the wire format changes.

---

## 10. Calibration plan for the Settings app (+ alternatives)

**Can calibration run inside the phone boundary?** Not as the main calibration, for these
reasons:

- gazectl's model maps to **absolute full-screen pixels**, and v0.5.0 cannot accept
  web-chosen dot positions.
- A 360×740 px region gives the ridge fit little horizontal leverage (people move head
  and eyes together), so it would extrapolate badly. It would also leave the off-phone
  area, which we use to detect "outside the phone", uncalibrated.
- The measured error (175–323 px) is about the width of the phone, so an in-phone-only
  fit has too little signal to work with.

**Recommended flow (requires the `calibrate` message from §8.1):**

1. Settings → "Recalibrate" becomes a dwell button (`HoldButton`, 1.5 s). It calls
   `provider.startCalibration()`.
2. gazectl shows **its own full-screen calibration** (Qt overlay, always on top, about
   40 s). The phone shows "Calibrating… follow the yellow dot".
3. On `done`, the Settings row shows "Good" if `accuracyPx < 150`, "Usable" if under
   300, otherwise "Rough – add light and recalibrate". These thresholds are gazectl's own
   (`app.py:1512`). The phone returns to Settings.
4. On `failed`, show the reason. gazectl retries by itself after 3 s, so the UI should
   follow its events rather than assume a single attempt.
5. Gaze should be inactive until a `done` event arrives, plus about 1 s of hold-off to
   copy gazectl's post-calibration "Start" gate.

**Optional in-phone fine-tune (web-only, no gazectl change beyond the stream):** after the
full-screen calibration, a 5-dot check inside the phone (4 corners and the centre, about
2 s each). The adapter fits a per-axis affine correction (same idea as `recal.py`) and
applies it before clipping. This also gives an honest in-phone accuracy number for the
Settings row. It can be stored in `localStorage`, keyed by `providerVersion` plus screen
size.

**Alternatives if the above is too hard:**

| Option | gazectl change | Effort | Notes |
|---|---|---|---|
| A. Calibrate from the gazectl tray before the demo. Settings shows read-only status (or "Calibrated in gazectl"). | none (status msg is nice-to-have) | lowest | Calibration persists across restarts |
| B. Web-driven full-screen dots: a fixed full-viewport overlay in the browser (in kiosk/F11 already), with the web reporting each dot to gazectl | new "driven" protocol | high | `requestFullscreen()` **needs a user activation**; a gaze dwell is not one. So the browser must already be fullscreen, or the overlay must be viewport-only with screen→client mapping |
| C. Mouse provider only (no eye tracking) for demos | none | trivial | Keeps the UI demoable if the camera or lighting fails |
| D. Stopgap §8.2 | none (settings.json edit) | low | gazectl's own calibration, run from the tray |

---

## 11. Risks & open questions

### 11.1 Risks / blockers

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| R1 | **No gaze output** to the browser in v0.5.0 | Blocker | §8.1 ask, or §8.2 stopgap / mouse provider |
| R2 | gazectl **acts on the OS** (cursor, clicks, panels, voice, hotkeys) and would fight the web dwell | High | Pointer-only mode; don't install the extension in the demo browser profile |
| R3 | **Accuracy** of 175–323 px vs a 360 px phone and 56 px icons | High | Snapping (Phase 2), bigger targets ("Button size: Large"), in-phone fine-tune |
| R4 | **Coordinate mapping:** browser zoom, Windows scaling, window position, multi-monitor (gazectl uses the primary screen only), page scroll, nav/footer | High | Fullscreen/kiosk on the primary monitor; re-read the phone rect every frame; unit-test `screenToClient` |
| R5 | Synthetic events don't trigger CSS `:hover`; React enter/leave synthesis needs verifying | Medium | `data-gaze-hover` styling; a quick spike before committing to Phase 1 |
| R6 | Midas touch / screen-change chaining (e.g. Settings → Back lands on the home icon underneath) | Medium | Copy gazectl's REFIX/double-dwell guard and the 200 ms loss tolerance |
| R7 | Webcam exclusivity (Teams/Zoom or a browser `getUserMedia` blocks gazectl) | Medium | Document it; never use the camera from the web app |
| R8 | **Security/privacy:** the localhost WebSocket has no Origin check; a gaze stream would be readable by any open site | Medium | Origin allowlist or token; separate port |
| R9 | Browser restrictions on page → `ws://127.0.0.1` (https pages, Chrome Local Network Access prompts, Safari) | Medium | Serve the demo from `http://localhost`; **verify** if deployed over https |
| R10 | Real mouse and gaze both active inside the phone | Medium | Swallow trusted pointer events in gaze mode; "Let me use touch" toggles it off |
| R11 | Windows-only, Python 3.11/3.12, heavy deps, first-run model download | Medium | Prepare the demo machine in advance; `--selftest` |
| R12 | Latency ~250 ms + 0.1 s fixation onset | Low | Fine for 1.0–2.2 s dwells |
| R13 | The gazectl folder will be replaced | Low | Single adapter (§9) + fingerprint (§12) |
| R14 | gazectl repo has **no licence** ("all rights reserved") | Low (team-internal) | Confirm with the gazectl engineer |
| R15 | Calibration stores no screen size; resolution or scale changes may silently invalidate it | Low/Med | Status message should include the screen size; the adapter compares and warns |

### 11.2 Open questions for the gazectl engineer

1. Will the next version stream gaze? On which **port**, with what **message format**, in
   what **coordinate space** (screen DIP, physical px, normalised?), from which **stage**
   (raw, smoothed, fixation-filtered), and at what **rate**?
2. Can there be a **pointer-only/headless mode** that turns off gazectl's own dwell,
   clicks, zoom, menu dot, keyboard, OS cursor moves and voice?
3. Can calibration be **triggered remotely** with progress and result events? Can it ever
   use **web-supplied dot positions** or a **sub-region**?
4. Which **status signals** can be exposed (camera error, face lost, guard state, mode,
   calibrated, `cv_px`, screen size, version)?
5. Multi-monitor and DPI: is it always the primary monitor in Qt logical px? What happens
   to `calibration.json` after a resolution or scaling change?
6. Can the web report **confirmed selections** back so silent recalibration keeps learning?
7. **Origin check / auth** for the WebSocket? A separate port from the extension bridge?
8. Will the Chrome extension and its `targets`/`click` protocol stay as they are?
9. macOS/Linux support: planned or not?
10. Timeline for the new version, and the repo licence.

### 11.3 Open questions for you

1. Demo setup: Windows laptop? Screen resolution and scaling? Which browser? Can it run
   fullscreen/kiosk on the primary monitor?
2. Will the demo be served from `http://localhost:3000` or a deployed https URL?
3. Is it acceptable for gazectl's own full-screen calibration overlay to appear (over the
   browser) when "Recalibrate" is used?
4. Should the real mouse keep working inside the phone while gaze is on (i.e. is "Let me
   use touch" the default)?
5. Is snapping toward the nearest button acceptable UX, and can targets get bigger (the
   "Large" button size)?
6. Should Settings (hold time, button size, eye tracking on/off) be wired to real
   behaviour and persisted (e.g. `localStorage`)?
7. Which Settings is canonical: `components/settings.tsx` (used by /emulator) or the older
   copy in `app/settings/page.tsx`?
8. Should gaze also work outside the phone on /emulator (e.g. page chrome), or strictly
   inside? This analysis assumes strictly inside.

---

## 12. Version fingerprint (gazectl v0.5.0, as analysed)

Diff the next version against this list. Anything that changes here may need
`lib/gaze/providers/gazectl.ts` updated.

**Identity**
- Version: `desktop/gazectl/__init__.py` → `__version__ = "0.5.0"`. Extension
  `manifest.json` → `"version": "0.1.0"`, MV3, `minimum_chrome_version: "111"`.
- Entry points: `python -m gazectl` (`desktop/gazectl/__main__.py` → `app.main()`),
  flags `--mouse`, `--selftest`. Packaged: `desktop/packaging/run_gazectl.py`,
  `gazectl.spec` → `gazectl.exe`.
- Runtime: Windows 10/11 x64, Python 3.11/3.12, `requirements.txt` (websockets ≥ 13,
  mediapipe ≥ 0.10.14, PyQt6 ≥ 6.6, onnxruntime ≥ 1.17…).

**Network**
- WebSocket server `127.0.0.1:8765` (`bridge.py: ChromeBridge(port=8765)`,
  `config.Settings.bridge_port = 8765`), `max_size = 8 MiB`, no Origin or auth check.
- Client URL hard-coded in `extension/background.js`: `ws://127.0.0.1:8765`. Reconnect
  3 s, ping 20 s.
- **No gaze, status or calibration messages exist.**

**Message formats (v0.5.0)**
- In (read by server): `{"type":"targets","focused":bool,"url","title","dpr","items":[{"id","x","y","w","h","label","role","editable","risky","ctx?"}]}`
  with x/y/w/h in screen DIPs. Everything else (e.g. `ping`) is ignored.
- Out (broadcast): `{"type":"click","id"}`, `{"type":"set_text","id","text"}`, `{"type":"scroll","dy"}`.
- Extension-internal: `{"type":"rescan"}`, `{"type":"back"}` (no server sender found).

**Gaze / timing constants**
- `Settings.awake_fps = 30`, `sleep_fps = 5`. Overlay repaint every 33 ms. OS cursor moves
  only on a change of more than 25 px (`app.py` `on_sample`).
- Filters: `smooth_median_n = 5`, `smooth_min_cutoff = 2.0`, `smooth_beta = 0.01`,
  `fixation_radius_px = 90`, `fixation_min_s = 0.10`, `glide_s = 0.08`.
- Dwell: `Timings.dwell_s = 1.6` (profile 1.2–2.2), `action_cooldown_s = 0.8`,
  `DwellSelector.REFIX_PX = 60`, loss tolerance 0.2 s.
- Guards: `FaceGuard.max_yaw = 35°`, `max_pitch = 30°`, `HEAD_TURN_DEG = 25`.
- Coordinate space: Qt logical px of `primaryScreen().geometry()`, scaled by
  `devicePixelRatio` for pyautogui. Per-monitor DPI awareness is set in `main()`.

**Calibration constants**
- Grid `nine_points(W, H, margin=0.08, cols=3, rows=4)`, `SETTLE 0.7 s`,
  `COLLECT 1.3 s`, `CAL_MIN_DOT_SAMPLES 12`, `CAL_MAX_COLLECT_S 4.0`, `HOLD_S 4.0`.
- Fail if `cv_px > 0.6·min(W,H)` or usable dots < 2/3. Quality labels: < 150 good, < 300
  usable.
- Models: `axis | geo | geo+cnn | axis+lu | geo+cnn+lu`.

**Data files** (data dir: `desktop/data/` from source, `%LOCALAPPDATA%\gazectl` installed, `GAZECTL_HOME` overrides)
- `settings.json`, `calibration.json`, `correction.json`, `personal.json`, `profile.json`,
  `intent.json`, `payments.json`, `metrics.csv`, `models/face_landmarker.task`,
  `gazectl.lock`, `logs/gazectl.log`.

**File hashes** (SHA-256, first 16 hex chars)

| File | SHA-256 (prefix) |
|---|---|
| `gazectl/README.md` | `8658608ca533beeb` |
| `gazectl/desktop/gazectl/__init__.py` | `2c12b8ea17aeb6f9` |
| `gazectl/desktop/gazectl/__main__.py` | `71837522fdbc7a09` |
| `gazectl/desktop/gazectl/app.py` | `848f41edc7557eb2` |
| `gazectl/desktop/gazectl/bridge.py` | `0103baf73511f137` |
| `gazectl/desktop/gazectl/tracker.py` | `05eeffd467493f8c` |
| `gazectl/desktop/gazectl/calibration.py` | `182f41d18db01dbb` |
| `gazectl/desktop/gazectl/config.py` | `fa9af54548c9bf4f` |
| `gazectl/desktop/gazectl/filters.py` | `2620a0a9e7235b17` |
| `gazectl/desktop/gazectl/fixation.py` | `2ca712f471004cc8` |
| `gazectl/desktop/gazectl/recal.py` | `a787b6175e335f09` |
| `gazectl/desktop/gazectl/safety.py` | `d623b90565af9bb0` |
| `gazectl/desktop/gazectl/gestures.py` | `889eb57f9d51ba33` |
| `gazectl/desktop/gazectl/actions.py` | `28b74b224bc0af59` |
| `gazectl/desktop/gazectl/overlay.py` | `d7a8e763382bc92c` |
| `gazectl/desktop/gazectl/snapping.py` | `0f5c2a5f62a2a58e` |
| `gazectl/desktop/requirements.txt` | `e4781ed9aa629261` |
| `gazectl/extension/manifest.json` | `960f3cf73997a6d9` |
| `gazectl/extension/background.js` | `78d0bd4480cadb17` |
| `gazectl/extension/content.js` | `df059755319df6ee` |
| `gazectl/extension/hook.js` | `5c795dd8a9593534` |

**Diff checklist for the next version:** any new message `type`s in `bridge.py` (or a new
server module), a changed `bridge_port`, a pointer-only/headless flag in `config.py` or
`main()`, a remote `start_calibration` trigger, and status fields. Also check whether
`calibration.json` gained screen-size metadata, and whether the coordinate space changed
(Qt logical vs physical px).
