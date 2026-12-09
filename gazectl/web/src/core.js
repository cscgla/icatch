// Pure gaze logic for the browser: no DOM, no camera, so it is unit-tested (vitest).
// Ported from the desktop app (gazectl/calibration.py, snapping.py) and gazecore
// (GazeCore.kt); the numbers behind each choice are in docs/IMPROVEMENTS.md.

// ------------------------------------------------------------- landmark features
// MediaPipe FaceLandmarker indices (478 points with irises).
export const R_CORNERS = [33, 133], L_CORNERS = [362, 263];
export const R_IRIS = 468, L_IRIS = 473;
const R_EAR = [33, 160, 158, 133, 153, 144], L_EAR = [362, 385, 387, 263, 373, 380];
const R_LID = [33, 133, 159], L_LID = [362, 263, 386];   // eye corners, upper-lid centre

function ratio(p, [a, b], iris) {
  const ax = p[b].x - p[a].x, ay = p[b].y - p[a].y;
  const w = Math.hypot(ax, ay) + 1e-6, ux = ax / w, uy = ay / w;
  const rx = p[iris].x - (p[a].x + p[b].x) / 2, ry = p[iris].y - (p[a].y + p[b].y) / 2;
  return [(rx * ux + ry * uy) / w, (rx * -uy + ry * ux) / w];
}

/** Upper-lid centre's signed height above the corner line, in eye widths. The lid rides
 *  up and down with the eye and on a webcam moves more pixels than the iris does
 *  vertically (desktop calibration.phi_y). */
function lid(p, [a, b, u]) {
  const dx = p[b].x - p[a].x, dy = p[b].y - p[a].y, w = Math.hypot(dx, dy) + 1e-6;
  return ((p[u].x - p[a].x) * dy / w + (p[u].y - p[a].y) * -dx / w) / w;
}

function ear(p, i) {
  const d = (a, b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
  return (d(i[1], i[5]) + d(i[2], i[4])) / (2 * d(i[0], i[3]) + 1e-6);
}

/** pts: 478 landmarks in PIXELS of the camera image (x and y on the same scale);
 *  matrix: MediaPipe's column-major 4x4 face transform (or null).
 *  Returns {h, v, yaw, pitch, ear}: iris position across/along each eye (averaged over
 *  both eyes) and head rotation, the inputs of the per-axis calibration. */
export function features(pts, matrix) {
  const [rh, rv] = ratio(pts, R_CORNERS, R_IRIS), [lh, lv] = ratio(pts, L_CORNERS, L_IRIS);
  let yaw = 0, pitch = 0, hx = 0, hy = 0, dist = 0;
  if (matrix && matrix.length === 16) {
    const r = (row, col) => matrix[col * 4 + row];
    yaw = Math.atan2(-r(2, 0), Math.hypot(r(0, 0), r(1, 0)));
    pitch = Math.atan2(r(2, 1), r(2, 2));
    // Where the face's forward ray meets the camera plane, in cm (desktop tracker.head_ray):
    // it already accounts for where the head IS, so sliding sideways needs no new weights.
    const fz = r(2, 2), tz = r(2, 3);
    if (fz >= 0.3 && tz <= -5) { const k = -tz / fz; hx = r(0, 3) + k * r(0, 2); hy = r(1, 3) + k * r(1, 2); dist = -tz; }
  }
  return { h: (rh + lh) / 2, v: (rv + lv) / 2, yaw, pitch, hx, hy, dist,
    lid: (lid(pts, R_LID) + lid(pts, L_LID)) / 2, ear: (ear(pts, R_EAR) + ear(pts, L_EAR)) / 2 };
}

// ------------------------------------------------------------- calibration
// Linear, per axis, ridge: x from (iris h, yaw), y from (iris v, pitch). The desktop
// measured this beating a 2nd-order polynomial (220 vs 410 px held out) and all-features
// (227 vs 238 px): with ~12 dots, curvature and cross terms only fit noise.
// Models (same names as the desktop's calibration.MODELS):
//   axis    iris + head rotation
//   geo     head ray on the screen plane + eye rotation scaled by distance
//   +cnn    + the eye model's output (f.cnn, see blazegaze.js) as one more column per axis
//   +lu     + upper-lid height for y
// Which one is used depends on what every calibration frame has (Calibration.fit).
export const MODELS = ["axis", "axis+lu", "geo", "geo+lu", "geo+cnn", "geo+cnn+lu"];
function colsX(f, m = "axis") {
  if (!m.startsWith("geo")) return [f.h, f.yaw];
  return m.includes("cnn") ? [f.hx, f.dist * f.h, f.cnn[0]] : [f.hx, f.dist * f.h];
}
function colsY(f, m = "axis") {
  const c = !m.startsWith("geo") ? [f.v, f.pitch] : m.includes("cnn") ? [f.hy, f.dist * f.v, f.cnn[1]] : [f.hy, f.dist * f.v];
  return m.endsWith("+lu") ? [...c, f.lid] : c;
}
/** The richest model every sample supports. */
export function bestModel(fs) {
  const ok = (k) => fs.every((f) => Number.isFinite(k(f)));
  const geo = ok((f) => f.dist) && fs.every((f) => f.dist > 0), cnn = geo && ok((f) => f.cnn?.[0]) && ok((f) => f.cnn?.[1]);
  // Without the eye model, axis beats geo on the web bench (4.31 vs 4.42 deg with the lid).
  return (cnn ? "geo+cnn" : "axis") + (ok((f) => f.lid) ? "+lu" : "");
}
export const RIDGE_GRID = [0.03, 0.1, 0.3];

function solve(A, b) {   // Gaussian elimination, small systems only
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = M[r][c] / (M[c][c] || 1e-12);
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
    }
  }
  return M.map((r, i) => r[n] / (r[i] || 1e-12));
}

