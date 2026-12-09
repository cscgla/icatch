# gazectl compared with Windows Eye Control and iOS Eye Tracking

Compiled Dec 2026. The facts about the other two products come only from their official support pages, which are cited below. Our numbers are offline measurements: simulators and recorded or public datasets (see `desktop/ACCURACY.md`). Anything we have not measured is marked **not measured**. We have not tested the other products ourselves.

## Sources

- **[MS]** Microsoft, "Get started with eye control in Windows": https://support.microsoft.com/en-us/windows/get-started-with-eye-control-in-windows-1a170a20-1083-2452-8f42-17a7d4fe89a9
- **[iPhone]** Apple, "Control iPhone with the movement of your eyes": https://support.apple.com/guide/iphone/control-iphone-with-the-movement-of-your-eyes-iph66057d0f6/ios
- **[iPad]** Apple, "Control iPad with the movement of your eyes": https://support.apple.com/guide/ipad/control-ipad-with-the-movement-of-your-eyes-ipad2cd35723/ipados

## Side by side

| | gazectl | Windows Eye Control | iOS / iPadOS Eye Tracking |
|---|---|---|---|
| **Extra hardware** | None: the built-in or a USB webcam | A dedicated eye tracker: Tobii (4C, EyeX, PCEye, EyeMobile, I-Series+…) or EyeTech TM5 Mini, or a laptop or monitor with one built in [MS] | None: the front camera [iPhone][iPad]; iPad can also use an MFi eye tracker [iPad] |
| **Devices** | Windows PC (whole desktop) and Android (accessibility service + keyboard) | Windows 10 (1709+) and Windows 11 [MS] | iPhone and iPad only; the pages don't mention Mac or Windows |
| **Accuracy** | Webcam, eye model, 3x4-dot calibration, later days: **2.9° median, 3.4° mean, 7.6° P95** (MPIIFaceGaze, 15 people); 3.3° on people the model never saw | Depends on the IR tracker; no figure on the page [MS]. IR trackers are typically far more accurate than a webcam: **this is our biggest weakness** | No figure stated; **not measured** |
| **Precision (shake)** | 1.0° frame to frame after filtering (bench recordings) | not measured | not measured |
| **Selecting small things** | Zoom-then-pick: 18-px links **88% right, 2.3% wrong, ~11.4 s per click** (mean of 3 simulator seeds; one seed gave 80% / 6%); 96-px buttons 4.1 s, 0% wrong (simulator, eye model) | not measured | "Snap to Item" and "Zoom on Keyboard Keys" options [iPhone][iPad]; not measured |
| **Selection method** | Dwell (adaptive), or a face gesture (open mouth / raise eyebrows), or both | Not described on the readable page | Dwell Control; other gestures via the AssistiveTouch menu [iPhone][iPad] |
| **Typing** | One-step letter-group keyboard (the word is decoded from one look per letter, as on a phone keypad) + word and phrase prediction + AI full replies: **4.30 words/min** on held-out sentences (simulator; two looks per letter: 3.28) | Eye control keyboard, EN-US layout only [MS]; speed not measured | Keyboard with key zoom [iPhone]; speed not measured |
| **Calibration** | 12 dots once; learns silently from your picks afterwards; a one-dot re-aim (2.5 s) after a lasting head move: mean 3.45 → 3.20° | Through the tracker's software; recalibrate if the position changes drastically [MS] | Follow a moving dot each time it is turned on; automatic recalibration when face or device position changes [iPhone][iPad] |
| **AI help** | AI action tiles per screen ("what next?"), suggested replies | none stated [MS] | none stated |
| **Safety** | Payment slider, scam-wording warning on payments, lock when a second face appears or no live face is seen, emergency tile | none stated [MS] | none stated |
| **Privacy** | Camera frames are processed on the computer; only AI tile requests (screen text) go to the AI service, and only when that feature is used | not stated on the page | "All data … is processed on device" [iPhone] |
| **Lighting and glasses** | Measured: dim faces 3.5° median, blur 4.0°, 10% of the face hidden 4.6° | Reflections from windows or glasses can cause problems; separate profiles with and without glasses [MS] | Needs a clear, well-lit view of the face; device on a stable surface about 1.5 ft away [iPhone][iPad] |
| **Cost** | Free, open source | Windows is free, but the tracker is extra | Free with a supported device |

## Seconds and looks per task (gazectl, estimated)

These are built from per-step times measured in the simulators (eye model):
- a big tile or button takes 3.2–4.1 s;
- an 18-px link takes about 11.4 s and about 3 looks (two zoom levels);
- typing runs at 4.30 words/min, about 4 looks per word.

The "with AI" column assumes the AI offers the wanted action or reply. **How often it does is not measured.**

| task | without AI tiles | with AI tiles |
|---|---|---|
| open an app (Start, then the app) | 2 looks, ~8 s | 2 looks (menu, tile), ~6 s |
| reply "yes, see you tomorrow" | ~18 looks, ~63 s (click box, type, send) | 3 looks, ~11 s (box, suggested reply, send) |
| search the web for two words | ~10 looks, ~35 s | not applicable (the AI can't guess the query) |
| click a text link | ~3 looks, ~11.4 s | same |
| type a 5-word sentence | ~21 looks, ~70 s | ~3 looks, ~10 s if it is a remembered phrase |

None of these were measured with Windows Eye Control or iOS Eye Tracking: **not measured**.

## Honest summary

- **Where gazectl is ahead:**
  - It works with any webcam on Windows. Windows Eye Control needs a dedicated tracker [MS].
  - It runs on Android, and controls the whole Windows desktop.
  - The AI tiles and suggested replies cut a reply from about 18 looks to 3.
  - It has safety features (payment slider, scam warning, face lock), an automatic one-dot re-aim, and a face-gesture click.
- **Where it is behind:**
  - Accuracy: about 3° with a webcam, against an IR tracker [MS]. Small targets therefore need a zoom step, at about 11 s per link click.
  - iOS has the polish of a built-in OS feature and on-device-only processing [iPhone].
  - Typing at about 4.3 words/min is still slow.
- **What we can't claim:** that gazectl is "better" overall. None of the three has been compared head to head with real users. The fair comparison is the same tasks timed with the same people on all three, which needs live testing we haven't done.
