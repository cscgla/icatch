// Offline simulator for the web SDK's selection features (the web counterpart of the
// desktop's tools/select_sim.py, zoom_sim.py and reading_sim.py). The pipeline is the
// SDK's own code (Median, Fixation, snap, Dwell from core.js; parity.js); only the eye
// tracker is replaced by a gaze model sized from tools/mpii_eval.mjs:
//   where a look lands = target centre + this session's systematic error (offset, gain)
//                        + a per-look random error, re-drawn when the user re-aims
//   each frame adds jitter; 150 ms saccades between looks; 30 frames/s.
// Error sizes: the web pipeline's median error after moving with learning from clicks is
// 111 px on a 1280 x 800 screen (2.73 deg); split as below so the radial median matches.
// Run: node tools/sim.mjs <risky|zoom|keyboard|reading|site> [seeds]
import { Median, Fixation, snap, Dwell, median, RISKY, FatigueMonitor } from "../src/core.js";
import { Predictor, KEY_GROUPS, ReadingScroller, crowded } from "../src/parity.js";

const W = 1280, H = 800, FPS = 30, DT = 1 / FPS;
const SYS = 45, LOOK = 70, JIT = 14, REAIM_S = 2.5, GIVEUP_S = 12;

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); }

/** One simulated user + the SDK pipeline. tiles(): the targets on screen right now. */
class Session {
  constructor(seed, dwellS = 1.0) {
    this.r = rng(seed); const g = () => gauss(this.r);
    this.sys = { ox: g() * SYS, oy: g() * SYS, gx: 1 + g() * 0.06, gy: 1 + g() * 0.06 };
    this.t = 0; this.gaze = { x: W / 2, y: H / 2 };
    this.med = new Median(5); this.fix = new Fixation(60); this.dwell = new Dwell(dwellS); this.snapped = null;
    this.jit = 1;   // jitter multiplier (fatigue sim)
  }
  aim(p) {
    const g = () => gauss(this.r), s = this.sys;
    return { x: W / 2 + (p.x - W / 2) * s.gx + s.ox + g() * LOOK, y: H / 2 + (p.y - H / 2) * s.gy + s.oy + g() * LOOK };
  }
  /** Look at point p (intended) until a selection happens or giveUp s pass.
   *  -> {hit, dt} (hit null on timeout). radius: snap radius (the SDK uses cvPx). */
  lookAt(p, tiles, { radius = 111, giveUp = GIVEUP_S, onFrame } = {}) {
    const t0 = this.t; let land = this.aim(p), from = { ...this.gaze }, start = this.t, reaim = this.t + REAIM_S;
    this.dwell.reset();
    while (this.t - t0 < giveUp) {
      this.t += DT;
      if (this.t > reaim) { from = { ...this.gaze }; land = this.aim(p); start = this.t; reaim = this.t + REAIM_S; }
      const k = Math.min(1, (this.t - start) / 0.15);
      this.gaze = { x: from.x + (land.x - from.x) * k + gauss(this.r) * JIT * this.jit, y: from.y + (land.y - from.y) * k + gauss(this.r) * JIT * this.jit };
      const m = this.med.push(this.gaze.x, this.gaze.y), c = this.fix.update(m.x, m.y, this.t);
      onFrame?.(c, this.t, this.fix.fixating, this.gaze);
      const ts = tiles();
      this.snapped = snap(c.x, c.y, ts, radius, this.snapped);
      const hit = this.dwell.update(this.t, this.snapped, c.x, c.y, this.fix.fixating);
      if (hit) return { hit, dt: this.t - t0 };
    }
    return { hit: null, dt: this.t - t0 };
  }
  idle(s) { this.t += s; }
}

const centre = (t) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2 });
const seedsArg = +(process.argv[3] || 6);
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;

