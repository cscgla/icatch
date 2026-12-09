// Main-thread cost and CPU of the in-browser tracker on REAL face frames: Chrome's fake
// camera plays a video made from dataset photos (kept outside the repo), the demo page
// turns eye control on, and we read GazeCtl.stats plus Chrome's own task time.
// Run (demo built: npm run build:demo):  node tools/perf.mjs <video.y4m> [seconds]
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
const [video, secs = "10"] = process.argv.slice(2);
const srv = spawn("npx", ["vite", "preview", "demo", "--outDir", "../dist-demo", "--port", "4174", "--strictPort"], { shell: true });
await new Promise((r) => setTimeout(r, 3000));
const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", ...(video !== "none" ? [`--use-file-for-fake-video-capture=${video}`] : [])] });
try {
  const ctx = await b.newContext({ permissions: ["camera"] }), p = await ctx.newPage();
  await p.goto("http://localhost:4174/");
  if (process.env.OPTS) await p.evaluate((o) => (window.__perfOpts = o), JSON.parse(process.env.OPTS));
  await p.evaluate(() => { localStorage.setItem("gazectl.calibration", JSON.stringify({ mx: { w: [600, 0, 0, 0], mean: [0, 0, 0], std: [1, 1, 1] }, my: { w: [400, 0, 0, 0], mean: [0, 0, 0], std: [1, 1, 1] }, cvPx: 80, earOpen: 0.01, model: "axis+lu" })); });
  await p.evaluate(() => GazeCtl.enable({ source: "camera", ...(window.__perfOpts || {}) }));
  await p.waitForTimeout(3000);
  const cdp = await ctx.newCDPSession(p); await cdp.send("Performance.enable");
  const m0 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  await p.evaluate(() => { GazeCtl.stats = { frames: 0, mainMs: 0, maxMs: 0, eyeRuns: 0 }; });
  await p.waitForTimeout(+secs * 1000);
  const m1 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const st = await p.evaluate(() => ({ ...GazeCtl.stats, face: !!GazeCtl.lastFeat, eye: !!GazeCtl.eyeOut }));
  console.log(JSON.stringify({ fps: +(st.frames / secs).toFixed(1), mainMsPerFrame: +(st.mainMs / st.frames).toFixed(2), maxMs: +st.maxMs.toFixed(1),
    eyeRunsPerS: +(st.eyeRuns / secs).toFixed(1), rendererTaskPct: +(100 * (m1.TaskDuration - m0.TaskDuration) / +secs).toFixed(1), face: st.face, eye: st.eye }));
} finally { await b.close(); srv.kill(); process.exit(0); }
