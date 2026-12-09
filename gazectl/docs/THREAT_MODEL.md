# Threat model

**Why gaze is sensitive.** Where someone looks shows what they read, what they hesitate
over and how tired they are. Camera frames show their face and room. Many users can't
move, so they can't cover the camera or close the app without help. They depend on it to
call for help. So the main risks are someone watching through it, and someone acting
through it.

## What is protected

| asset | where it lives |
|---|---|
| Camera frames | memory only; never written, never sent |
| Face landmarks, gaze points | memory; calibration fit saved on the device |
| Text typed by eye, phrases said | the device (history, prediction words) |
| Settings, caregiver PIN (salted hash), Home Assistant token | the device's settings file |
| Usage counts (opt-in metrics) | the device; sent only with consent to an endpoint the deployer sets |

## Who might attack, and what stops them

| # | threat | stops it | left over |
|---|---|---|---|
| T1 | A web page reads gaze from the desktop app's local stream (port 8766) to track reading | Origin allowlist (default: localhost only), set in the caregiver page. Any other origin gets `denied`, and the socket closes. | A page on an allowed origin sees gaze. Allow only sites you trust. |
| T2 | Malware on the same PC reads the stream | It binds to 127.0.0.1 only. | Local malware already has the camera; out of scope. |
| T3 | A page clicks things through the web SDK | The SDK only acts inside the page that loaded it. The browser's same-origin rules apply. | – |
| T4 | Accidental or forced selection of a dangerous action (pay, send, delete, unlock) | Risky tiles need a separate Confirm. Payments need the slider, never a dwell. A second face in view blocks clicks. Locks and alarms in Smart home are risky. Undo is on the last device. | A user who is coerced in person. |
| T5 | Someone changes the user's settings (dwell 0, speech off, help off) | Caregiver PIN (PBKDF2, 100k rounds, salted). Settings files are per user. | Someone with the Windows account can edit the file. |
| T6 | A tampered update | The updater checks SHA-256 from latest.json **and** that the new exe has the same Authenticode signer. Releases are drafts until the owner publishes them. | Signing needs the owner's certificate (from a secret; none bought yet). |
| T7 | Smart home reached from the internet | ha_url must be localhost, a private IP or *.local. Only the devices the caregiver lists are shown or switched. The token is stored like the PIN field: never shown again. | The HA token gives as much access as HA grants it. Use a dedicated HA user. |
| T8 | Metrics leak | Off by default. Fields come from a fixed allowlist, rounded: no frames, landmarks, text or URLs. Consent toggle in Options. | The deployer's endpoint. |
| T9 | Call-for-help spoofed or silenced | Help needs a 5 s countdown with blink-to-cancel. It works offline (loud alarm and speech); messages only go to the carer the user set. | A phone with no signal. |
| T10 | Supply chain | Dependencies are pinned in package-lock and requirements. Licences are checked: no GPL code. Model files ship with hashes. CI runs on every PR. | Fully reproducible builds are not yet proven (PyInstaller embeds timestamps). |

## Out of scope

- An attacker with admin rights on the device.
- Physical coercion.
- Bugs in the OS camera stack.

Report a security problem privately to the maintainers. Please don't open a public issue.
