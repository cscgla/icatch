// The scoreboard (docs/BENCHMARK.md): every method on the same MPIIFaceGaze frames, the
// same calibration frames and the same test frames, so only the method differs.
//
// Protocol (same as tools/mpii_eval.mjs and the desktop's dataset_eval.py):
// - per person, calibrate once: 3x3 dots, the 8 frames nearest each dot, on the day with
//   the most data;
// - "same": the rest of that day;
// - "moved": every other day (the person sat down again, new light, new head pose);
// - "+20 clicks": the other days after learning from each day's first 20 frames as
//   confirmed clicks, scored on the rest of that day.
// Deterministic: no random numbers, so there are no seeds to vary (results are exact
// repeats).
//
// Inputs, kept OUTSIDE the repo (MPIIFaceGaze is CC BY-NC-SA):
// - pNN.json from desktop/tools/export_web_eval.py;
// - pNN-wg.json from desktop/tools/export_bench_patches.py.
//
// Run: node tools/benchmark.mjs <dir> [--md]
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { features, Calibration, median } from "../src/core.js";
import * as core from "../src/core.js";

const dir = process.argv[2], MD = process.argv.includes("--md");
const PER_DOT = 8, RADIUS = 0.12, CLICKS = 20, STREAM = !process.argv.includes("--no-stream");
// Reference screen for "px": a 24-inch 16:9 monitor at 1920x1080, eyes 60 cm away.
const REF_PX_PER_CM = 1920 / (24 * 2.54 * 16 / Math.hypot(16, 9)), REF_CM = 60;
const refPx = (deg) => Math.tan(deg * Math.PI / 180) * REF_CM * REF_PX_PER_CM;

function load(s) {
  const d = JSON.parse(readFileSync(`${dir}/${s}.json`, "utf8").replace(/NaN/g, "null"));
  const wgf = `${dir}/${s}-wg.json`, wg = existsSync(wgf) ? JSON.parse(readFileSync(wgf, "utf8")) : [];
  d.frames.forEach((fr, i) => {
    const pts = []; for (const [k, [x, y]] of Object.entries(fr.p)) pts[+k] = { x, y };
    fr.f = features(pts, fr.m); fr.f.cnn = fr.cnn.map((x) => x ?? NaN); fr.f.hid = fr.hid.map((x) => x ?? NaN);
    fr.wg = wg[i] ?? null;
  });
  d.name = s;
  return d;
}

function deg(d, p, fr) {
  const [W, H] = d.screen, [Wmm, Hmm] = d.mm;
  const cm = Math.hypot((p.x - fr.t[0]) * Wmm / W, (p.y - fr.t[1]) * Hmm / H) / 10;
  return Math.atan2(cm, fr.dist) * 180 / Math.PI;
}

// ---- WebGazer's published method (Papoutsaki et al. 2016): ridge regression from the two
// 10x6 equalised eye patches to screen x and y, lambda 1e-5. Learning from clicks = the
// clicks are added to the ridge's training data (as WebGazer does with clicks).
function ridgeFit(X, Y, lam = 1e-5) {
  const n = X[0].length + 1, A = Array.from({ length: n }, () => new Float64Array(n)), b = [new Float64Array(n), new Float64Array(n)];
  for (let r = 0; r < X.length; r++) {
    const x = [1, ...X[r]];
    for (let i = 0; i < n; i++) { for (let j = i; j < n; j++) A[i][j] += x[i] * x[j]; b[0][i] += x[i] * Y[r][0]; b[1][i] += x[i] * Y[r][1]; }
  }
  for (let i = 0; i < n; i++) { for (let j = 0; j < i; j++) A[i][j] = A[j][i]; if (i) A[i][i] += lam; }
  const w = b.map((bb) => gauss(A.map((row) => Float64Array.from(row)), Float64Array.from(bb)));
  return (x) => { const v = [1, ...x]; return { x: v.reduce((s, a, i) => s + a * w[0][i], 0), y: v.reduce((s, a, i) => s + a * w[1][i], 0) }; };
}
function gauss(A, b) {   // partial pivoting; tiny pivots (rank-deficient rows) are skipped
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    if (Math.abs(A[c][c]) < 1e-12) continue;
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (!f) continue; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const x = new Float64Array(n);
  for (let c = n - 1; c >= 0; c--) { if (Math.abs(A[c][c]) < 1e-12) continue; let s = b[c]; for (let k = c + 1; k < n; k++) s -= A[c][k] * x[k]; x[c] = s / A[c][c]; }
  return x;
}