function ridgeAxis(C, y, lam) {
  const k = C[0].length, n = C.length;
  const mean = Array.from({ length: k }, (_, j) => C.reduce((s, r) => s + r[j], 0) / n);
  const std = mean.map((m, j) => Math.sqrt(C.reduce((s, r) => s + (r[j] - m) ** 2, 0) / n) + 1e-6);
  const X = C.map((r) => [1, ...r.map((v, j) => (v - mean[j]) / std[j])]);
  const A = Array.from({ length: k + 1 }, (_, i) => Array.from({ length: k + 1 }, (_, j) =>
    X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i > 0 ? lam * n : 0)));   // never shrink the intercept
  const b = Array.from({ length: k + 1 }, (_, i) => X.reduce((s, r, m) => s + r[i] * y[m], 0));
  return { w: solve(A, b), mean, std };
}

const applyAxis = (m, c) => m.w[0] + c.reduce((s, v, j) => s + m.w[j + 1] * (v - m.mean[j]) / m.std[j], 0);

export class Calibration {
  constructor(mx, my, cvPx, earOpen, model = "axis") { Object.assign(this, { mx, my, cvPx, earOpen, model }); }
  predict(f) { return { x: applyAxis(this.mx, colsX(f, this.model)), y: applyAxis(this.my, colsY(f, this.model)) }; }
  toJSON() { return { mx: this.mx, my: this.my, cvPx: this.cvPx, earOpen: this.earOpen, model: this.model }; }
  static fromJSON(o) { return o && o.mx ? new Calibration(o.mx, o.my, o.cvPx, o.earOpen, o.model || "axis") : null; }

  static fitLam(samples, lam, model = "axis") {
    return new Calibration(ridgeAxis(samples.map((s) => colsX(s.f, model)), samples.map((s) => s.x), lam),
      ridgeAxis(samples.map((s) => colsY(s.f, model)), samples.map((s) => s.y), lam), NaN, NaN, model);
  }

