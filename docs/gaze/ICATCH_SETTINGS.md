# iCatch settings app (in /emulator)

The iCatch app on the emulator's home screen ([components/settings.tsx](../../components/settings.tsx))
is where eye control is switched on and set up. It runs on `@gazectl/web` (the local package
`file:gazectl/web`). It uses the gazectl desktop app's gaze stream if that's running, otherwise
the webcam in the browser (`source: "auto"`). [lib/eye-control.ts](../../lib/eye-control.ts) is
the only place the app talks to gazectl.

`/settings` is a **demo placeholder**: same look, but none of its controls do anything.

## What works now

| Setting | What it does | Where |
| --- | --- | --- |
| **Eye control**: Turn on / Turn off | `GazeCtl.enable()` / `GazeCtl.disable()`. Turning on needs a real click, so a resting mouse can't start the camera. Turning off works with a click or a dwell. The status line shows Starting / Calibrating / On / Paused / Could not start (+ the reason). | `turnOnEyeControl`, `turnOffEyeControl` |
| **Hold time** (Short 1.0 s / Normal 1.5 s / Long 2.2 s) | Applied **as soon as it is chosen** (no Save needed). Sets gazectl's dwell, live if eye control is on, and saves it to `localStorage["gazectl.dwell"]`. These three are the only hold times: the gaze menu's Slower/Faster are hidden on `/emulator`, and an older saved value is read as the closest option. Pay, Send, Delete… ask Confirm / Cancel first (gazectl's `confirmRisky`). | `HOLD_OPTIONS`, `setHoldSeconds`, `getHoldTime` |
| **Recalibrate** | `GazeCtl.calibrate()`: dots across the screen (camera mode), or asks the desktop app (desktop mode). Only available while eye control is on. The Calibration line shows Good (≤150 px) / Usable (≤300 px) / Poor, from the saved calibration's `cvPx`. | `recalibrateEyeControl` |
| **Quick controls → Eye tracking** (the floating iCATCH button) | Pause / Resume (`GazeCtl.pause()` / `resume()`), with the live status. While eye control is off, the button opens the iCatch app to turn it on. | `pauseEyeControl`, `resumeEyeControl` |

**gazectl's own tiles on `/emulator`.** Pause/Resume, Menu and the ▲ ▼ scroll arrows sit beside
the phone (above it on narrow screens), in an element the page passes as gazectl's `controls`
option. The gaze Menu shows only: Back, Reading mode, Forward, Top of page, End of page,
Show/hide scroll arrows, Controls, Pause eye control, Close menu (option `menu`). Slower/Faster,
Recalibrate and Turn eye control off are left out because the iCatch app does those.

**Lifetime.** Eye control exists only on `/emulator` (`useEmulatorEyeControl()` in
[app/emulator/page.tsx](../../app/emulator/page.tsx)):
- On entering the page, eye control turns back on if the user left it on last time
  (`localStorage["gazectl.enabled"]`).
- On leaving, it turns off but keeps that choice (`disable({ keepPreference: true })`).

Turning it off in the app or with Esc pressed three times saves "off".

**Known limits** (accepted for now):
- gazectl's cursor, menu and calibration cover the whole browser window, not just the phone.
- The menu's Controls page still describes gazectl's default layout ("Menu (top right)",
  "▲ ▼ (right edge)", Slower/Faster).
- gazectl selects by its own dwell and then `click()`. The phone apps' hover fills (the blue
  label fill, gaze rings) only react to the mouse, not to gaze.

## Not implemented yet (UI only)

These controls change only local React state. It resets when you leave the app and nothing
reads it.

### Selection
- **Button size** (Normal / Large). Plan: a CSS variable or a class on the phone root
  (`data-button-size="large"`) that scales the apps' buttons and spacing. Save it in
  `localStorage` (for example `icatch.buttonSize`). Bigger targets also help gaze accuracy,
  because gazectl snaps to the nearest target within its calibration radius.

### Voice and sound
- **Read aloud**. Plan: on gazectl's `select` event (`GazeCtl.on("select", ({ label }) => …)`),
  or when a dwell starts, speak the label with the Web Speech API (`speechSynthesis.speak`).
  Optionally read new screens' headings too.
- **Speech to text**. Plan: when a text box gets focus (gazectl focuses editable fields instead
  of clicking them), start `SpeechRecognition` / `webkitSpeechRecognition` and type the
  result. Needs microphone permission and a visible "listening" state. Browser support varies:
  check before showing the toggle.
- **Selection sound**. Plan: a short tone on gazectl's `select` event (Web Audio
  `OscillatorNode`, or a small audio file in `public/`).

### Safety and help (sub-screen)
- **Extra confirm for payments**. Plan: a confirm step before PayNow's final "Pay" in
  [components/payNowFlow.tsx](../../components/payNowFlow.tsx), on top of gazectl's double dwell
  for risky labels.
- **If eye tracking stops**: Alert my caregiver / Let me use touch. Plan: watch gazectl's
  `state` (`error`) and `gaze` (`null` for a long time = face lost) events. Then either notify
  the caregiver (the `/caregivers` flow) or show a "use touch" banner and turn eye control off.

### Other
- The Save on the Safety screen just goes back. Persist these choices once they do something.
- All of these settings should move into one small store (a hook backed by `localStorage`) next
  to `lib/eye-control.ts`, so the emulator apps can read them.
