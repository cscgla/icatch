// Caregiver view, kept on this device only:
// - usage per day: selections, minutes on, help calls;
// - accuracy at each calibration, so a caregiver can see whether it is getting worse
//   (camera moved, lighting changed);
// - a settings code: the caregiver sets things up on their own device, copies the code,
//   sends it by any messenger, and it is pasted in on the user's device. "Remote" set-up
//   without any server: nothing here touches the network.
const KEY = "gazectl.stats", DAYS = 30;
const SETTINGS = ["gazectl.dwell", "gazectl.source.choice", "gazectl.opt.confirmRisky", "gazectl.opt.picker",
  "gazectl.opt.keyboard", "gazectl.opt.reading", "gazectl.opt.speak", "gazectl.opt.metrics"];

const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
function read() { try { return JSON.parse(localStorage.getItem(KEY) || "null") || { days: {}, cal: [] }; } catch { return { days: {}, cal: [] }; } }
function write(s) {
  const keep = Object.keys(s.days).sort().slice(-DAYS); s.days = Object.fromEntries(keep.map((k) => [k, s.days[k]]));
  s.cal = s.cal.slice(-50);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ }
}

export function count(what, n = 1) {
  const s = read(), d = (s.days[day()] ||= { selections: 0, minutes: 0, help: 0 });
  d[what] = (d[what] || 0) + n; write(s);
}
export function calibrated(px) { const s = read(); s.cal.push({ t: Date.now(), px: Math.round(px) }); write(s); }
export function stats() { return read(); }

/** Short text code holding the settings (no calibration, nothing personal). */
export function exportSettings() {
  const o = {}; for (const k of SETTINGS) { const v = localStorage.getItem(k); if (v != null) o[k.slice(8)] = v; }
  return "GZ1-" + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
}
/** Applies a code from exportSettings(); returns the names set (throws on a bad code). */
export function importSettings(code) {
  const m = /^GZ1-([A-Za-z0-9+/=]+)$/.exec(String(code).trim());
  if (!m) throw new Error("Not a gazectl settings code");
  const o = JSON.parse(decodeURIComponent(escape(atob(m[1])))), set = [];
  for (const k of SETTINGS) if (typeof o[k.slice(8)] === "string") { localStorage.setItem(k, o[k.slice(8)]); set.push(k.slice(8)); }
  return set;
}