// ---- the methods: fit(calibration samples) -> { predict(frame), learn(clicks) -> predict }
const METHODS = {
  "WebGazer method (eye-patch ridge)": {
    usable: (fr) => fr.wg,
    fit(samples) {
      const P = ridgeFit(samples.map((s) => s.fr.wg), samples.map((s) => [s.x, s.y]));
      return { predict: (fr) => P(fr.wg),
        learn: (clicks) => { const Q = ridgeFit([...samples.map((s) => s.fr.wg), ...clicks.map((fr) => fr.wg)], [...samples.map((s) => [s.x, s.y]), ...clicks.map((fr) => fr.t)]); return (fr) => Q(fr.wg); } };
    },
  },
  // The same, with lambda picked by leave-one-dot-out on the calibration frames only (no
  // test data): the published lambda overfits 72 frames of 120 numbers.
  "WebGazer method, lambda tuned": {
    usable: (fr) => fr.wg,
    fit(samples) {
      const keys = [...new Set(samples.map((s) => s.x + "," + s.y))];
      const cv = (lam) => keys.reduce((e, k) => {
        const tr = samples.filter((s) => s.x + "," + s.y !== k), te = samples.filter((s) => s.x + "," + s.y === k);
        const P = ridgeFit(tr.map((s) => s.fr.wg), tr.map((s) => [s.x, s.y]), lam);
        return e + te.reduce((a, s) => { const p = P(s.fr.wg); return a + Math.hypot(p.x - s.x, p.y - s.y); }, 0);
      }, 0);
      const lam = [1e-5, 1e2, 1e3, 1e4, 1e5, 1e6].reduce((b, l) => (cv(l) < b[1] ? [l, cv(l)] : b), [0, Infinity])[0];
      const P = ridgeFit(samples.map((s) => s.fr.wg), samples.map((s) => [s.x, s.y]), lam);
      return { predict: (fr) => P(fr.wg),
        learn: (clicks) => { const Q = ridgeFit([...samples.map((s) => s.fr.wg), ...clicks.map((fr) => fr.wg)], [...samples.map((s) => [s.x, s.y]), ...clicks.map((fr) => fr.t)], lam); return (fr) => Q(fr.wg); } };
    },
  },
  // WebEyeTrack's BlazeGaze model (MIT) used on its own: its 2-number gaze output, mapped
  // to the screen by a per-user affine fit (its paper adapts with a few calibration points;
  // its meta-learned adaptation is not reproduced here). Clicks join the fit.
  "BlazeGaze output + affine (WebEyeTrack-style)": {
    usable: (fr) => fr.f.cnn.every(Number.isFinite),
    fit(samples) {
      const P = ridgeFit(samples.map((s) => s.fr.f.cnn), samples.map((s) => [s.x, s.y]), 1e-6);
      return { predict: (fr) => P(fr.f.cnn),
        learn: (clicks) => { const Q = ridgeFit([...samples.map((s) => s.fr.f.cnn), ...clicks.slice(-40).map((fr) => fr.f.cnn)], [...samples.map((s) => [s.x, s.y]), ...clicks.slice(-40).map((fr) => fr.t)], 1e-6); return (fr) => Q(fr.f.cnn); } };
    },
  },
  "gazectl, face points only": gz("axis+lu"),
  "gazectl, + eye model": gz("geo+cnn+lu"),
};
function gz(model) {
  return {
    usable: (fr) => fr.f.ear > 0.12 && (!model.startsWith("geo") || fr.f.dist > 0) && (!model.includes("cnn") || fr.f.cnn.every(Number.isFinite)),
    fit(samples, W, H) {
      const cs = samples.map((s) => ({ f: s.fr.f, x: s.x, y: s.y })), cal = Calibration.fit(cs, model);
      return { predict: (fr) => cal.predict(fr.f),
        learn(clicks) {   // the SDK's learning: affine correction + personal head on the eye model's hidden layer
          const oc = new core.OnlineCorrection(W, H);
          clicks.forEach((fr, k) => oc.add(Array(5).fill(cal.predict(fr.f)), { x: fr.t[0], y: fr.t[1] }, { w: 80, h: 40 }, k * 10));
          oc.tick(1e9);
          if (!model.includes("cnn")) return (fr) => { const p = cal.predict(fr.f); return oc.apply(p.x, p.y); };
          const head = new core.PersonalHead();
          head.setCalibration(cs.map((s) => ({ h: s.f.hid, raw: cal.predict(s.f), t: { x: s.x, y: s.y } })));
          clicks.forEach((fr) => head.addPick({ h: fr.f.hid, raw: cal.predict(fr.f), t: { x: fr.t[0], y: fr.t[1] } }));
          head.refit(oc);
          return (fr) => { const p = cal.predict(fr.f), q = oc.apply(p.x, p.y), d = head.apply(fr.f.hid); return { x: q.x + d.x, y: q.y + d.y }; };
        } };
    },
  };
}