// ---------------------------------------------------------------- risky actions
// A shop page: 8 buttons 220x90, one "Pay now". 40 intended clicks, 1 in 5 on Pay.
// "2x": Pay needs twice the dwell (current SDK). "confirm": Pay at normal dwell opens a
// Confirm / Cancel pair of big tiles; a user who meant Pay looks at Confirm, else Cancel.
function risky(mode, seed) {
  const s = new Session(seed), r = s.r, labels = ["Home", "Cart", "Pay now", "Help", "Orders", "Profile", "Back", "Search"];
  const page = labels.map((label, i) => ({ id: label, label, x: 120 + (i % 4) * 270, y: 260 + Math.floor(i / 4) * 200, w: 220, h: 90, risky: mode === "2x" && RISKY.test(label) }));
  const conf = [{ id: "confirm", label: "Confirm", x: 340, y: 560, w: 260, h: 140 }, { id: "cancel", label: "Cancel", x: 680, y: 560, w: 260, h: 140 }];
  let falsePay = 0, wrong = 0, payT = [], n = 0;
  for (let k = 0; k < 40; k++) {
    const want = r() < 0.2 ? page[2] : page[[0, 1, 3, 4, 5, 6, 7][Math.floor(r() * 7)]];
    let done = false, t0 = s.t;
    for (let a = 0; a < 4 && !done; a++) {
      const { hit } = s.lookAt(centre(want), () => page);
      if (!hit) break;
      if (hit.id === "Pay now" && mode === "confirm") {
        const meant = want.id === "Pay now";
        const c = s.lookAt(centre(meant ? conf[0] : conf[1]), () => conf);
        if (c.hit?.id === "confirm") { if (!meant) falsePay++; else done = true; }
        continue;
      }
      if (hit.id === want.id) { done = true; break; }
      if (hit.id === "Pay now") falsePay++; else wrong++;
      s.idle(1.0);   // notices, goes back
    }
    if (want.id === "Pay now" && done) payT.push(s.t - t0);
    n++;
  }
  const min = s.t / 60;
  return { falsePayPerMin: falsePay / min, wrongPerMin: wrong / min, payS: avg(payT), minutes: min };
}

// ---------------------------------------------------------------- dense links
// A news page: links 18 px tall, 32 px line pitch, three columns 360 px wide. "snap":
// the SDK now (dwell on the snapped link clicks it). "picker": when 2+ links are within
// the gaze error of the snapped one, the dwell opens big tiles for those links instead.
function zoom(mode, seed, dwellS = 1.0) {
  const s = new Session(seed, dwellS), r = s.r, links = [];
  for (let c = 0; c < 3; c++) for (let i = 0; i < 20; i++) links.push({ id: `l${c}-${i}`, label: "link", x: 60 + c * 400, y: 80 + i * 32, w: 300 + ((i * 7) % 60), h: 18 });
  let right = 0, wrongN = 0, none = 0, tRight = [];
  for (let k = 0; k < 40; k++) {
    const want = links[Math.floor(r() * links.length)], t0 = s.t;
    const { hit } = s.lookAt(centre(want), () => links);
    if (!hit) { none++; continue; }
    let pick = hit;
    if (mode === "picker") {
      const c = centre(hit), near = crowded(c.x, c.y, links, 111);
      if (near.length >= 2) {
        const tiles = near.map((t, i) => ({ id: t.id, label: t.id, x: 140 + (i % 3) * 340, y: 220 + Math.floor(i / 3) * 220, w: 300, h: 160 }));
        const tw = tiles.find((t) => t.id === want.id) || { x: 1180, y: 700, w: 80, h: 80, id: "none" };   // not offered: look at Close
        const close = { id: "close", label: "Close", x: 1150, y: 680, w: 120, h: 100 };
        const p = s.lookAt(centre(tw.id === "none" ? close : tw), () => [...tiles, close]);
        pick = p.hit && p.hit.id !== "close" ? links.find((l) => l.id === p.hit.id) : null;
        if (!pick) { none++; continue; }
      }
    }
    if (pick.id === want.id) { right++; tRight.push(s.t - t0); } else wrongN++;
  }
  return { right: right / 40, wrong: wrongN / 40, none: none / 40, sPerRight: avg(tRight) };
}

