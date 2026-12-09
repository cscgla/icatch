# gazectl: eye control with the camera you already have

**Problem.** People with ALS, cerebral palsy, spinal-cord injury or a stroke often can't
use a mouse, keyboard or touchscreen:
- Dedicated eye trackers are expensive (check current local prices before quoting) and
  work only on the device they're set up on.
- Websites and phone apps are rarely built for gaze, so even people who own a tracker
  struggle with dense pages, payments and typing.

**Product.** Webcam eye control in three forms:
- **Web SDK** (`@gazectl/web`): any site adds an "Eye control" switch in three lines.
- **Windows app**: controls the whole PC.
- **Android app**: an accessibility service.

**Everything runs on the device.**

**Why it works with a webcam's accuracy:**
- **Accuracy:** about 2.7° after the user moves (≈110 px on a laptop), measured offline
  on the MPIIFaceGaze dataset; 4.8° before the eye model and learning from clicks.
- **Design for the error:** targets snap, crowded links become big "Which one?" tiles,
  and risky actions get Confirm / Cancel.
  - In simulation, accidental payments dropped from 0.73 per minute to 0.
- **Typing:** a 6-key gaze keyboard with word prediction that learns.
  - In simulation, 2.76 → 4.35 words per minute.

**Trust:**
- Video never leaves the device.
- WCAG 2.2 AA (automated audit).
- English, 中文, Melayu and தமிழ் (translations awaiting native review).
- Works offline.

**For:** people with motor disabilities and their caregivers; organisations whose
services must be accessible (government digital services, banks, hospitals).

**Status:**
- Working prototypes on web, Windows and Android.
- CI on every change.
- Release builds prepared, not yet published.

**Next:**
- A usability study with users (protocol ready, not yet run).
- Native-speaker review of the translations.
- Choose the licence.
- Publish.

**Ask:** pilot partners (a hospital rehab unit, an SG Enable partner, one public
e-service) and feedback from people who use eye control every day.