  /** Leave-one-dot-out error of each dot (median gaze vs the dot), fitted without it.
   *  Moving-star samples carry a group g (a stretch of the path) and each its own target:
   *  a group is left out together, and its error is the median of its residuals. */
  static heldOut(samples, lam, model = "axis") {
    const key = (s) => s.g ?? `${s.x},${s.y}`, dots = [...new Set(samples.map(key))];
    if (dots.length < 4) return [];
    return dots.map((d) => {
      const test = samples.filter((s) => key(s) === d), cal = Calibration.fitLam(samples.filter((s) => key(s) !== d), lam, model);
      const r = test.map((s) => { const p = cal.predict(s.f); return [p.x - s.x, p.y - s.y]; });
      return Math.hypot(median(r.map((v) => v[0])), median(r.map((v) => v[1])));
    });
  }

  /** samples: [{f, x, y}] - features and the dot (viewport px) being looked at.
   *  Ridge strength picked per user by held-out error, as on the desktop. */
  static fit(samples, model = bestModel(samples.map((s) => s.f))) {
    if (samples.length < 20) throw new Error("Too few calibration samples - was the face visible?");
    let best = null;
    for (const lam of RIDGE_GRID) {
      const e = Calibration.heldOut(samples, lam, model);
      const m = e.length ? e.reduce((a, b) => a + b, 0) / e.length : Infinity;
      if (!best || m < best.m) best = { m, lam, med: e.length ? median(e) : NaN };
    }
    const cal = Calibration.fitLam(samples, best.lam, model);
    cal.cvPx = best.med; cal.earOpen = median(samples.map((s) => s.f.ear));
    return cal;
  }
}

/** Calibration dots: cols x rows grid with an 8% margin (edges are hard to fixate). */
export function grid(w, h, cols = 4, rows = 3, margin = 0.08) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    out.push({ x: Math.round(w * (margin + (1 - 2 * margin) * c / (cols - 1))), y: Math.round(h * (margin + (1 - 2 * margin) * r / (rows - 1))) });
  return out;
}

// ------------------------------------------------------------- smoothing
export function median(a) {
  const s = [...a].sort((p, q) => p - q), n = s.length;
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN;
}

/** Median of the last n points per axis: kills single-frame landmark spikes. */
export class Median {
  constructor(n = 5) { this.n = n; this.xs = []; this.ys = []; }
  reset() { this.xs = []; this.ys = []; }
  push(x, y) {
    this.xs.push(x); this.ys.push(y);
    if (this.xs.length > this.n) { this.xs.shift(); this.ys.shift(); }
    return { x: median(this.xs), y: median(this.ys) };
  }
}

/** Fixation gate (gazecore FixationFilter): while the gaze stays within `radius` of the
 *  running centre for minDur seconds the cursor holds that centre (still, readable)
 *  and dwell may advance; a jump of more than maxOutliers frames starts a new fixation. */
export class Fixation {
  constructor(radius = 60, minDur = 0.15, maxOutliers = 2, window = 45) {
    Object.assign(this, { radius, minDur, maxOutliers, window });
    this.reset();
  }
  reset() { this.pts = []; this.out = []; this.fixating = false; this.centre = null; }
  centroid() {
    const n = this.pts.length;
    return { x: this.pts.reduce((s, p) => s + p.x, 0) / n, y: this.pts.reduce((s, p) => s + p.y, 0) / n };
  }
  update(x, y, t) {
    const c = this.pts.length ? this.centroid() : null;
    if (!c || Math.hypot(x - c.x, y - c.y) <= this.radius) { this.pts.push({ t, x, y }); this.out = []; }
    else {
      this.out.push({ t, x, y });
      if (this.out.length > this.maxOutliers) { this.pts = [this.out.at(-1)]; this.out = []; this.fixating = false; this.centre = null; }
    }
    while (this.pts.length > this.window) this.pts.shift();
    if (!this.fixating && this.pts.at(-1).t - this.pts[0].t >= this.minDur) this.fixating = true;
    if (this.fixating) this.centre = this.centroid();
    return this.centre ?? { x, y };
  }
}

// ------------------------------------------------------------- targets
/** Distance from a point to a rectangle (0 inside). */
export const rectDistance = (r, x, y) =>
  Math.hypot(Math.max(r.x - x, 0, x - (r.x + r.w)), Math.max(r.y - y, 0, y - (r.y + r.h)));

