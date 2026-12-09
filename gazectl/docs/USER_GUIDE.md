# gazectl user guide

This guide is for the person using gazectl and for the carer who sets it up.

## 1. Setting up (carer, once)

1. **Install it:** run `gazectl-<version>-setup.exe`. Tick "Start gazectl when I sign in to
   Windows" so the user never needs hands to start it. The tray menu has the same switch
   ("Start with Windows on/off").
2. **Place the camera.** The built-in webcam is fine. The face should be centred and about
   an arm's length away (45–65 cm), with light in front of the face, not behind it (no
   window behind the user).
3. **Install the Chrome extension** (recommended): open `chrome://extensions`, turn on
   Developer mode, choose "Load unpacked" and pick the `extension` folder. Web buttons and
   links then snap exactly, and typing goes straight into the text box.
4. **Carer alerts (recommended):**
   - Install the ntfy app on the carer's phone and subscribe to a long random topic name.
   - Open the settings folder (tray icon > Open settings folder).
   - In `settings.json`, set `"emergency_webhook": "https://ntfy.sh/<that-topic>"`.
5. **AI suggestions (optional):** they need an Anthropic API key. Set it once with
   `setx ANTHROPIC_API_KEY <key>` and restart gazectl. Without a key everything else works,
   and the AI tiles say they're unavailable.

## 2. Calibration

At first start, and whenever you choose **Recalibrate** in the menu or tray, a yellow dot
visits 12 places on the screen. Then you keep looking at the centre dot for a few seconds.
It takes about 40 s.

Tips that make a real difference:
- Sit the way you'll actually sit. Calibration is best near that position.
- Keep your head fairly still and move your eyes to the dot.
- Light on the face. Avoid a bright window behind you.
- Glasses are fine. Strong reflections on the lenses hurt; tilt the screen a little.
- If it says "too rough", it keeps the old calibration and tries again. Fix the light first.

After calibration gazectl keeps correcting itself from what you pick. If you undo a pick
within 3 s (Back, Close or ⌫), it doesn't learn from that pick. So shifting in your chair
doesn't need a new calibration. If the cursor is clearly off for a long time, recalibrate.

If your head stays in a new position (turned or tilted more than about 10°) for a few seconds while no menu is open, gazectl says "You moved. Look at the dot". A single dot appears in the middle of the screen. Look at it for 2 seconds, and gazectl re-aims from it. This happens at most once every 2 minutes. To turn it off, set `"auto_reaim": false` in `settings.json`.

## 3. Everyday controls

| Do this | Result |
|---|---|
| Look at the screen for 2 s | Wake from sleep |
| Look at a button or link | The area around it is magnified about 3x, with each target outlined. Look at the one you want until its ring fills. On crowded pages it magnifies once more before anything is pressed. A target with nothing near it is pressed directly |
| Look away from the magnified view for 1 s | Close it without pressing anything |
| Look at a tile until the ring fills (1.2–2.2 s, set by calibration) | Press it |
| Close your eyes for 0.5–1.5 s (a long blink) | Confirm a risky action (Send, Delete, shown in red) |
| Look along the arrows, left to right | Confirm a payment (looking away restarts it) |
| Close your eyes for 3 s | Pause / resume |
| Look at the blue dot, top right | Menu |

If you turn your head far away (to talk to someone), nothing can be pressed until you face
the screen again. If you settle into a new posture, gazectl adapts to it within about
half a minute.

### The menu

The first page has big tiles:
- **Your recent AI suggestions for this screen** (if you asked for them before), along
  the top.
- **AI: what next?** looks at the screen and suggests 4–6 likely actions as big tiles,
  e.g. "Reply to Mum" or "Play next episode".
- **Keyboard** and **Speak phrases** (ready-made sentences, read aloud).
- **Back** and **Scroll…**. Scroll… opens a strip at the right edge; the page stays
  visible. Keep looking at ▼ (or ▲) and the page keeps moving, a step about every
  1.2 s. Look at **Done** when you are there.
