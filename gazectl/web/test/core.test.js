import { describe, it, expect } from "vitest";
import { features, Calibration, grid, Median, Fixation, snap, Dwell, screenToViewport, R_IRIS, L_IRIS } from "../src/core.js";

function face(dx = 0, dy = 0) {   // 478 points: eye corners level, irises shifted by dx, dy
  const p = Array.from({ length: 478 }, () => ({ x: 300, y: 200 }));
  Object.assign(p[33], { x: 200, y: 200 }); Object.assign(p[133], { x: 260, y: 200 });
  Object.assign(p[362], { x: 340, y: 200 }); Object.assign(p[263], { x: 400, y: 200 });
  p[R_IRIS] = { x: 230 + dx, y: 200 + dy }; p[L_IRIS] = { x: 370 + dx, y: 200 + dy };
  return p;
}

describe("features", () => {
  it("iris centred -> 0, shifted right -> positive h, down -> positive v", () => {
    expect(features(face(), null).h).toBeCloseTo(0, 6);
    expect(features(face(6, 0), null).h).toBeCloseTo(0.1, 3);
    expect(features(face(0, 6), null).v).toBeCloseTo(0.1, 3);
  });
  it("is scale invariant (face nearer the camera)", () => {
    const s = face(6, 3).map((q) => ({ x: q.x * 2, y: q.y * 2 }));
    expect(features(s, null).h).toBeCloseTo(features(face(6, 3), null).h, 6);
  });
});

describe("calibration", () => {
  const dots = grid(1200, 800);
  const rnd = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5))(7);
  const sample = (d) => ({ f: { h: (d.x - 600) / 4000 + rnd() * 0.002, v: (d.y - 400) / 5000 + rnd() * 0.002, yaw: rnd() * 0.01, pitch: rnd() * 0.01, ear: 0.3 }, x: d.x, y: d.y });
  const samples = dots.flatMap((d) => Array.from({ length: 20 }, () => sample(d)));
  it("12 dots inside an 8% margin", () => {
    expect(dots).toHaveLength(12);
    expect(dots[0]).toEqual({ x: 96, y: 64 });
  });
  it("recovers a linear mapping; honest held-out error", () => {
    const cal = Calibration.fit(samples);
    const p = cal.predict({ h: 0.05, v: 0.04, yaw: 0, pitch: 0 });
    expect(Math.abs(p.x - 800)).toBeLessThan(30);
    expect(Math.abs(p.y - 600)).toBeLessThan(30);
    expect(cal.cvPx).toBeLessThan(60);
    expect(Calibration.fromJSON(JSON.parse(JSON.stringify(cal))).predict({ h: 0, v: 0, yaw: 0, pitch: 0 }).x).toBeCloseTo(cal.predict({ h: 0, v: 0, yaw: 0, pitch: 0 }).x, 6);
  });
  it("refuses too few samples", () => expect(() => Calibration.fit(samples.slice(0, 5))).toThrow());
});

describe("smoothing", () => {
  it("median removes a one-frame spike", () => {
    const m = new Median(5);
    [100, 101, 99, 900, 100].forEach((x) => m.push(x, 0));
    expect(m.push(100, 0).x).toBe(100);
  });
  it("fixation holds the centre and needs 3 outliers to jump", () => {
    const f = new Fixation(60, 0.15);
    let t = 0;
    for (let i = 0; i < 10; i++) f.update(100 + (i % 2) * 10, 100, (t += 0.033));
    expect(f.fixating).toBe(true);
    f.update(500, 100, (t += 0.033)); f.update(500, 100, (t += 0.033));
    expect(f.centre.x).toBeLessThan(120);
    f.update(500, 100, (t += 0.033));
    expect(f.fixating).toBe(false);
  });
});

describe("snap", () => {
  const A = { id: "a", x: 0, y: 0, w: 100, h: 100 }, B = { id: "b", x: 130, y: 0, w: 100, h: 100 };
  it("nearest within radius, none beyond", () => {
    expect(snap(50, 50, [A, B], 60).id).toBe("a");
    expect(snap(50, 400, [A, B], 60)).toBeNull();
  });
  it("sticks to the current target unless another is clearly closer", () => {
    expect(snap(125, 50, [A, B], 60, A).id).toBe("a");   // b only 25 px closer
    expect(snap(200, 50, [A, B], 120, A).id).toBe("b");
  });
});