/** Nearest target within radius; sticks to `current` unless another is clearly
 *  (hysteresis px) closer - with ~100 px jitter the nearest flips between neighbours. */
export function snap(x, y, targets, radius, current = null, hysteresis = 40) {
  let best = null, bd = Infinity;
  for (const t of targets) { const d = rectDistance(t, x, y); if (d < bd) { best = t; bd = d; } }
  if (!best || bd > radius) return null;
  if (current && best.id !== current.id) {
    const cur = targets.find((t) => t.id === current.id);
    if (cur) { const cd = rectDistance(cur, x, y); if (cd <= radius && cd - bd < hysteresis) return cur; }
  }
  return best;
}

export const RISKY = /\b(send|pay|buy|purchase|checkout|place order|delete|remove|transfer|confirm|post|publish|call)\b/i;

// ------------------------------------------------------------- dwell
/** Dwell selection with the desktop's two kept rules:
 *   - smart cancel: the ring restarts when the gaze strays more than spreadPx from where
 *     it rested during this dwell (false selections 1.70 -> 1.06 /min in the typing sim);
 *   - auto-repeat: a target with repeat=true fires again after REPEAT_S while looked at.
 *  Risky targets (pay, delete, send...) need twice the dwell. */
export class Dwell {
  constructor(dwellS = 1.0, cooldownS = 0.6, spreadPx = 90) {
    Object.assign(this, { dwellS, cooldownS, spreadPx });
    this.current = null; this.progress = 0; this.since = 0; this.cool = 0; this.lastId = null; this.sx = 0; this.sy = 0; this.sn = 0;
  }
  reset() { this.current = null; this.progress = 0; this.sn = 0; }
  update(t, target, x, y, fixating = true) {
    const prev = this.tLast ?? t; this.tLast = t;
    if (t < this.cool) { this.progress = 0; return null; }
    if (!target) { this.reset(); return null; }
    if (this.current?.id !== target.id) { this.current = target; this.since = t; this.sn = 0; }
    if (x != null) {
      this.sx += x; this.sy += y; this.sn++;
      if (this.sn === 1) { this.sx = x; this.sy = y; }
      if (Math.hypot(x - this.sx / this.sn, y - this.sy / this.sn) > this.spreadPx) { this.since = t; this.sx = x; this.sy = y; this.sn = 1; }
    }
    // eyes travelling, not resting: the ring neither fills nor resets
    if (!fixating) { this.since += t - prev; return null; }
    const need = target.repeat && this.lastId === target.id ? Dwell.REPEAT_S : this.dwellS * (target.dwellMul ?? (target.risky ? 2 : 1));
    this.progress = Math.min(1, (t - this.since) / need);
    if (this.progress < 1) return null;
    this.cool = t + (target.repeat ? 0 : this.cooldownS);
    this.lastId = target.id; this.current = null; this.progress = 0; this.sn = 0;
    return target;
  }
}
Dwell.REPEAT_S = 0.4;

// ------------------------------------------------------------- bridge mapping
/** Screen px (desktop gaze stream) -> viewport CSS px. Assumes 100% page zoom and the
 *  browser's toolbars at the top (outerHeight - innerHeight), which holds for desktop
 *  Chrome/Edge/Firefox windows; the fixed-offset error is a few px. */
export function screenToViewport(x, y, win) {
  const left = win.screenX + (win.outerWidth - win.innerWidth) / 2;
  const top = win.screenY + (win.outerHeight - win.innerHeight) - (win.outerWidth - win.innerWidth) / 2;
  return { x: x - left, y: y - top };
}

// ------------------------------------------------------------- learning from clicks
// Port of the desktop's recal.py: every confirmed click is a free calibration point
// (the user was looking at the target). From the last 40 (raw gaze, target) pairs,
// per axis, fit screen = c + a + b * (raw - c), recency-weighted and pulled toward "no
// change" so a handful of clicks can't swing it. Gain and offset are clamped: a run of
// wrong snaps can bend the map, never flip or fling it. Pairs commit after 3 s without
// an undo (Back / Esc), so a click the user takes back is never learned.
export const RECAL = { MAX_PAIRS: 40, HALF_LIFE: 20, COMMIT_S: 3, MAX_TARGET_PX: 400, GAIN: [0.7, 2.5], OFFSET_LIM: 250,
  PRIOR_OFFSET_N: 0.5, PRIOR_GAIN_N: 2, PRIOR_SPREAD: 300 };