// ---------------------------------------------------------------- keyboard
const HELDOUT = ["my back hurts", "can i have some tea", "please turn me over", "i feel sick", "where is my phone",
  "call the nurse please", "i am cold", "can you close the door", "i want to go home", "what is for dinner"];
// "letters": the SDK today has no keyboard, so the baseline is a plain on-screen QWERTY
// (keys ~118 x 100 px) with the same 4 word predictions. "onestep": the desktop's one-step
// group keyboard (6 big group tiles, decode, predictions, Spell... for unknown words).
function keyboard(mode, seed, learn = true, repeat = false) {
  const s = new Session(seed), pred = new Predictor(), tiles = [];
  const predRow = (labels) => labels.map((w, i) => ({ id: "p:" + w, label: w, x: 20 + i * 250, y: 20, w: 230, h: 110 }));
  const mk = (rows, top, h) => rows.flatMap((row, ri) => row.map((label, i) => ({ id: "k:" + label, label, x: 20 + i * ((W - 40) / row.length), y: top + ri * (h + 14), w: (W - 40) / row.length - 14, h })));
  let chars = 0, falseSel = 0, done = 0, failed = 0;
  const QW = ["qwertyuiop", "asdfghjkl'", "zxcvbnm?"].map((r) => [...r]);
  const phrases = repeat ? HELDOUT.flatMap((p) => [p, p]) : HELDOUT;
  for (const phrase of phrases.slice(0, seedsArg > 6 ? 20 : 20)) {
    let typed = "", seq = [], guard = 0;
    while (typed.trim() !== phrase && guard++ < 80 && s.t < 3600) {
      const rest = phrase.slice(typed.length), wordLeft = rest.split(" ")[0], wordDone = typed.endsWith(" ") || !typed;
      const curWord = phrase.slice(0, typed.length + wordLeft.length).split(" ").pop();
      let ts, want;
      if (mode === "letters") {
        const pw = pred.suggest(typed);
        ts = [...predRow(pw), ...mk(QW, 160, 110), { id: "k: ", label: "space", x: 200, y: 650, w: 600, h: 110 }, { id: "k:⌫", label: "⌫", x: 840, y: 650, w: 240, h: 110 }];
        if (!phrase.startsWith(typed)) want = ts.find((t) => t.id === "k:⌫");
        else want = (wordLeft && pw.includes(curWord) && ts.find((t) => t.id === "p:" + curWord)) || ts.find((t) => t.id === "k:" + (rest[0] || " "));
      } else {
        const opts = seq.length ? pred.decode(typed, seq) : pred.suggest(typed);
        ts = [...predRow(opts), ...mk([KEY_GROUPS.slice(0, 3), KEY_GROUPS.slice(3)], 160, 180), { id: "k: ", label: "space", x: 200, y: 560, w: 500, h: 110 }, { id: "k:⌫", label: "⌫", x: 740, y: 560, w: 240, h: 110 }];
        const fullWord = phrase.split(" ")[typed.trim() ? typed.trim().split(" ").length - (typed.endsWith(" ") ? 0 : 1) : 0] || "";
        if (!phrase.startsWith(typed) || !seq.every((g, i) => g.includes(fullWord[i]))) want = ts.find((t) => t.id === "k:⌫");
        else if (opts.includes(fullWord) && !typed.endsWith(fullWord)) want = ts.find((t) => t.id === "p:" + fullWord);
        else if (seq.length >= fullWord.length && pred.decode(typed, seq, 1)[0] === fullWord) want = ts.find((t) => t.id === "k: ");
        else if (seq.length >= fullWord.length) want = ts.find((t) => t.id === "k:⌫");   // decoder can't reach it: give up below
        else { const c = fullWord[seq.length]; const g = KEY_GROUPS.find((gg) => gg.includes(c)); want = g ? ts.find((t) => t.id === "k:" + g) : null; }
        if (!want || guard > 70) { failed++; break; }
      }
      const { hit } = s.lookAt(centre(want), () => ts);
      if (!hit) continue;
      if (hit.id !== want.id) falseSel++;
      const lab = hit.label;
      if (hit.id === "k:⌫") { if (seq.length) seq.pop(); else typed = typed.slice(0, -1); }
      else if (hit.id === "k: ") { typed += (seq.length ? pred.decode(typed, seq, 1)[0] || "" : "") + " "; seq = []; }   // space accepts the decoded word
      else if (hit.id.startsWith("p:")) { typed = typed.slice(0, typed.length - (typed.endsWith(" ") || !typed ? 0 : (typed.split(" ").pop().length))) + lab + " "; seq = []; }
      else if (mode === "letters") typed += lab;
      else seq.push(lab);
    }
    if (process.env.DBG) console.log(mode, JSON.stringify(typed), seq, guard);
    if (learn) pred.learn(phrase);
    if (typed.trim() === phrase) chars += phrase.length; done++;
  }
  const min = s.t / 60;
  return { wpm: chars / 5 / min, falsePerMin: falseSel / min, failed };
}
function fullWordAt(phrase, typed) { const n = typed.trim() ? typed.trim().split(" ").length - (typed.endsWith(" ") ? 0 : 1) : 0; return phrase.split(" ")[n] || ""; }

