// Toggle flow with Chrome's fake camera (a test pattern, no face) and a mocked desktop
// gaze stream. No real gaze: this checks the switch, camera permission, pause, the
// Esc x3 off switch, persistence, and the dwell-select loop end to end.
import { test, expect } from "@playwright/test";

const CAL = { mx: { w: [600, 0, 0], mean: [0, 0], std: [1, 1] }, my: { w: [400, 0, 0], mean: [0, 0], std: [1, 1] }, cvPx: 80, earOpen: 0.3 };

async function openSettings(page) {
  await page.getByRole("button", { name: "Accessibility settings" }).click();
  return page.locator("gazectl-toggle").getByRole("switch", { name: "Eye control" });
}

test("camera: on, pause, Esc x3 off, choice remembered", async ({ page }) => {
  await page.goto("/");
  await page.evaluate((c) => { localStorage.setItem("gazectl.calibration", JSON.stringify(c)); localStorage.setItem("gazectl.source.choice", "camera"); }, CAL);
  await page.reload();
  const sw = await openSettings(page);
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await sw.click();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on", { timeout: 30000 });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  expect(await page.evaluate(() => GazeCtl.stream.getVideoTracks()[0].readyState)).toBe("live");
  await page.getByRole("button", { name: "Pause eye control" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "paused");
  await page.getByRole("button", { name: "Resume eye control" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on");
  // reload: the user's choice comes back on its own
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on", { timeout: 30000 });
  const track = await page.evaluateHandle(() => GazeCtl.stream.getVideoTracks()[0]);
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "off");
  expect(await track.evaluate((t) => t.readyState)).toBe("ended");   // camera released
  await expect(page.getByRole("button", { name: /eye control/i })).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => GazeCtl.state)).toBe("off");
});

test("camera: first use runs calibration; no face -> clear error, switch back off", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("gazectl.source.choice", "camera"));
  await page.reload();
  const sw = await openSettings(page);
  await sw.click();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "calibrating", { timeout: 30000 });
  await expect(page.getByText("Look at each dot until it disappears")).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "error", { timeout: 60000 });
  await expect(page.locator("gazectl-toggle").getByRole("status")).toContainText("face");
  await expect(sw).toHaveAttribute("aria-checked", "false");
});

test("desktop stream: gaze resting on a button selects it", async ({ page }) => {
  await page.routeWebSocket("ws://127.0.0.1:8766/gaze", (ws) => {
    ws.send(JSON.stringify({ type: "hello", app: "gazectl", version: "0.6.0", hz: 30 }));
    let timer;
    ws.onMessage(() => {});
    page.exposeFunction("__gazeAt", (x, y) => {
      clearInterval(timer);
      timer = setInterval(() => ws.send(JSON.stringify({ type: "gaze", x, y, fixation: true, confidence: 0.9, ts: Date.now() })), 33);
    }).catch(() => {});
  });
  await page.goto("/");
  const sw = await openSettings(page);
  await sw.click();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on", { timeout: 15000 });
  await expect(page.locator("gazectl-toggle").getByRole("status")).toContainText("desktop app");
  await page.getByRole("button", { name: "Close" }).click();
  const box = await page.getByRole("button", { name: "Repeat prescription" }).boundingBox();
  // screen coordinates the desktop app would send for the button's centre
  const pos = await page.evaluate(({ x, y }) => ({ x: x + screenX + (outerWidth - innerWidth) / 2, y: y + screenY + (outerHeight - innerHeight) - (outerWidth - innerWidth) / 2 }),
    { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await page.evaluate(({ x, y }) => window.__gazeAt(x, y), pos);
  await expect(page.locator("#log")).toHaveText("Selected: Repeat prescription", { timeout: 5000 });
});

test("turning off while it is still starting releases the camera", async ({ page }) => {
  // hold the model download so start-up is still in progress when Esc x3 comes
  let release;
  await page.route("**/face_landmarker.task", async (r) => { await new Promise((ok) => (release = ok)); await r.continue(); });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("gazectl.source.choice", "camera"));
  await page.reload();
  const sw = await openSettings(page);
  await sw.click();
  await expect.poll(() => page.evaluate(() => !!GazeCtl.stream), { timeout: 15000 }).toBe(true);
  const track = await page.evaluateHandle(() => GazeCtl.stream.getVideoTracks()[0]);
  for (let i = 0; i < 3; i++) await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "off");
  release?.();
  await page.waitForTimeout(1500);
  expect(await track.evaluate((t) => t.readyState)).toBe("ended");
  expect(await page.evaluate(() => [GazeCtl.state, !!GazeCtl.stream, !!document.querySelector("[data-gazectl-ui]")])).toEqual(["off", false, false]);
});

