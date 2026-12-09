import { describe, it, expect, beforeEach, vi } from "vitest";
import { buildReport, report, CONSENT } from "../src/metrics.js";

describe("opt-in metrics", () => {
  const store = {};
  beforeEach(() => {
    for (const k in store) delete store[k];
    globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)) };
    vi.stubGlobal("navigator", { sendBeacon: vi.fn(() => true) });
  });
  it("keeps only the listed numbers: no frames, landmarks, gaze points or URLs", () => {
    const r = buildReport({ sdk: "0.7.0", accuracyPx: 87, screenW: 1536, screenH: 864, frame: "x", landmarks: [1], gaze: { x: 1 }, url: "https://a", learnedClicks: 400 });
    expect(Object.keys(r).sort()).toEqual(["accuracyPx", "learnedClicks", "screenH", "screenW", "sdk"]);
    expect(r).toMatchObject({ accuracyPx: 90, screenW: 1500, screenH: 900, learnedClicks: 50 });
  });
  it("sends nothing without the user's consent, or without a site endpoint", () => {
    expect(report("https://m.example/r", { sdk: "0.7.0" })).toBeNull();
    store[CONSENT] = "1";
    expect(report(null, { sdk: "0.7.0" })).toBeNull();
    expect(navigator.sendBeacon).not.toHaveBeenCalled();
    expect(report("https://m.example/r", { sdk: "0.7.0", accuracyPx: 64 })).toEqual({ sdk: "0.7.0", accuracyPx: 60 });
    expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
  });
});
