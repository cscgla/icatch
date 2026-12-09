// Opt-in anonymous accuracy metrics. Nothing is sent unless BOTH are true:
//   1. the site set a `metricsUrl` (GazeCtl.configure({ metricsUrl })), and
//   2. the user ticked "Share anonymous accuracy numbers" (off by default).
// One small report after each calibration. It holds only the numbers listed in FIELDS:
// never camera frames, face landmarks, gaze positions, page content, URLs or any ID.
export const CONSENT = "gazectl.opt.metrics";
const FIELDS = ["sdk", "source", "model", "eyeModel", "accuracyPx", "screenW", "screenH", "dwellS", "learnedClicks", "lang"];

/** The report, with numbers rounded so it can't be used to tell users apart. */
export function buildReport(r) {
  const out = {};
  for (const k of FIELDS) if (r[k] !== undefined && r[k] !== null) out[k] = r[k];
  if (typeof out.accuracyPx === "number") out.accuracyPx = Math.round(out.accuracyPx / 10) * 10;
  for (const k of ["screenW", "screenH"]) if (typeof out[k] === "number") out[k] = Math.round(out[k] / 100) * 100;
  if (typeof out.learnedClicks === "number") out.learnedClicks = Math.min(out.learnedClicks, 50);
  return out;
}

export function consented() { try { return localStorage.getItem(CONSENT) === "1"; } catch { return false; } }

/** Sends the report if the site and the user both opted in; returns what was sent (or null). */
export function report(url, fields) {
  if (!url || !consented()) return null;
  const body = buildReport(fields);
  try { navigator.sendBeacon?.(url, new Blob([JSON.stringify(body)], { type: "application/json" })); } catch { /* best effort */ }
  return body;
}
