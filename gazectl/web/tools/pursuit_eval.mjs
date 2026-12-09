// Prompt 9: "follow the moving star" calibration vs dots, offline on MPIIFaceGaze. The
// dataset has no pursuit recordings, so a pursuit is emulated from the calibration day's
// frames:
// - the star moves along a Lissajous curve over the screen for DUR seconds;
// - a frame is "seen during the pursuit" if its on-screen target lies within 6% of the
//   screen diagonal of the path;
// - frames are spread evenly along the path, in the path's order;
// - its label is where the star was LAG s later than the eyes, i.e. the label is shifted
//   ahead along the motion by speed x LAG (smooth pursuit lags about 0.1 s).
// The SDK corrects that by pairing each frame with the star position LAG earlier; the
// "uncorrected" row shows the cost of not doing so.
// Scored like docs/BENCHMARK.md: other days ("moved"), gazectl + eye model.
// Run: node tools/pursuit_eval.mjs <dir>
import { readFileSync, readdirSync } from "node:fs";
import { features, Calibration, median } from "../src/core.js";
import * as core from "../src/core.js";

const dir = process.argv[2], MODEL = "geo+cnn+lu", N = +(process.env.N || 72), LAG = 0.1, DUR = 20;

function load(f) {
  const d = JSON.parse(readFileSync(`${dir}/${f}`, "utf8").replace(/NaN/g, "null"));
  for (const fr of d.frames) { const pts = []; for (const [k, [x, y]] of Object.entries(fr.p)) pts[+k] = { x, y }; fr.f = features(pts, fr.m); fr.f.cnn = fr.cnn.map((x) => x ?? NaN); fr.f.hid = fr.hid.map((x) => x ?? NaN); }
  return d;
}
const deg = (d, p, fr) => { const [W, H] = d.screen, [Wm, Hm] = d.mm; return Math.atan2(Math.hypot((p.x - fr.t[0]) * Wm / W, (p.y - fr.t[1]) * Hm / H) / 10, fr.dist) * 180 / Math.PI; };
// star path: a 3:2 Lissajous inside 8% margins, one loop in DUR s
const star = (W, H, u) => ({ x: W * (0.5 + 0.42 * Math.sin(2 * Math.PI * 3 * u)), y: H * (0.5 + 0.42 * Math.sin(2 * Math.PI * 2 * u + Math.PI / 2)) });

function run(d, mode) {
  const ok = d.frames.filter((fr) => fr.f.ear > 0.12 && fr.f.dist > 0 && fr.f.cnn.every(Number.isFinite));
  const count = (day) => ok.filter((f) => f.day === day).length, days = [...new Set(ok.map((f) => f.day))].sort((a, b) => count(b) - count(a));
  const [W, H] = d.screen, diag = Math.hypot(W, H), day = days[0], pool = ok.filter((f) => f.day === day);
  let samples = [];
  if (mode === "dots") {
    for (const { x, y } of core.grid(W, H, 3, 3, 0.08)) pool.map((fr) => [Math.hypot(fr.t[0] - x, fr.t[1] - y), fr]).sort((a, b) => a[0] - b[0]).slice(0, Math.round(N / 9)).forEach(([, fr]) => samples.push({ f: fr.f, x, y, fr }));
  } else {
    const M = 2000, path = Array.from({ length: M }, (_, i) => star(W, H, i / M));
    const near = pool.map((fr) => { let bi = 0, bd = Infinity; path.forEach((p, i) => { const dd = Math.hypot(p.x - fr.t[0], p.y - fr.t[1]); if (dd < bd) { bd = dd; bi = i; } }); return { fr, i: bi, dd: bd }; })
      .filter((o) => o.dd < 0.06 * diag).sort((a, b) => a.i - b.i);
    if (near.length < 20) return null;
    const pick = Array.from({ length: Math.min(N, near.length) }, (_, k) => near[Math.floor((k * near.length) / Math.min(N, near.length))]);
    for (const { fr, i } of pick) {
      const p = path[i], q = path[(i + Math.round((LAG / DUR) * M)) % M];   // where the star is LAG later
      // uncorrected: labelled with the star's position at frame time, which is LAG ahead of the eyes
      const lab = mode === "pursuit-uncorrected" ? { x: fr.t[0] + (q.x - p.x), y: fr.t[1] + (q.y - p.y) } : { x: fr.t[0], y: fr.t[1] };
      samples.push({ f: fr.f, x: lab.x, y: lab.y, fr, g: "s" + Math.floor((i / M) * 12) });   // 12 path stretches, as the SDK groups them
    }
  }
  const used = new Set(samples.map((s) => s.fr)), cal = Calibration.fit(samples, MODEL);
  const moved = ok.filter((f) => f.day !== day).map((fr) => deg(d, cal.predict(fr.f), fr));
  const same = pool.filter((f) => !used.has(f)).map((fr) => deg(d, cal.predict(fr.f), fr));
  return { moved, same, n: samples.length };
}

const files = readdirSync(dir).filter((f) => /^p\d\d\.json$/.test(f)).sort(), data = files.map(load);
for (const mode of ["dots", "pursuit", "pursuit-uncorrected"]) {
  const all = { moved: [], same: [] }, ns = [];
  for (const d of data) { const r = run(d, mode); if (!r) continue; all.moved.push(...r.moved); all.same.push(...r.same); ns.push(r.n); }
  console.log(mode.padEnd(20), `same ${median(all.same).toFixed(2)}°  moved ${median(all.moved).toFixed(2)}°  frames ${Math.round(ns.reduce((a, b) => a + b, 0) / ns.length)}  people ${ns.length}`);
}
