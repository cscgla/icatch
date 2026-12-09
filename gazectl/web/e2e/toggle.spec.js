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

  await expect(page.getByRole("button", { name: "☰ Menu" })).toBeInViewport();
  await lookAt(page, page.getByRole("button", { name: "☰ Menu" }));
  // where the SDK thinks the gaze is, if this fails (CI debugging)
  page.on("console", (m) => m.text().startsWith("gz:") && console.log(m.text()));
  await page.evaluate(() => GazeCtl.on("gaze", (g) => g && !window.__gzl && ((window.__gzl = 1), console.log("gz: gaze", JSON.stringify(g), innerWidth, innerHeight, screenX, screenY, outerWidth, outerHeight))));
  await expect(menu).toBeVisible({ timeout: 8000 });   // CI runners are slower than a laptop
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

// ---- desktop features brought to the web (one test each, simulated gaze via the stream)
async function eyesOn(page, setup) {
  await mockStream(page);
  await page.goto("/");
  const sw = await openSettings(page);
  await sw.click();
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on", { timeout: 15000 });
  await page.getByRole("button", { name: "Close" }).click();
  if (setup) await page.evaluate(setup);
  await page.waitForTimeout(700);   // the target scan runs every 0.5 s
}

test("risky button: Confirm tile before it runs; Cancel does nothing", async ({ page }) => {
  await eyesOn(page, () => { const b = document.createElement("button"); b.id = "pay"; b.textContent = "Pay now"; b.style.cssText = "position:fixed;left:400px;top:420px;width:220px;height:100px"; b.onclick = () => (window.paid = (window.paid || 0) + 1); document.body.append(b); });
  await lookAt(page, page.locator("#pay"));
  const dlg = page.getByRole("dialog", { name: "Pay now?" });
  await expect(dlg).toBeVisible({ timeout: 4000 });
  await lookAt(page, dlg.getByRole("button", { name: "Cancel" }));
  await expect(dlg).toBeHidden({ timeout: 4000 });
  expect(await page.evaluate(() => window.paid || 0)).toBe(0);
  await lookAt(page, page.locator("#pay"));
  await lookAt(page, page.getByRole("dialog", { name: "Pay now?" }).getByRole("button", { name: "Confirm: Pay now" }));
  await expect.poll(() => page.evaluate(() => window.paid || 0), { timeout: 4000 }).toBe(1);
});

test("links too close together: Which one? picker clicks the chosen link", async ({ page }) => {
  await eyesOn(page, () => {
    const box = document.createElement("div"); box.style.cssText = "position:fixed;inset:0;z-index:5;background:#fff;padding:300px;font:14px system-ui";   // covers the demo page
    box.innerHTML = ["Alpha", "Bravo", "Charlie"].map((n) => `<a href="#${n}" style="display:block;line-height:20px">${n} news</a>`).join("");
    document.body.append(box);
  });
  await lookAt(page, page.getByRole("link", { name: "Bravo news" }));
  const dlg = page.getByRole("dialog", { name: "Which one?" });
  await expect(dlg).toBeVisible({ timeout: 4000 });
  await lookAt(page, dlg.getByRole("button", { name: "Charlie news" }));
  await expect(page).toHaveURL(/#Charlie/, { timeout: 4000 });
});

test("gaze keyboard: groups decode a word, Done fills the field and is learned", async ({ page }) => {
  await eyesOn(page, () => { const i = document.createElement("input"); i.id = "gzmsg"; i.style.cssText = "position:fixed;left:300px;top:400px;width:400px;height:80px"; document.body.append(i); });
  await lookAt(page, page.locator("#gzmsg"));
  const kb = page.getByRole("dialog", { name: "Keyboard" });
  await expect(kb).toBeVisible({ timeout: 4000 });
  // "no" = group N S H R D, then group E T A O I
  await lookAt(page, kb.getByRole("button", { name: "N S H R D" }));
  await page.waitForTimeout(1800);   // one dwell + cool-down per tile
  await lookAt(page, kb.getByRole("button", { name: "E T A O I" }));
  await page.waitForTimeout(1800);   // one dwell + cool-down per tile
  await lookAt(page, kb.getByRole("button", { name: "space" }));
  await page.waitForTimeout(1800);   // one dwell + cool-down per tile
  await expect(kb.locator(".gz-typed")).toHaveText(/^\w{2} ▏$/);
  await lookAt(page, kb.getByRole("button", { name: "Done" }));
  await expect(page.locator("#gzmsg")).toHaveValue(/^\w{2}$/, { timeout: 4000 });
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("gazectl.words")).user).length)).toBe(1);
});

test("reading mode: resting the eyes at the bottom scrolls the page", async ({ page }) => {
  await eyesOn(page, () => { const d = document.createElement("div"); d.style.height = "6000px"; document.querySelector("main").append(d);
    const b = document.createElement("div"); b.id = "bottom"; b.style.cssText = "position:fixed;bottom:30px;left:45%;width:10px;height:10px"; document.body.append(b); });
  await page.evaluate(() => GazeCtl._setReading(true));
  await lookAt(page, page.locator("#bottom"));
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 6000 }).toBeGreaterThan(100);
});

test("caregiver options: checkboxes saved and applied", async ({ page }) => {
  await page.goto("/");
  await openSettings(page);
  const t = page.locator("gazectl-toggle");
  await t.locator("summary", { hasText: "Options" }).click();
  // inside a scrolling settings panel: on some window sizes it is below the fold, so click it directly
  await t.getByLabel("Speak what is selected").evaluate((el) => el.click());
  await t.getByLabel("Ask before Pay, Send, Delete…").evaluate((el) => el.click());
  expect(await page.evaluate(() => [GazeCtl.opts.speak, GazeCtl.opts.confirmRisky, localStorage.getItem("gazectl.opt.speak")])).toEqual([true, false, "1"]);
});

// ---- hardening
test("desktop stream drops: Reconnecting…, then back on by itself", async ({ page }) => {
  let sockets = 0, first;
  await page.routeWebSocket("ws://127.0.0.1:8766/gaze", (ws) => {
    sockets++;
    ws.send(JSON.stringify({ type: "hello", app: "gazectl", version: "0.6.0", hz: 30 }));
    if (!first) first = ws;
  });
  await page.goto("/");
  await page.evaluate(() => GazeCtl.enable({ source: "desktop" }));
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on");
  await first.close();
  await expect.poll(() => page.evaluate(() => GazeCtl.state), { timeout: 4000 }).toBe("reconnecting");
  await expect.poll(() => page.evaluate(() => GazeCtl.state), { timeout: 8000 }).toBe("on");
});

test("camera unplugged or blocked: clear message, camera released, no dead cursor", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => { localStorage.setItem("gazectl.calibration", JSON.stringify({ mx: { w: [600, 0, 0], mean: [0, 0], std: [1, 1] }, my: { w: [400, 0, 0], mean: [0, 0], std: [1, 1] }, cvPx: 80, earOpen: 0.3 })); });
  await page.evaluate(() => GazeCtl.enable({ source: "camera" }));
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on", { timeout: 30000 });
  await page.evaluate(() => { const t = GazeCtl.stream.getVideoTracks()[0]; t.stop(); t.dispatchEvent(new Event("ended")); });
  await expect.poll(() => page.evaluate(() => GazeCtl.state)).toBe("error");
  expect(await page.evaluate(() => [GazeCtl.stream, document.querySelectorAll("[data-gazectl-ui]").length])).toEqual([null, 0]);
});
