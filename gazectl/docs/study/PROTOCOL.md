# Two-week remote usability study: protocol (ready to run; not run)

**Goal.** Find out whether people who need eye control can use gazectl at home for two
weeks:
- What do they do with it?
- How fast and how accurately?
- What makes them stop?

**Who.** 8–12 adults (18+) who use, or could use, eye control (for example ALS/MND, SCI,
cerebral palsy, stroke), each with a caregiver if they want one. We also include 4 people
without motor problems, as a baseline.

**Exclusions.**
- Photosensitive epilepsy.
- No webcam or computer at home (we lend one).
- Unable to give consent, unless a legally authorised representative consents and the
  participant assents.

## Before

1. Information sheet and consent: `CONSENT.md`.
   - It can be read aloud.
   - Consent can be given by eye on the Yes / No page, then confirmed by the witness's
     signature.
2. A 30-minute video call:
   - install;
   - the practice tutorial;
   - pursuit calibration;
   - the caregiver PIN is set.
3. Baseline questionnaire:
   - current method of access;
   - System Usability Scale (SUS) of that method;
   - NASA-TLX.

## During (14 days)

- Use as much or as little as they like. No set tasks except the 10-minute check.
- **Day 1, 7 and 14 check (10 min, on a call):**
  - a Fitts ring task: 16 targets, 2 sizes;
  - copy 3 phrases with the keyboard;
  - say 5 phrases with Talk;
  - 10 Yes / No answers.
- **Data.**
  - Only the opt-in usage counts: minutes, selections, wrong selections undone,
    calibrations and fatigue prompts. These are sent to the study endpoint (metricsUrl).
  - No video, frames, landmarks, text typed or pages visited.
  - The participant can switch the counts off at any time in Options.
- A diary: one optional line a day (spoken, typed or by the caregiver).
- **Safety.** Call for help is tested on day 1 with the caregiver. Adverse events (eye
  strain, headache, distress) are recorded and reported within 24 h. Anyone can stop at
  any time with no reason.

## After

- SUS for gazectl.
- NASA-TLX.
- A 20-minute interview (topic guide below).
- They keep the software. Loaned hardware is collected.

**Measures and analysis.**

| measure | from |
|---|---|
| Primary: still using it on days 10–14 (minutes per day > 5) | usage counts |
| Throughput (bits/s), error rate | Fitts check, day 1 vs 14 |
| Words per minute (keyboard and Talk) | checks |
| SUS, NASA-TLX vs their usual method | questionnaires |
| Reasons for stopping, things they liked | diary, interview (thematic analysis) |

- Descriptive statistics and paired Wilcoxon tests (day 1 vs 14).
- Too small for anything stronger; report each participant as well as medians.

**Interview topics.**
1. What they used it for.
2. When it let them down.
3. Calibration and tiredness.
4. Speech and Talk.
5. Trust and privacy.
6. What they would change.

**Ethics.** Approval from the investigator's ethics board is needed before recruiting.
The data is kept for 2 years under a participant code, and deleted on request.

**Payment.** A voucher per week; the amount is set by the investigator. Paid in full even
if they stop early.