export class OnlineCorrection {
  constructor(W, H) { Object.assign(this, { W, H, a: [0, 0], b: [1, 1], pairs: [], pending: [] }); }
  apply(x, y) {
    const c = [this.W / 2, this.H / 2];
    return { x: c[0] + this.a[0] + this.b[0] * (x - c[0]), y: c[1] + this.a[1] + this.b[1] * (y - c[1]) };
  }
  /** raw: [{x, y}] raw (uncorrected) gaze while the user dwelt; target centre and size. */
  add(raw, target, size, t) {
    if (raw.length < 5 || Math.max(size.w, size.h) > RECAL.MAX_TARGET_PX) return false;
    this.pending.push({ x: median(raw.map((p) => p.x)), y: median(raw.map((p) => p.y)), tx: target.x, ty: target.y, t });
    return true;
  }
  cancel() { this.pending.pop(); }
  tick(t) {
    const done = this.pending.filter((p) => t - p.t >= RECAL.COMMIT_S);
    if (!done.length) return false;
    this.pending = this.pending.filter((p) => t - p.t < RECAL.COMMIT_S);
    this.pairs = [...this.pairs, ...done].slice(-RECAL.MAX_PAIRS);
    this.refit();
    return true;
  }
  refit() {
    const n = this.pairs.length, w = this.pairs.map((_, i) => 0.5 ** ((n - 1 - i) / RECAL.HALF_LIFE));
    [["x", "tx", this.W / 2], ["y", "ty", this.H / 2]].forEach(([k, tk, c], ax) => {
      const u = this.pairs.map((p) => p[k] - c), z = this.pairs.map((p) => p[tk] - c);
      const S = (f) => w.reduce((s, wi, i) => s + wi * f(i), 0), la = RECAL.PRIOR_OFFSET_N, lb = RECAL.PRIOR_GAIN_N * RECAL.PRIOR_SPREAD ** 2;
      const [, b] = solve([[S(() => 1) + la, S((i) => u[i])], [S((i) => u[i]), S((i) => u[i] * u[i]) + lb]], [S((i) => z[i]), S((i) => u[i] * z[i]) + lb]);
      this.b[ax] = Math.min(RECAL.GAIN[1], Math.max(RECAL.GAIN[0], b));
      const a = S((i) => z[i] - this.b[ax] * u[i]) / (S(() => 1) + la);
      this.a[ax] = Math.min(RECAL.OFFSET_LIM, Math.max(-RECAL.OFFSET_LIM, a));
    });
  }
  toJSON() { return { pairs: this.pairs }; }
}