// ---------------------------------------------------------------- reading
// 120 lines of text, 32 px apart, 2.4 s per line (reading_sim.py). "strip": the reader
// looks at the ▼ tile at the right edge (always on screen in the web SDK) when the next
// line is off-screen; "reading": ReadingScroller scrolls by itself.
function reading(mode, seed) {
  const s = new Session(seed), LINE = 32, LINE_S = 2.4, N = 120, rs = new ReadingScroller(H); rs.on = mode === "reading";
  const down = { id: "gz:down", label: "▼", x: W - 110, y: H / 2 + 10, w: 96, h: 110, repeat: true };
  let scrollY = 0, lost = 0, notReading = 0;
  for (let i = 0; i < N; i++) {
    let y = 60 + i * LINE - scrollY;
    if (y > H - 40) {   // must scroll
      if (mode === "strip") {
        const t0 = s.t;
        while (60 + i * LINE - scrollY > H / 2) { const { hit } = s.lookAt(centre(down), () => [down], { giveUp: 6 }); if (hit) scrollY += Math.round(H * 0.4); else break; }
        notReading += s.t - t0;
      } else { const t0 = s.t; s.idle(1.0); notReading += s.t - t0; lost++; }
      y = 60 + i * LINE - scrollY;
    }
    const tEnd = s.t + LINE_S;
    while (s.t < tEnd) {
      s.t += DT;
      const gy = y + gauss(s.r) * (LOOK * 0.6) + s.sys.oy;
      const px = rs.update(s.t, gy);
      if (px) { scrollY += px; y -= px; if (y < 0) lost++; }
    }
  }
  return { minutes: s.t / 60, notReadingS: notReading, linesLost: lost };
}

// ---------------------------------------------------------------- per-site dwell
// The same user on a dense news site (zoom sim, picker on) and on a big-button app (risky
// sim layout): one global dwell vs a per-site dwell.
function site(dwellDense, dwellBig, seed) {
  const z = zoom("picker", seed, dwellDense);
  const s = new Session(seed + 99, dwellBig), r = s.r, page = Array.from({ length: 8 }, (_, i) => ({ id: "b" + i, label: "b", x: 120 + (i % 4) * 270, y: 260 + Math.floor(i / 4) * 200, w: 220, h: 90 }));
  let ok = 0, bad = 0;
  for (let k = 0; k < 40; k++) { const want = page[Math.floor(r() * 8)]; const { hit } = s.lookAt(centre(want), () => page); if (hit?.id === want.id) ok++; else if (hit) bad++; }
  return { denseRight: z.right, denseWrong: z.wrong, denseS: z.sPerRight, bigS: s.t / Math.max(ok, 1), bigWrong: bad / 40 };
}

