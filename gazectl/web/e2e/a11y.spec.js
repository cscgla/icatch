// WCAG 2.2 AA audit (axe-core) of everything GazeCtl adds to a page: the settings switch,
// the on-screen controls, the menu, the keyboard and the Confirm panel. The demo page
// around them is not audited (it's not part of the SDK).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
async function audit(page, include) {
  const r = await new AxeBuilder({ page }).include(include).withTags(TAGS).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.length} (${v.nodes[0]?.target})`);
}
async function on(page) {
  await page.routeWebSocket("ws://127.0.0.1:8766/gaze", (ws) => ws.send(JSON.stringify({ type: "hello", app: "gazectl", version: "0.6.0", hz: 30 })));
  await page.goto("/");
  await page.evaluate(() => GazeCtl.enable({ source: "desktop" }));
  await expect(page.locator("body")).toHaveAttribute("data-gazectl", "on");
}

test("settings switch, Options and Controls open: no WCAG 2.2 AA violations", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Accessibility settings" }).click();
  await page.locator("gazectl-toggle details").evaluateAll((ds) => ds.forEach((d) => (d.open = true)));
  expect(await audit(page, "gazectl-toggle")).toEqual([]);
});

test("eye control on, menu, keyboard, Confirm: no WCAG 2.2 AA violations", async ({ page }) => {
  await on(page);
  expect(await audit(page, "[data-gazectl-ui]")).toEqual([]);
  await page.evaluate(() => GazeCtl.openMenu());
  expect(await audit(page, "[data-gazectl-ui]")).toEqual([]);
  await page.evaluate(() => { const i = document.createElement("input"); document.body.append(i); GazeCtl.openKeyboard(i); });
  expect(await audit(page, "[data-gazectl-ui]")).toEqual([]);
  await page.evaluate(() => GazeCtl.openPanel("Pay now?", [[{ label: "Confirm: Pay now" }, { label: "Cancel" }]]));
  expect(await audit(page, "[data-gazectl-ui]")).toEqual([]);
});

test("languages: Chinese, Malay and Tamil pages get translated controls", async ({ page }) => {
  for (const [lang, pause] of [["zh", "暂停眼控"], ["ms", "Jeda kawalan mata"], ["ta", "கண் கட்டுப்பாட்டை இடைநிறுத்து"]]) {
    await on(page);
    await page.evaluate(async (l) => { GazeCtl.disable(); await GazeCtl.enable({ source: "desktop", lang: l }); }, lang);
    await expect(page.locator("[data-gazectl-ui] .gz-pause")).toHaveText(pause);
    await page.evaluate(() => GazeCtl.disable());
  }
});

test("right-to-left page: controls on the left edge; reduced motion: no smooth scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await on(page);
  await page.evaluate(async () => { GazeCtl.disable(); document.documentElement.dir = "rtl"; await GazeCtl.enable({ source: "desktop" }); });
  const box = await page.locator("[data-gazectl-ui] .gz-strip").boundingBox();
  expect(box.x).toBeLessThan(100);
  await page.evaluate(() => { const d = document.createElement("div"); d.style.height = "6000px"; document.body.append(d); GazeCtl.scroll(1); });
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(100);   // instant, not animated
});

// ---- items 26-29
test("first calibration: accuracy grade and a 3-target practice; menu has Practice", async ({ page }) => {
  await on(page);
  await page.evaluate(() => { GazeCtl.cal = { cvPx: 72 }; GazeCtl.practice({ intro: true }); });
  const p = page.locator("[data-gazectl-ui] .gz-menu");
  await expect(p).toContainText("Accuracy: Good (~72 px)");
  for (let i = 0; i < 3; i++) { const want = (await p.locator("h2").textContent()).replace("Look at ", ""); await p.getByRole("button", { name: want }).click(); }
  await expect(p.locator("h2")).toContainText("Practice done: 3 / 3");
  expect(await audit(page, "[data-gazectl-ui]")).toEqual([]);
});

test("Call for help: confirm first, then a full-screen alert and an emergency event", async ({ page }) => {
  await on(page);
  await page.evaluate(() => { window.sos = 0; GazeCtl.on("emergency", () => window.sos++); GazeCtl.openMenu(); });
  await page.getByRole("button", { name: "Call for help" }).click();
  expect(await page.evaluate(() => window.sos)).toBe(0);                     // not yet: Confirm / Cancel first
  await page.getByRole("button", { name: "Confirm: Call for help" }).click();
  await expect(page.getByRole("alertdialog", { name: "I need help" })).toBeVisible();
  expect(await page.evaluate(() => window.sos)).toBe(1);
  expect(await audit(page, "[data-gazectl-ui]")).toEqual([]);
  await page.getByRole("button", { name: "I'm OK" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
});

test("caregiver: usage table, settings code copied on one device applies on another", async ({ page, browser }) => {
  await page.goto("/");
  await page.evaluate(() => { localStorage.setItem("gazectl.dwell", "1.6"); localStorage.setItem("gazectl.opt.speak", "1");
    localStorage.setItem("gazectl.stats", JSON.stringify({ days: { "2026-12-08": { selections: 41, minutes: 25, help: 0 } }, cal: [{ t: 0, px: 95 }] })); });
  await page.getByRole("button", { name: "Accessibility settings" }).click();
  const t = page.locator("gazectl-toggle");
  await t.locator("summary", { hasText: "For caregivers" }).click();
  await expect(t.getByRole("table")).toContainText("41");
  await t.getByRole("button", { name: "Copy settings code" }).evaluate((b) => b.click());
  const code = await t.locator("#code").inputValue();
  expect(code).toMatch(/^GZ1-/);
  expect(await audit(page, "gazectl-toggle")).toEqual([]);
  const other = await browser.newPage(); await other.goto("/");   // a separate browser profile: the user's device
  await other.getByRole("button", { name: "Accessibility settings" }).click();
  const t2 = other.locator("gazectl-toggle");
  await t2.locator("summary", { hasText: "For caregivers" }).click();
  await t2.locator("#code").fill(code);
  await t2.getByRole("button", { name: "Apply" }).evaluate((b) => b.click());
  await expect(t2.locator("#codemsg")).toContainText("Settings applied: 2");
  expect(await other.evaluate(() => [localStorage.getItem("gazectl.dwell"), localStorage.getItem("gazectl.opt.speak")])).toEqual(["1.6", "1"]);
});

test("every menu tile is on screen (gaze can't scroll the menu), even on a small laptop", async ({ page }) => {
  for (const size of [{ width: 1280, height: 720 }, { width: 1366, height: 560 }, { width: 1024, height: 520 }]) {
    await page.setViewportSize(size);
    await on(page);
    await page.evaluate(() => GazeCtl.openMenu());
    const boxes = await page.locator("[data-gazectl-ui] .gz-menu button").evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().bottom));
    expect(Math.max(...boxes), JSON.stringify(size)).toBeLessThanOrEqual(size.height);
    await page.evaluate(() => GazeCtl.disable());
  }
});

test("Menu and Pause tiles never overlap, even with long translations", async ({ page }) => {
  for (const lang of ["en", "ta", "ms"]) {
    await on(page);
    await page.evaluate(async (l) => { GazeCtl.disable(); await GazeCtl.enable({ source: "desktop", lang: l }); }, lang);
    const [a, b] = await Promise.all([".gz-menubtn", ".gz-pause"].map((c) => page.locator(`[data-gazectl-ui] ${c}`).boundingBox()));
    expect(a.x + a.width <= b.x || b.x + b.width <= a.x, lang).toBe(true);
    await page.evaluate(() => GazeCtl.disable());
  }
});

test("Talk: a phrase is spoken and learned into Quick; Yes / No tiles fill half the screen", async ({ page }) => {
  await on(page);
  await page.evaluate(() => { window.spoken = []; speechSynthesis.speak = (u) => window.spoken.push([u.text, u.lang]); GazeCtl.openMenu(); });
  await page.getByRole("button", { name: "Talk", exact: true }).click();
  await page.getByRole("button", { name: "Needs" }).click();
  await page.getByRole("button", { name: "💧 I am thirsty" }).click();
  expect(await page.evaluate(() => window.spoken)).toEqual([["I am thirsty", "en-SG"]]);
  expect(await audit(page, "[data-gazectl-ui]")).toEqual([]);
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Quick" }).click();
  await expect(page.getByRole("button", { name: "💧 I am thirsty" })).toBeVisible();
  await page.evaluate(() => GazeCtl.openTalk("yesno"));
  const yes = await page.getByRole("button", { name: "Yes", exact: true }).boundingBox();
  expect(yes.height).toBeGreaterThan(page.viewportSize().height * 0.45);
  expect(await audit(page, "[data-gazectl-ui]")).toEqual([]);
});
