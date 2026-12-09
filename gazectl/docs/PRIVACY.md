# gazectl privacy notice

**In short: the camera picture never leaves your device.** gazectl works out where you
are looking on your own computer or phone. It does not send video, photos, your face or
where you look to us or to anyone else.

## What gazectl uses, and where it stays

| data | used for | where it is kept | leaves the device? |
|---|---|---|---|
| Camera frames | finding your face and eyes, about 30 times a second | memory only, dropped after each frame | **never** |
| Face points and eye picture | working out where you look | memory only | **never** |
| Calibration (a few numbers per screen position) | accuracy | this browser (localStorage) / app data folder | never |
| Learned clicks, learned words | gets more accurate and types faster for you | this browser / app data folder | never |
| Settings (dwell time, options, language) | your choices | this browser / app data folder | never |

To delete it all:
- web: turn eye control off and clear the site's data;
- desktop: delete `%APPDATA%\gazectl`;
- Android: Settings › Apps › gazectl › Clear storage.

## Things that use the network, and only when you choose them

| feature | sends | when |
|---|---|---|
| Web: the tracker files | nothing about you; downloads the model files from the website you are on | first use |
| Desktop: AI features (describe screen, smart replies) | the text or screenshot you asked about, to the AI service configured by whoever set up the app | only when you pick that tile |
| Desktop: emergency alert | a short alert message, to the address your caregiver set | only when you trigger it |
| Desktop: auto-update | a request for the latest version number (no data about you) | at start, if an update address is configured (none by default) |
| Web: anonymous accuracy numbers | the rounded numbers below, nothing else | only if the website enabled it **and** you ticked "Share anonymous accuracy numbers" (off by default) |

What the anonymous accuracy report holds:
- the SDK version;
- the tracker type and model name;
- whether the eye model was used;
- calibration error, rounded to 10 px;
- screen size, rounded to 100 px;
- dwell time;
- the number of learned clicks (capped at 50);
- the interface language.

It never holds video, face points, where you looked, page content, web addresses or any
identifier. The rules are in `web/src/metrics.js`, and a unit test checks them.

## Camera access
- The camera turns on only after you switch eye control on.
- It turns off when you switch it off, use Pause, or press Esc three times.
- Browsers show their camera indicator the whole time it is on.

## For website owners
A site using `@gazectl/web` does not receive camera data. Your own privacy notice can
use the first table above. If you set `metricsUrl`, say so in your notice and link to
this page.

_This notice describes the software's behaviour. It is not legal advice; check it
against the laws that apply to you (e.g. Singapore's PDPA) before release._
