// Pure logic for the desktop features brought to the web (keyboard, reading mode, zoom
// picker, site profiles): no DOM, so tools/sim.mjs can measure each one offline.
import { BASE, CORPUS, DECODE_EXTRA, KEY_GROUPS } from "./words.js";
export { KEY_GROUPS };

// ------------------------------------------------------------- word prediction
// Port of the desktop's gazectl/predict.py with its measured weights: personal words
// count 0.3 per use and personal word pairs 2.0 (higher made new sentences slower).
const USER_W = 0.3, USER_BIGRAM_W = 2.0, PRIOR_BIGRAM = 2.0, MIN_PHRASE_PREFIX = 2;
const words = (t) => t.toLowerCase().match(/[\w']+/g) || [];
export class Predictor {
  /** store: {get(), set(obj)} for the personal history (localStorage in the page). */
  constructor(store = null) {
    this.store = store;
    const d = store?.get() || {};
    this.user = d.user || {}; this.bigram = d.bigram || {}; this.phrases = d.phrases || {};
    this.base = {}; BASE.forEach((w, i) => (this.base[w] = (BASE.length - i) / BASE.length));
    this.prior = {};
    for (const line of CORPUS) {
      const ws = line.split(/\s+/).filter(Boolean);
      ws.forEach((w) => (this.base[w] ??= 0.05));
      ws.slice(1).forEach((b, i) => { const a = ws[i]; (this.prior[a] ||= {})[b] = (this.prior[a][b] || 0) + 1; });
    }
  }
  scores(prev) {
    const s = { ...this.base };
    for (const [w, c] of Object.entries(this.user)) s[w] = (s[w] || 0) + USER_W * c;
    for (const [w, c] of Object.entries(this.bigram[prev] || {})) s[w] = (s[w] || 0) + USER_BIGRAM_W * c;
    const pb = this.prior[prev] || {}, tot = Object.values(pb).reduce((a, b) => a + b, 0);
    for (const [w, c] of Object.entries(pb)) s[w] = (s[w] || 0) + PRIOR_BIGRAM * c / tot;
    return s;
  }
  suggest(text, n = 4) {
    const ws = words(text), partial = !text || text.endsWith(" ") ? "" : ws.at(-1) || "";
    const prev = partial ? ws.at(-2) || "" : ws.at(-1) || "", s = this.scores(prev);
    return Object.keys(s).sort((a, b) => s[b] - s[a]).filter((w) => w.startsWith(partial) && w !== partial).slice(0, n);
  }
  /** One-step group typing: words whose first letters fall in the chosen groups. */
  decode(text, seq, n = 4) {
    const ws = words(text), prev = ws.length && (!text || text.endsWith(" ")) ? ws.at(-1) : "", s = this.scores(prev), k = seq.length;
    for (const w of DECODE_EXTRA) s[w] ??= 0.01;
    return Object.keys(s).filter((w) => w.length >= k && [...seq].every((g, i) => g.includes(w[i])))
      .sort((a, b) => (a.length !== k) - (b.length !== k) || s[b] - s[a]).slice(0, n);
  }
  suggestPhrases(text, n = 2) {
    const pre = text.trim().toLowerCase();
    if (pre.length < MIN_PHRASE_PREFIX) return [];
    return Object.entries(this.phrases).sort((a, b) => b[1] - a[1]).map(([p]) => p)
      .filter((p) => p.toLowerCase().startsWith(pre) && p.toLowerCase() !== pre).slice(0, n);
  }
  learn(sentence) {
    const t = sentence.trim();
    if (t.length > 1 && t.length <= 120) this.phrases[t] = (this.phrases[t] || 0) + 1;
    const ws = words(t);
    ws.forEach((w) => (this.user[w] = (this.user[w] || 0) + 1));
    ws.slice(1).forEach((b, i) => { const a = ws[i]; (this.bigram[a] ||= {})[b] = (this.bigram[a][b] || 0) + 1; });
    this.store?.set({ user: this.user, bigram: this.bigram, phrases: this.phrases });
  }
}

// ------------------------------------------------------------- reading mode
/** Port of gazectl/reading.py: when the gaze rests in the bottom third for 0.8 s, scroll
 *  a third of the screen; 1.5 s cool-down so the eyes find their line again. */
export class ReadingScroller {
  constructor(h) { Object.assign(this, { h, on: false, paused: false, since: null, next: 0 }); }
  update(t, y) {
    if (!this.on || this.paused || y == null || t < this.next) { this.since = null; return 0; }
    if (y < this.h * (2 / 3)) { this.since = null; return 0; }
    this.since ??= t;
    if (t - this.since < 0.8) return 0;
    this.since = null; this.next = t + 1.5;
    return Math.round(this.h / 3);
  }
}

// ------------------------------------------------------------- zoom picker
/** Targets too close together to tell apart at this gaze error: the ones within
 *  radius of the gaze point, nearest first (max n). Two or more -> offer a picker of big
 *  tiles instead of clicking the snapped one (desktop zoom.py / "Which one?"). */
export function crowded(x, y, targets, radius, n = 6) {
  const d = (t) => Math.hypot(Math.max(t.x - x, 0, x - t.x - t.w), Math.max(t.y - y, 0, y - t.y - t.h));
  return targets.map((t) => [d(t), t]).filter(([dd]) => dd <= radius).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, t]) => t);
}