test("scroll strip: looking at ▼ keeps scrolling the page, ▲ scrolls back", async ({ page }) => {
  await page.routeWebSocket("ws://127.0.0.1:8766/gaze", (ws) => {
    ws.send(JSON.stringify({ type: "hello", app: "gazectl", version: "0.6.0", hz: 30 }));
    let timer;
    page.exposeFunction("__gazeAt", (x, y) => {
      clearInterval(timer);
      timer = setInterval(() => ws.send(JSON.stringify({ type: "gaze", x, y, fixation: true, confidence: 0.9 })), 33);
    }).catch(() => {});
  });
  await page.goto("/");
  await page.evaluate(() => { const d = document.createElement("div"); d.style.height = "6000px"; document.querySelector("main").append(d); });
  const sw = await openSettings(page);
  await sw.click();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on", { timeout: 15000 });
  await page.getByRole("button", { name: "Close" }).click();
  const at = async (name) => {
    const b = await page.getByRole("button", { name }).boundingBox();
    const pos = await page.evaluate(({ x, y }) => ({ x: x + screenX + (outerWidth - innerWidth) / 2, y: y + screenY + (outerHeight - innerHeight) - (outerWidth - innerWidth) / 2 }),
      { x: b.x + b.width / 2, y: b.y + b.height / 2 });
    await page.evaluate(({ x, y }) => window.__gazeAt(x, y), pos);
  };
  await at("Scroll down");
  await page.waitForTimeout(2600);           // 1.0 s first dwell, then every 0.4 s
  const down = await page.evaluate(() => scrollY);
  const vh = await page.evaluate(() => innerHeight);
  expect(down).toBeGreaterThan(vh * 0.4 * 3 - 10);   // at least 4 steps of 40%
  await at("Scroll up");
  await page.waitForTimeout(1800);
  expect(await page.evaluate(() => scrollY)).toBeLessThan(down);
});

async function mockStream(page) {
  await page.routeWebSocket("ws://127.0.0.1:8766/gaze", (ws) => {
    ws.send(JSON.stringify({ type: "hello", app: "gazectl", version: "0.6.0", hz: 30 }));
    let timer;
    page.exposeFunction("__gazeAt", (x, y) => {
      clearInterval(timer);
      timer = setInterval(() => ws.send(JSON.stringify({ type: "gaze", x, y, fixation: true, confidence: 0.9 })), 33);
    }).catch(() => {});
  });
}
async function lookAt(page, locator) {
  const b = await locator.boundingBox();
  const pos = await page.evaluate(({ x, y }) => ({ x: x + screenX + (outerWidth - innerWidth) / 2, y: y + screenY + (outerHeight - innerHeight) - (outerWidth - innerWidth) / 2 }),
    { x: b.x + b.width / 2, y: b.y + b.height / 2 });
  await page.evaluate(({ x, y }) => window.__gazeAt(x, y), pos);
}

test("menu by gaze: open it, End of page, Controls page, Back", async ({ page }) => {
  await mockStream(page);
  await page.goto("/");
  await page.evaluate(() => { const d = document.createElement("div"); d.style.height = "6000px"; document.querySelector("main").append(d); });
  await page.getByRole("link", { name: "Messages" }).click();          // a history entry for Back
  const sw = await openSettings(page);
  await sw.click();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on", { timeout: 15000 });
  await page.getByRole("button", { name: "Close" }).click();
  const menu = page.getByRole("dialog", { name: "Eye control menu" });

  await lookAt(page, page.getByRole("button", { name: "☰ Menu" }));
  await expect(menu).toBeVisible({ timeout: 4000 });
  await lookAt(page, menu.getByRole("button", { name: "End of page" }));
  await expect(menu).toBeHidden({ timeout: 4000 });
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 4000 }).toBeGreaterThan(3000);

  await lookAt(page, page.getByRole("button", { name: "☰ Menu" }));
  await expect(menu).toBeVisible({ timeout: 4000 });
  await lookAt(page, menu.getByRole("button", { name: "Controls" }));
  const controls = page.getByRole("dialog", { name: "Eye control: controls" });
  await expect(controls).toContainText("Press Esc three times", { timeout: 4000 });
  await lookAt(page, controls.getByRole("button", { name: "Back to menu" }));
  await expect(menu).toBeVisible({ timeout: 4000 });
  await lookAt(page, menu.getByRole("button", { name: "Back", exact: true }));
  await expect(page).not.toHaveURL(/#messages/, { timeout: 4000 });
});

test("settings switch lists the controls", async ({ page }) => {
  await page.goto("/");
  await openSettings(page);
  const t = page.locator("gazectl-toggle");
  await t.getByText("Controls: what your eyes can do").click();
  await expect(t.getByRole("row", { name: /Look at ▼ or ▲/ })).toBeVisible();
});

test("eye model loads from the self-hosted assets and runs in the browser", async ({ page }) => {
  await page.goto("/");
  const r = await page.evaluate(async () => {
    const BlazeGaze = window.__gazectlBlaze;
    const g = await BlazeGaze.create("/gazectl");
    const W = 640, H = 480, img = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4).fill(128) };
    const lm = Array.from({ length: 478 }, () => ({ x: 320, y: 240 }));
    Object.assign(lm, { 4: { x: 320, y: 260 }, 103: { x: 260, y: 180 }, 150: { x: 270, y: 330 }, 379: { x: 370, y: 330 }, 332: { x: 380, y: 180 }, 151: { x: 320, y: 190 }, 195: { x: 320, y: 250 } });
    const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -50, 1];
    const o = await g.run(img, lm, m);
    return o && [o.out.length, o.hid.length];
  });
  expect(r).toEqual([2, 16]);
});
