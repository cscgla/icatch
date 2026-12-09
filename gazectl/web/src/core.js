// Pure gaze logic for the browser: no DOM, no camera, so it is unit-tested (vitest).
// Ported from the desktop app (gazectl/calibration.py, snapping.py) and gazecore
// (GazeCore.kt); the numbers behind each choice are in docs/IMPROVEMENTS.md.

// ------------------------------------------------------------- landmark features
// MediaPipe FaceLandmarker indices (478 points with irises).
export const R_CORNERS = [33, 133], L_CORNERS = [362, 263];
export const R_IRIS = 468, L_IRIS = 473;
const R_EAR = [33, 160, 158, 133, 153, 144], L_EAR = [362, 385, 387, 263, 373, 380];

function ratio(p, [a, b], iris) {
  const ax = p[b].x - p[a].x, ay = p[b].y - p[a].y;
  const w = Math.hypot(ax, ay) + 1e-6, ux = ax / w, uy = ay / w;
  const rx = p[iris].x - (p[a].x + p[b].x) / 2, ry = p[iris].y - (p[a].y + p[b].y) / 2;
  return [(rx * ux + ry * uy) / w, (rx * -uy + ry * ux) / w];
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
  let yaw = 0, pitch = 0;
  if (matrix && matrix.length === 16) {
    const r = (row, col) => matrix[col * 4 + row];
    yaw = Math.atan2(-r(2, 0), Math.hypot(r(0, 0), r(1, 0)));
    pitch = Math.atan2(r(2, 1), r(2, 2));
  }
  return { h: (rh + lh) / 2, v: (rv + lv) / 2, yaw, pitch, ear: (ear(pts, R_EAR) + ear(pts, L_EAR)) / 2 };
}

// ------------------------------------------------------------- calibration
// Linear, per axis, ridge: x from (iris h, yaw), y from (iris v, pitch). The desktop
// measured this beating a 2nd-order polynomial (220 vs 410 px held out) and all-features
// (227 vs 238 px): with ~12 dots, curvature and cross terms only fit noise.
const colsX = (f) => [f.h, f.yaw], colsY = (f) => [f.v, f.pitch];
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
  constructor(mx, my, cvPx, earOpen) { Object.assign(this, { mx, my, cvPx, earOpen }); }
  predict(f) { return { x: applyAxis(this.mx, colsX(f)), y: applyAxis(this.my, colsY(f)) }; }
  toJSON() { return { mx: this.mx, my: this.my, cvPx: this.cvPx, earOpen: this.earOpen }; }
  static fromJSON(o) { return o && o.mx ? new Calibration(o.mx, o.my, o.cvPx, o.earOpen) : null; }

  static fitLam(samples, lam) {
    return new Calibration(ridgeAxis(samples.map((s) => colsX(s.f)), samples.map((s) => s.x), lam),
      ridgeAxis(samples.map((s) => colsY(s.f)), samples.map((s) => s.y), lam), NaN, NaN);
  }

  /** Leave-one-dot-out error of each dot (median gaze vs the dot), fitted without it. */
  static heldOut(samples, lam) {
    const key = (s) => `${s.x},${s.y}`, dots = [...new Set(samples.map(key))];
    if (dots.length < 4) return [];
    return dots.map((d) => {
      const test = samples.filter((s) => key(s) === d), cal = Calibration.fitLam(samples.filter((s) => key(s) !== d), lam);
      const ps = test.map((s) => cal.predict(s.f));
      return Math.hypot(median(ps.map((p) => p.x)) - test[0].x, median(ps.map((p) => p.y)) - test[0].y);
    });
  }

  /** samples: [{f, x, y}] - features and the dot (viewport px) being looked at.
   *  Ridge strength picked per user by held-out error, as on the desktop. */
  static fit(samples) {
    if (samples.length < 20) throw new Error("Too few calibration samples - was the face visible?");
    let best = null;
    for (const lam of RIDGE_GRID) {
      const e = Calibration.heldOut(samples, lam);
      const m = e.length ? e.reduce((a, b) => a + b, 0) / e.length : Infinity;
      if (!best || m < best.m) best = { m, lam, med: e.length ? median(e) : NaN };
    }
    const cal = Calibration.fitLam(samples, best.lam);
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
    const need = target.repeat && this.lastId === target.id ? Dwell.REPEAT_S : this.dwellS * (target.risky ? 2 : 1);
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