- **More…**: say a command, Home, recent apps, notifications, call carer, dictation,
  captions, read screen aloud, recalibrate, Scroll up, pointer mode, recentre head, pause,
  and **Reading mode**.
- **Reading mode** (More… > Reading mode): for long pages. When your eyes rest near the
  bottom third of the screen for a moment, the page moves up by a third. A long blink
  pauses or resumes it (to look at a picture without scrolling). Look at the tile again
  to turn it off.
- **Close** and **EMERGENCY**. EMERGENCY needs a long blink, then starts a 5 s countdown;
  another long blink cancels. It sends the carer alert.

### The keyboard

Each letter takes one look. There are 6 big **letter groups**, with the most-used letters in the first groups: `E T A O I`, `N S H R D`, and so on.
- Look at the group that holds each letter of your word in turn. gazectl works out which word you mean, as an old phone keypad did.
- The words that fit appear along the top. Look at the one you want, or look at **space** to take the first one. ⌫ removes the last group.
- For a name or another word it doesn't know, look at **Spell…**. Then each letter takes two looks: the group first, then the letter. Spelling ends at the next space.
- To use two looks for every letter, set `kb_layout: "groups"` in `settings.json`.

Word predictions and a ⌫ are along the top. A whole word is one look. gazectl learns the
words you use: messages you Insert or Send make those words come up sooner next time. Earlier
messages are offered as whole phrases once you have typed their first letters. Letters that make no known word need a slightly longer look, which
stops stray letters while your eyes move around. Bottom row: space, ⌫, AI replies, Speak,
Insert (types into the app) and Send. The setting `kb_layout: "grid"` puts all letters on
one screen instead.

### Face-gesture click (optional)

If waiting for the ring is too slow, set `click_method` to `"both"` (or `"gesture"` for no
dwell at all). Then **open your mouth or raise your eyebrows** and hold it for about 0.3 s
to press what you're looking at. It compares against your own resting face, so talking or
a quick twitch doesn't click.

To check how your face reads, run `python -m tools.gesture_check` from the `desktop`
folder (source install).

### Pointer modes (menu > More… > Pointer, or the tray)

- **gaze** (default): your eyes move the cursor.
- **head**: small head turns move the cursor, like Camera Mouse or Project Gameface. Keep
  still to press. No calibration needed.
- **hybrid**: your eyes jump the cursor to the area, and your head fine-tunes it.

### Eye control on a website (web version)

Sites that include gazectl's web version show an **Eye control** switch in their settings.
Turn it on, allow the camera, and look at each dot once to calibrate.
- **Click:** look at a button or link until the ring fills.
- **Scroll:** look at **▼** (scroll down) or **▲** (scroll up) at the right edge of the
  screen. Keep looking and it keeps scrolling; look away to stop. It scrolls the part of
  the page you were reading.