// ------------------------------------------------------------- personal eye-model head
// Port of the desktop's personal.py: learns the error this user still has after the
// calibration and click-learning, as a ridge regression on the eye model's 16-number
// hidden layer (how this person's eyes look right now: lid shape, iris shading). Trained
// on their calibration frames plus confirmed clicks; switches on at MIN_PICKS clicks.
export const HEAD = { RIDGE: 300, MIN_PICKS: 5 };
export class PersonalHead {
  constructor() { this.cal = []; this.picks = []; this.model = null; }
  /** rows: [{h: number[16], raw: {x, y}, t: {x, y}}] */
  setCalibration(rows) { this.cal = rows.filter((r) => r.h?.every(Number.isFinite)); this.picks = []; this.model = null; }
  addPick(row) { if (row.h?.every(Number.isFinite)) this.picks = [...this.picks, row].slice(-RECAL.MAX_PAIRS); }
  refit(oc) {
    this.model = null;
    if (this.picks.length < HEAD.MIN_PICKS || !this.cal.length) return;
    const S = [...this.cal, ...this.picks], k = S[0].h.length, n = S.length;
    const mu = Array.from({ length: k }, (_, j) => S.reduce((s, r) => s + r.h[j], 0) / n);
    const sd = mu.map((m, j) => Math.sqrt(S.reduce((s, r) => s + (r.h[j] - m) ** 2, 0) / n) + 1e-6);
    const Z = S.map((r) => [...r.h.map((v, j) => (v - mu[j]) / sd[j]), 1]);
    const A = Array.from({ length: k + 1 }, (_, i) => Array.from({ length: k + 1 }, (_, j) =>
      Z.reduce((s, z) => s + z[i] * z[j], 0) + (i === j && i < k ? HEAD.RIDGE : 0)));   // don't shrink the intercept
    const res = S.map((r) => { const p = oc ? oc.apply(r.raw.x, r.raw.y) : r.raw; return [r.t.x - p.x, r.t.y - p.y]; });
    const W = [0, 1].map((ax) => solve(A, Array.from({ length: k + 1 }, (_, i) => Z.reduce((s, z, m) => s + z[i] * res[m][ax], 0))));
    this.model = { mu, sd, W };
  }
  apply(h) {
    if (!this.model || !h?.every(Number.isFinite)) return { x: 0, y: 0 };
    const { mu, sd, W } = this.model, z = [...h.map((v, j) => (v - mu[j]) / sd[j]), 1];
    return { x: z.reduce((s, v, i) => s + v * W[0][i], 0), y: z.reduce((s, v, i) => s + v * W[1][i], 0) };
  }
}

/**
 * Fatigue (tired eyes): gaze gets shakier during fixations and blinks get more frequent.
 *
 * How it decides:
 * - Each second of fixation adds one jitter value: the RMS spread of raw gaze around its
 *   own mean.
 * - Blinks are counted by the caller (blink()).
 * - The first BASE_S seconds of fixation set this person's own baseline.
 * - After that, "tired" means the last 60 values' median is above 1.35 x baseline, or
 *   blinks per minute over the last 2 minutes are above 2 x baseline.
 * - Hysteresis: back to fresh below 1.15 x.
 *
 * Measured in tools/sim.mjs fatigue (docs/IMPROVEMENTS.md).
 */
export class FatigueMonitor {
  constructor({ baseS = 120, hi = 1.35, lo = 1.15 } = {}) {
    Object.assign(this, { baseS, hi, lo });
    this.win = []; this.vals = []; this.base = null; this.blinks = []; this.baseBlink = null; this.tired = false; this.t0 = null;
  }
  /** Raw gaze sample (before smoothing) while fixating; returns true when "tired" changes. */
  push(x, y, t, fixating) {
    this.t0 ??= t;
    if (!fixating) { this.win = []; return false; }
    this.win.push([x, y, t]);
    if (t - this.win[0][2] < 1) return false;
    const n = this.win.length, mx = this.win.reduce((s, p) => s + p[0], 0) / n, my = this.win.reduce((s, p) => s + p[1], 0) / n;
    this.vals.push(Math.sqrt(this.win.reduce((s, p) => s + (p[0] - mx) ** 2 + (p[1] - my) ** 2, 0) / n));
    this.win = [];
    if (this.base == null) {
      if (this.vals.length >= this.baseS) {
        this.base = median(this.vals);
        this.baseBlink = this.blinks.length / Math.max(1, (t - this.t0) / 60);
      }
      return false;
    }
    if (this.vals.length > 600) this.vals.splice(0, this.vals.length - 600);
    const recent = median(this.vals.slice(-60)), r = recent / this.base;
    const cut = t - 120, bpm = this.blinks.filter((b) => b > cut).length / 2;
    const blinky = this.baseBlink > 0 && bpm > 2 * this.baseBlink && bpm >= 20;
    const was = this.tired;
    this.tired = was ? r > this.lo || blinky : r > this.hi || blinky;
    return was !== this.tired;
  }
  blink(t) { this.blinks.push(t); if (this.blinks.length > 400) this.blinks.shift(); }
}


