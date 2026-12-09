# gazectl: control your computer with your eyes

gazectl lets someone who can move only their eyes (ALS, stroke, spinal cord injury) use a
Windows computer with the built-in webcam. There's no extra hardware, and nobody has to
touch anything after a carer has set it up once. You look at what you want; it gets bigger;
you look at it again to press it. There are menus, a keyboard, AI-suggested actions, speech
and a carer alert.

```
desktop/     Windows app (Python): eye tracking, zoom-then-pick, menus, keyboard, AI tiles, voice
extension/   Chrome extension: lets the app see and press buttons on web pages precisely
android/     Android proof of concept (Kotlin accessibility service + gaze keyboard)
docs/        USER_GUIDE.md (how to use it) and DEVELOPER.md (how it works, how to build it)
```

## Install (Windows 10/11, 64-bit)

**Installer:** download `gazectl-<version>-setup.exe` from the repository's Releases page
and run it. It installs for your user only (no admin rights). It adds gazectl to the Start
menu and can start it when you sign in. Settings and calibration are kept in
`%LOCALAPPDATA%\gazectl`.

**Portable:** download `gazectl-<version>-portable.zip`, unzip it anywhere and run
`gazectl.exe`.

**From source** (Python 3.11 or 3.12):

```powershell
cd desktop
py -3.12 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m gazectl
```

**Build the installer yourself:** `powershell -File desktop\packaging\build.ps1`. This makes
`desktop\dist\gazectl\gazectl.exe` and the portable zip, plus `setup.exe` if Inno Setup 6
is installed. Pushing a tag like `v0.5.0` builds both on GitHub Actions and attaches them to
the release.

## Quick start

1. Close other apps that use the webcam (Teams, Zoom). Sit as you normally will, with light
   on your face.
2. Start gazectl and follow the yellow dot: 12 dots, then keep looking at the centre dot
   (about 40 s).
3. Look at **Start**.
4. Look at a button or link: the area around it is magnified. Look at the one you want
   until its ring fills.
5. Look at the **blue dot** (top right) for the menu. It has AI suggestions, the keyboard,
   speech phrases, Back, scrolling, More… and EMERGENCY.

The full guide, covering every control, the keyboard, settings, carer alerts and
troubleshooting, is in [docs/USER_GUIDE.md](docs/USER_GUIDE.md).
How it compares with Windows Eye Control and iOS Eye Tracking, honestly: [docs/COMPARISON.md](docs/COMPARISON.md).

The latest round of 20 candidate improvements, each measured offline and kept only if it measured better (8 kept, 12 dropped with their numbers), is in [docs/IMPROVEMENTS.md](docs/IMPROVEMENTS.md). New in it: a scroll strip with auto-repeat, reading mode, a high-contrast / large-text theme, spoken selections, a caregiver settings window with a usage export, a low-light tip, and automatic recovery from camera errors and damaged settings.

## Eye control inside your web app

[`web/`](web/README.md) (`@gazectl/web`) adds an **Eye control** switch to any website,
like the one in Windows settings: the user turns it on, allows the camera, calibrates
once, and selects buttons and links by looking at them. Tracking runs in the browser;
or, if the desktop app is running with its local gaze stream on, the page uses that.

## How accurate is it?

Webcam eye tracking is far less precise than a dedicated eye tracker. The numbers below are
measured on a public dataset (MPIIFaceGaze, 15 people, on days after calibration, with the
head in a different place):

|                                     | Error                                    |
| ----------------------------------- | ---------------------------------------- |
| With the eye model (default)        | ~2.9 degrees, ~2.5 cm on a laptop screen |
| Iris and head pose only             | ~4.5 degrees                             |
| A Tobii eye tracker, for comparison | ~0.5 to 1 degree                         |

That's why gazectl never asks you to hit something small directly. Everything goes through
big tiles and a zoom. In our live tests on one person, calibration quality varied a lot
(175 to 323 px), and typing is still slow. See
[desktop/ACCURACY.md](desktop/ACCURACY.md) and the limitations in the user guide.

## Privacy and safety

- Camera frames are processed on the computer and never stored or sent anywhere.
- The only network features are optional: AI suggestions (they send a screenshot and the
  screen's button labels to Anthropic's API, only when you ask for them), carer alerts (a
  message to the address you configure), and the one-time face-model download when running
  from source.
- A second face in view locks control. A photo held up to the camera doesn't work (it never
  blinks).
- Payments are never made with a single look. A gaze slider and a scam warning are needed.
- Send/Delete need a deliberate long blink. EMERGENCY has a 5 s countdown that you can
  cancel.

## Licence

**No licence has been chosen for this repository yet**, so all rights are reserved by
default. The project owner should add a `LICENSE` file. Third-party components and their
licences are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