- **Menu:** look at **☰ Menu** (top right) for Back, Forward, Top / End of page, show or
  hide the scroll arrows, Slower / Faster, Recalibrate, Pause and Turn off. Its
  **Controls** page lists every eye movement and what it does (also under the switch in
  the site's settings).
- **Stop:** look at **Pause eye control** (top right), flip the switch, or press Esc three times.

## 4. Settings reference (`settings.json`)

The settings a carer changes most are also in **tray > Caregiver settings…**, a normal
window used with the mouse: dwell time, click method, keyboard, high contrast, large text,
spoken selections, speech, automatic re-aim. The same window has **Export usage by day
(CSV)**: looks, letters typed, letters saved by predictions, Backs, emergencies and low-light
warnings per day, from the local log. Nothing leaves the computer.

For everything else, open `settings.json` with tray > Open settings folder, and restart
gazectl after editing. If the file is damaged (a typo), gazectl starts with its last good
copy. `settings.json` and `calibration.json` keep their last 3 versions as `.bak1`–`.bak3`.

| Setting | Default | Meaning |
|---|---|---|
| `click_method` | `"dwell"` | `"dwell"`, `"gesture"` (mouth/eyebrows) or `"both"` |
| `kb_layout` | `"onestep"` | `"onestep"` (one look per letter), `"groups"` (two looks per letter) or `"grid"` (all letters) |
| `high_contrast` | `false` | black tiles with white edges; the looked-at tile turns yellow |
| `large_text` | `false` | labels up to 1.3× larger (shrunk only where they would not fit) |
| `speak_selections` | `false` | say the name of each chosen tile (not on the keyboard) |
| `scroll_panel` | `true` | menu Scroll… opens the scroll strip; `false` = one 300 px step per menu trip |
| `dwell_spread_k` | 1.5 | on our own tiles, the ring restarts if your gaze wanders more than this × your measured shake; 0 = off |
| `precise_cursor` | `false` | `true` = a confident look presses directly, skipping the magnifier |
| `zoom_view` | `true` | `false` = a text list ("Which one?") instead of the magnifier |
| `dwell_override_s` | `0` | > 0 sets a fixed dwell time in seconds; 0 = chosen by calibration |
| `appearance_model` | `true` | the eye model; `false` = iris and head pose only (recalibrate after) |
| `pointer_mode` | `"gaze"` | `"gaze"`, `"head"`, `"hybrid"` |
| `head_speed`, `head_max_px_s`, `head_dead_zone` | 1.0, 500, 0.015 | head-pointer feel |
| `fixation_radius_px`, `fixation_min_s`, `glide_s` | 90, 0.10, 0.08 | how still the eyes must be before the cursor moves |
| `smooth_min_cutoff`, `smooth_beta` | 2.0, 0.01 | cursor smoothing |
| `edge_back`, `edge_scroll`, `edge_emergency` | `false` | old screen-edge gestures |
| `external_dwell_needs_confirm` | `false` | `true` = every app/web click also needs a long blink (safest) |
| `emergency_webhook`, `emergency_message` | empty | carer alert address and text |
| `tts_enabled`, `stt_enabled` | `true` | speech out / dictation |
| `camera_index` | 0 | which webcam |
| `big_payment` | 500 | payments at or above this get the slow, warned confirmation |

## 5. Troubleshooting

| Problem | Try |
|---|---|
| "Camera could not be opened" | Close Teams/Zoom/Camera; check Windows Settings > Privacy > Camera; try `camera_index: 1` |
| Cursor consistently off in one direction | Use it normally for a minute (it learns from your picks), then Recalibrate |
| Calibration "too rough" | Light on the face, face centred, closer to the screen, keep head still |
| "It's dark here" message | The face has been dim for 10 s; a lamp in front of you (not behind) makes tracking more accurate |
| Tiles hard to read | Caregiver settings…: High-contrast colours and Large text |
| Things get pressed by accident | Raise `dwell_override_s` (e.g. 2.0), or set `external_dwell_needs_confirm: true` |
| Too slow | `click_method: "both"`; use word predictions; the AI tiles |
| "Locked: more than one face" | Only the user should be in view; it unlocks by itself |
| "Paused: blink to continue" | It thought the face was a photo. Blink normally |
| Head-turn message keeps appearing | Sit facing the screen, or Recalibrate in your usual posture |
| Nothing happens on a web page | Install the Chrome extension (section 1) |
| Two copies | Only one can run; the second exits by itself |

Logs are in the settings folder (`logs\gazectl.log`, `metrics.csv`).

## 6. Known limitations (honest)

- **Accuracy:** a webcam is not an eye tracker. Expect about 2–3 cm of error on a laptop
  screen with the eye model, and more in poor light or after big posture changes. Small
  targets always go through the magnifier, so pressing a link takes two looks (about 8–12 s
  in our simulations).
- **Speed:** typing is slow: one or two words a minute in simulation with letters alone.
  Word and phrase predictions and the AI replies matter a lot.
- **Testing:** tested live mainly on one person in one setup, and in simulation with that
  person's recordings and the MPIIFaceGaze dataset. It is not a medical device. Keep another
  way to call for help.
- **Platform:** Windows only for the full app. Android is a proof of concept without the
  magnifier or the eye model. iPhone isn't supported: iOS has its own built-in Eye Tracking
  (Settings > Accessibility), and third-party apps can't control other apps there.
