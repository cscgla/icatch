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