// Frames every method can use, so all are scored on exactly the same ones.
function run(d) {
  const ok = d.frames.filter((fr) => Object.values(METHODS).every((m) => m.usable(fr)));
  const count = (day) => ok.filter((f) => f.day === day).length;
  const days = [...new Set(ok.map((fr) => fr.day))].sort((a, b) => count(b) - count(a));
  const [W, H] = d.screen, diag = Math.hypot(W, H);
  for (const day of days) {
    const pool = ok.filter((fr) => fr.day === day), used = new Set(), samples = [];
    for (const { x, y } of core.grid(W, H, 3, 3, 0.08)) {
      const near = pool.map((fr) => [Math.hypot(fr.t[0] - x, fr.t[1] - y), fr]).sort((a, b) => a[0] - b[0])
        .slice(0, PER_DOT).filter(([dd]) => dd < RADIUS * diag).map(([, fr]) => fr);
      if (near.length < 3) break;
      near.forEach((fr) => { used.add(fr); samples.push({ fr, x, y }); });
    }
    if (new Set(samples.map((s) => s.x + "," + s.y)).size < 9) continue;
    const res = {};
    for (const [name, m] of Object.entries(METHODS)) {
      const fit = m.fit(samples, W, H), r = { same: [], moved: [], clicks: [], stream: [] };
      for (const fr of pool) if (!used.has(fr)) r.same.push(deg(d, fit.predict(fr), fr));
      for (const dd of days) {
        if (dd === day) continue;
        const rows = ok.filter((fr) => fr.day === dd);
        rows.forEach((fr) => r.moved.push(deg(d, fit.predict(fr), fr)));
        if (rows.length <= CLICKS + 5) continue;
        const P = fit.learn(rows.slice(0, CLICKS));
        rows.slice(CLICKS).forEach((fr) => r.clicks.push(deg(d, P(fr), fr)));
        // streaming: every frame is predicted from the clicks before it (refit every 5)
        if (STREAM) { let Ps = fit.predict; rows.forEach((fr, k) => { if (k >= CLICKS) r.stream.push(deg(d, Ps(fr), fr)); if (k % 5 === 4) Ps = fit.learn(rows.slice(0, k + 1)); }); }
      }
      res[name] = r;
    }
    return { res, calFrames: samples.length };
  }
  return null;
}

const subj = readdirSync(dir).filter((f) => /^p\d\d\.json$/.test(f)).map((f) => f.slice(0, 3)).sort()
  .filter((x) => !process.env.SUBJ || process.env.SUBJ.split(",").includes(x));
// tuning hooks (tune on some people, confirm on others): MAXP, RIDGE, HALF
if (process.env.MAXP) core.RECAL.MAX_PAIRS = +process.env.MAXP;
if (process.env.HALF) core.RECAL.HALF_LIFE = +process.env.HALF;
if (process.env.RIDGE) core.HEAD.RIDGE = +process.env.RIDGE;
if (process.env.ONLY) for (const k of Object.keys(METHODS)) if (!k.includes(process.env.ONLY)) delete METHODS[k];
const all = {}, people = {};
for (const s of subj) {
  const r = run(load(s)); if (!r) continue;
  for (const [m, v] of Object.entries(r.res)) {
    all[m] ??= { same: [], moved: [], clicks: [], stream: [] }; people[m] ??= [];
    for (const k in v) all[m][k].push(...v[k]);
    people[m].push(median(v.moved));
  }
}
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const f2 = (x) => x.toFixed(2);
const rows = Object.entries(all).map(([m, v]) => [m, f2(mean(v.same)), f2(median(v.same)), f2(mean(v.moved)), f2(median(v.moved)),
  Math.round(refPx(median(v.moved))), f2(median(v.clicks)), Math.round(refPx(median(v.clicks))),
  `${f2(Math.min(...people[m]))}–${f2(Math.max(...people[m]))}`, v.stream.length ? f2(median(v.stream)) : "-", v.stream.length ? Math.round(refPx(median(v.stream))) : "-"]);
const head = ["method", "same: mean °", "same: median °", "moved: mean °", "moved: median °", "moved: px*", "+20 clicks: median °", "+20 clicks: px*", "per-person median (moved)", "learning in use: median °", "learning in use: px*"];
if (MD) {
  console.log(`| ${head.join(" | ")} |\n|${head.map(() => "---").join("|")}|`);
  for (const r of rows) console.log(`| ${r.join(" | ")} |`);
  console.log(`\n${Object.values(people)[0].length} people, ${Object.values(all)[0].moved.length} "moved" frames per method. *px: median error on a 24" 1920x1080 screen at 60 cm.`);
} else for (const r of rows) console.log(r.join("  "));