describe("dwell", () => {
  const T = { id: "t", x: 0, y: 0, w: 200, h: 200 };
  const run = (d, target, until, xy = () => [100, 100], fix = () => true) => {
    const hits = [];
    for (let t = 0; t <= until + 1e-9; t += 0.05) { const [x, y] = xy(t); const h = d.update(t, target, x, y, fix(t)); if (h) hits.push(+t.toFixed(2)); }
    return hits;
  };
  it("fires after the dwell time", () => expect(run(new Dwell(1), T, 1.2)[0]).toBeCloseTo(1, 1));
  it("risky targets need twice as long", () => expect(run(new Dwell(1), { ...T, risky: true }, 2.2)[0]).toBeCloseTo(2, 1));
  it("smart cancel: straying from the resting point restarts the ring", () => {
    const hits = run(new Dwell(1), T, 1.8, (t) => (t < 0.6 ? [20, 20] : [190, 190]));
    expect(hits[0]).toBeCloseTo(1.6, 1);   // restarted at 0.6, so not at 1.0
  });
  it("ring freezes while the eyes travel", () => {
    const hits = run(new Dwell(1), T, 1.6, undefined, (t) => !(t > 0.3 && t < 0.8));
    expect(hits[0]).toBeGreaterThan(1.4);
  });
  it("auto-repeat tiles fire again every 0.4 s", () => {
    const hits = run(new Dwell(1, 0.6), { ...T, repeat: true }, 2.0);
    expect(hits.length).toBeGreaterThanOrEqual(3);
  });
});

it("maps screen px into the viewport", () => {
  const win = { screenX: 100, screenY: 50, outerWidth: 1216, innerWidth: 1200, outerHeight: 900, innerHeight: 800 };
  expect(screenToViewport(108 + 10, 50 + 100 - 8 + 20, win)).toEqual({ x: 10, y: 20 });
});

import { bestModel, OnlineCorrection, PersonalHead } from "../src/core.js";
import { homography } from "../src/blazegaze.js";

it("model choice: eye model + lid when every frame has them, else axis + lid", () => {
  expect(bestModel([{ dist: 50, cnn: [0.1, 0.2], lid: 0.1 }])).toBe("geo+cnn+lu");
  expect(bestModel([{ dist: 50, cnn: [NaN, NaN], lid: 0.1 }])).toBe("axis+lu");
});

it("click-learning fixes a gaze that falls short of the target", () => {
  const oc = new OnlineCorrection(1000, 800);
  for (let i = 0; i < 30; i++) {
    const tx = 100 + (i % 6) * 160, ty = 100 + Math.floor(i / 6) * 150;
    const raw = { x: 500 + (tx - 500) * 0.6 + 30, y: 400 + (ty - 400) * 0.6 };
    oc.add(Array(5).fill(raw), { x: tx, y: ty }, { w: 80, h: 40 }, i);
  }
  oc.tick(100);
  const p = oc.apply(500 + 400 * 0.6 + 30, 400);
  expect(Math.abs(p.x - 900)).toBeLessThan(60);
  oc.add(Array(5).fill({ x: 0, y: 0 }), { x: 900, y: 700 }, { w: 80, h: 40 }, 200); oc.cancel(); oc.tick(1e9);
  expect(oc.pairs.length).toBe(30);   // an undone click is never learned
});

it("personal head learns an offset tied to how the eyes look", () => {
  const h = new PersonalHead(), row = (a, err) => ({ h: [a, 1 - a, ...Array(14).fill(0)], raw: { x: 0, y: 0 }, t: { x: err, y: 0 } });
  h.setCalibration(Array.from({ length: 40 }, (_, i) => row(i % 2, (i % 2) * 100)));
  for (let i = 0; i < 10; i++) h.addPick(row(i % 2, (i % 2) * 100));
  h.refit(null);
  // strongly regularised (RIDGE 300, as measured): it moves the right way, cautiously
  expect(h.apply(row(1, 0).h).x - h.apply(row(0, 0).h).x).toBeGreaterThan(5);
});

it("homography maps the 4 corners", () => {
  const H = homography([[10, 20], [12, 300], [400, 310], [390, 15]], [[0, 0], [0, 512], [512, 512], [512, 0]]);
  const [x, y, w] = [0, 1, 2].map((r) => H[r][0] * 400 + H[r][1] * 310 + H[r][2]);
  expect(Math.hypot(x / w - 512, y / w - 512)).toBeLessThan(1e-6);
});

describe("FatigueMonitor", () => {
  it("learns the baseline, flags shakier fixations, and recovers", async () => {
    const { FatigueMonitor } = await import("../src/core.js");
    const m = new FatigueMonitor({ baseS: 20 });
    let s = 1; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32) - 0.5;
    const run = (sec, jit, t0) => { let changed = 0; for (let t = t0; t < t0 + sec; t += 1 / 30) changed += m.push(500 + rnd() * jit, 300 + rnd() * jit, t, true); return changed; };
    run(60, 20, 0);
    expect(m.tired).toBe(false);
    run(90, 34, 60);                 // 1.7x jitter
    expect(m.tired).toBe(true);
    run(120, 20, 150);
    expect(m.tired).toBe(false);
  });
});