// ---------------------------------------------------------------- fatigue
// 30 minutes on a page of 8 buttons (220x90): 6 intended clicks, then the eyes rest for 4 s
// somewhere on the page (thinking, reading), which can select by accident. From minute 10
// the user tires: jitter grows to TIRED x by minute 15 (and stays). "fixed": dwell 1.0 s
// throughout. "adaptive": FatigueMonitor -> dwell 1.3 s while tired (and back).
// "fresh": the same 30 min with no fatigue (false alarms of the monitor).
const TIRED = +(process.env.TIRED || 1.8);
function fatigue(mode, seed) {
  const s = new Session(seed), r = s.r, mon = new FatigueMonitor();
  const page = Array.from({ length: 8 }, (_, i) => ({ id: "b" + i, label: "b", x: 120 + (i % 4) * 270, y: 200 + Math.floor(i / 4) * 300, w: 220, h: 90 }));
  const st = { falseTired: 0, okTired: 0, tTired: 0, tiredMin: 0, alarmFresh: 0, detectAt: null };
  const onFrame = (c, t, fix, raw) => {
    if (mon.push(raw.x, raw.y, t, fix) && mode === "adaptive") s.dwell.dwellS = mon.tired ? +(process.env.SLOW || 1.3) : 1.0;
    if (mon.tired && st.detectAt == null) st.detectAt = t / 60;
  };
  while (s.t < 1800) {
    const m = s.t / 60;
    s.jit = mode === "fresh" || m < 10 ? 1 : 1 + (TIRED - 1) * Math.min(1, (m - 10) / 5);
    const tiredPhase = m >= 15;
    for (let k = 0; k < 6; k++) {
      const want = page[Math.floor(r() * 8)], t0 = s.t, { hit } = s.lookAt(centre(want), () => page, { onFrame });
      if (tiredPhase && hit?.id === want.id) { st.okTired++; st.tTired += s.t - t0; }
      if (hit && hit.id !== want.id) { if (tiredPhase) st.falseTired++; s.idle(1.0); }
    }
    // resting stare: a random point; anything selected is a false selection
    const rest = { x: 100 + r() * (W - 200), y: 150 + r() * (H - 300) };
    const { hit } = s.lookAt(rest, () => page, { giveUp: 4, onFrame });
    if (hit && tiredPhase) st.falseTired++;
    if (hit && (mode === "fresh" || m < 10)) st.alarmFresh += 0;   // (false selections when fresh are the same in all modes)
  }
  return { falsePerMinTired: st.falseTired / 15, sPerClickTired: st.tTired / Math.max(1, st.okTired), detectMin: st.detectAt ?? -1 };
}

const what = process.argv[2], seeds = Array.from({ length: seedsArg }, (_, i) => i + 1);
const mean = (fn) => { const rs = seeds.map(fn), o = {}; for (const k of Object.keys(rs[0])) o[k] = +avg(rs.map((x) => x[k])).toFixed(3); return o; };
if (what === "risky") for (const m of ["2x", "confirm"]) console.log(m, mean((sd) => risky(m, sd)));
if (what === "zoom") for (const m of ["snap", "picker"]) console.log(m, mean((sd) => zoom(m, sd)));
if (what === "keyboard") for (const [m, rep] of [["letters", false], ["onestep", false], ["letters", true], ["onestep", true]]) console.log(m, rep ? "repeat" : "new", mean((sd) => keyboard(m, sd, !process.env.NOLEARN, rep)));
if (what === "reading") for (const m of ["strip", "reading"]) console.log(m, mean((sd) => reading(m, sd)));
if (what === "fatigue") for (const m of ["fresh", "fixed", "adaptive"]) console.log(m, mean((sd) => fatigue(m, sd)));
if (what === "site") for (const [a, b] of [[1.0, 1.0], [1.3, 1.0], [1.0, 0.8], [1.3, 0.8]]) console.log(`dense ${a}s big ${b}s`, mean((sd) => site(a, b, sd)));
