// Offline accuracy bench for the web SDK on MPIIFaceGaze, same protocol as the desktop's
// tools/dataset_eval.py so the numbers compare: per person, calibrate once (3x3 dots, the
// 8 frames nearest each dot on the day with most data), then score
//   same  = rest of that day, other = every other day (moved, new light),
//   recal = other days after learning from their first 20 frames as confirmed clicks.
// Input: desktop/tools/export_web_eval.py output (kept OUTSIDE the repo: CC BY-NC-SA).
// Run: node tools/mpii_eval.mjs <dir with pNN.json> [models] [variants]
import { readFileSync, readdirSync } from "node:fs";
import { features, Calibration, median } from "../src/core.js";
import * as core from "../src/core.js";

const dir = process.argv[2], models = (process.argv[3] || "axis").split(","), variants = (process.argv[4] || "").split(",").filter(Boolean);
const PER_DOT = 8, RADIUS = 0.12, RECAL_N = 20;

function load(file) {
  const d = JSON.parse(readFileSync(file, "utf8").replace(/NaN/g, "null"));
  for (const fr of d.frames) {
    const pts = []; for (const [k, [x, y]] of Object.entries(fr.p)) pts[+k] = { x, y };
    fr.f = features(pts, fr.m); fr.f.cnn = fr.cnn.map((x) => x ?? NaN); fr.f.hid = fr.hid.map((x) => x ?? NaN);
  }
  return d;
}

function err(d, P, rows) {
  const [W, H] = d.screen, [Wmm, Hmm] = d.mm;
  return rows.map((fr, i) => {
    const dx = P[i].x - fr.t[0], dy = P[i].y - fr.t[1];
    const cm = Math.hypot(dx * Wmm / W, dy * Hmm / H) / 10;
    return { px: Math.hypot(dx, dy), deg: Math.atan2(cm, fr.dist) * 180 / Math.PI };
  });
}

function run(d, model, v) {
  const ok = d.frames.filter((fr) => fr.f.ear > 0.12 && (!model.startsWith("geo") || fr.f.dist > 0) && (!model.includes("cnn") || fr.f.cnn.every(Number.isFinite)));
  const days = [...new Set(ok.map((fr) => fr.day))].sort((a, b) => ok.filter((f) => f.day === b).length - ok.filter((f) => f.day === a).length);
  const [W, H] = d.screen, diag = Math.hypot(W, H);
  for (const day of days) {
    const pool = ok.filter((fr) => fr.day === day), used = new Set(), samples = [];
    for (const [x, y] of core.grid(W, H, 3, 3, 0.08).map((p) => [p.x, p.y])) {
      const near = pool.map((fr) => [Math.hypot(fr.t[0] - x, fr.t[1] - y), fr]).sort((a, b) => a[0] - b[0])
        .slice(0, PER_DOT).filter(([dd]) => dd < RADIUS * diag).map(([, fr]) => fr);
      if (near.length < 3) break;
      near.forEach((fr) => { used.add(fr); samples.push({ f: fr.f, x, y }); });
    }
    if (new Set(samples.map((s) => s.x + "," + s.y)).size < 9) continue;
    const cal = Calibration.fit(samples, model), ctx = { cal, samples, W, H, v };
    const pred = (rows, fn = (fr) => cal.predict(fr.f)) => rows.map(fn);
    const same = pool.filter((fr) => !used.has(fr)), other = ok.filter((fr) => fr.day !== day);
    const out = { same: err(d, pred(same), same), other: err(d, pred(other), other), recal: [] };
    for (const dd of days) {
      if (dd === day) continue;
      const rows = ok.filter((fr) => fr.day === dd);
      if (rows.length <= RECAL_N + 5) continue;
      ctx.day = rows.slice(0, RECAL_N);
      const fn = learner(ctx, rows.slice(0, RECAL_N));
      if (!fn) continue;
      const test = rows.slice(RECAL_N); out.recal.push(...err(d, pred(test, fn), test));
    }
    return out;
  }
  return null;
}

// Learning from a day's first RECAL_N frames, each treated as one confirmed click on a
// 80x40 px target (as dataset_eval.py does), then predicting the rest of the day.
function learner(ctx, picks) {
  const { cal, W, H, v } = ctx;
  if (!v) return null;
  const oc = new core.OnlineCorrection(W, H);
  picks.forEach((fr, k) => { const p = cal.predict(fr.f); oc.add(Array(5).fill(p), { x: fr.t[0], y: fr.t[1] }, { w: 80, h: 40 }, k * 10); });
  oc.tick(1e9);
  if (v === "reaim1") {   // one-dot re-aim: the 8 frames nearest the centre set an offset only
    const c = { x: W / 2, y: H / 2 }, near = picks.length && ctx.day.map((fr) => [Math.hypot(fr.t[0] - c.x, fr.t[1] - c.y), fr]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([, fr]) => fr);
    const off = { x: median(near.map((fr) => fr.t[0] - cal.predict(fr.f).x)), y: median(near.map((fr) => fr.t[1] - cal.predict(fr.f).y)) };
    return (fr) => { const p = cal.predict(fr.f); return { x: p.x + off.x, y: p.y + off.y }; };
  }
  if (v === "recal") return (fr) => { const p = cal.predict(fr.f); return oc.apply(p.x, p.y); };
  const head = new core.PersonalHead();
  head.setCalibration(ctx.samples.map((s) => ({ h: s.f.hid, raw: cal.predict(s.f), t: { x: s.x, y: s.y } })));
  picks.forEach((fr) => head.addPick({ h: fr.f.hid, raw: cal.predict(fr.f), t: { x: fr.t[0], y: fr.t[1] } }));
  head.refit(oc);
  return (fr) => { const p = cal.predict(fr.f), q = oc.apply(p.x, p.y), d = head.apply(fr.f.hid); return { x: q.x + d.x, y: q.y + d.y }; };
}

const files = readdirSync(dir).filter((f) => /^p\d\d\.json$/.test(f) && (!process.env.SUBJ || process.env.SUBJ.split(",").includes(f.slice(0, 3)))).sort();
const data = files.map((f) => load(`${dir}/${f}`));
const summ = (a) => a.length ? `${median(a.map((e) => e.deg)).toFixed(2)}° ${median(a.map((e) => e.px)).toFixed(0)}px` : "-";
for (const m of models) for (const v of variants.length ? variants : [""]) {
  const all = { same: [], other: [], recal: [] }, pp = [];
  for (const d of data) { const r = run(d, m, v); if (!r) continue; for (const k in all) all[k].push(...r[k]); pp.push(median(r.other.map((e) => e.deg))); }
  console.log(`${(m + (v ? " " + v : "")).padEnd(22)} same ${summ(all.same).padEnd(14)} other ${summ(all.other).padEnd(14)} recal ${summ(all.recal).padEnd(14)} (${pp.length} people)`);
}
