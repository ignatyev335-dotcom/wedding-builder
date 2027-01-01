import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3467");
assert.ok(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname));

async function checkScroll(page) {
  const home = page.getByRole("link", { name: "На главную", exact: true });
  assert.equal(await home.getAttribute("href"), "/#templates");
  const choices = page.getByRole("navigation", { name: "Варианты приглашения" });
  const music = page.locator("[data-cover-audio] button");
  async function checkVisible() {
    await page.waitForFunction(() => document.querySelector("[data-cover-audio] button")?.getBoundingClientRect().left >= 0);
    await page.waitForFunction(() => document.querySelector('header a[href="/#templates"]')?.getBoundingClientRect().top >= 0);
    const buttons = [home, page.locator('header a[href^="/create?"]'), ...await choices.getByRole("link").all(), music];
    const boxes = await Promise.all(buttons.map(button => button.boundingBox()));
    for (const [i, a] of boxes.entries()) {
      const { width, height } = page.viewportSize();
      assert.ok(a.x >= 0 && a.x + a.width <= width && a.y >= 0 && a.y + a.height <= height, "control outside viewport");
      for (const b of boxes.slice(i + 1)) {
        assert.ok(a.y + a.height <= b.y || b.y + b.height <= a.y || a.x + a.width <= b.x || b.x + b.width <= a.x,
          "overlapping demo controls");
      }
    }
    for (const button of buttons) await button.click({ trial: true, timeout: 3000 });
  }
  await page.evaluate(() => document.fonts.ready);
  await checkVisible();
  const travel = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  if (travel < 24) {
    assert.ok(new URL(page.url()).pathname.endsWith("/after-wedding"), "the invitation must scroll");
    return;
  }
  // Stay clear of end-of-page scroll adjustments as the last photos and fonts load.
  await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), Math.min(800, travel));
  await page.waitForFunction(() => document.querySelector('header a[href="/#templates"]').getBoundingClientRect().bottom <= 0);
  const bottom = await page.evaluate(() => scrollY);
  assert.ok(bottom > 1);
  await page.evaluate(() => scrollBy({ top: -1, behavior: "instant" }));
  await page.waitForFunction(() => document.querySelector('header a[href="/#templates"]').getBoundingClientRect().top >= 0);
  assert.equal(await page.evaluate(() => scrollY), bottom - 1);
  await page.evaluate(() => scrollBy({ top: -20, behavior: "instant" }));
  await checkVisible();
}

for (const [slug, width, height, first] of [
  ["in-frame", 320, 640, "Приглашение"],
  ["svet", 390, 844, "Без фото"],
  ["in-frame", 1440, 840, "Приглашение"],
  ["svet", 1440, 840, "Без фото"],
]) {
  const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce", deviceScaleFactor: 1 });
    await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2","no"));
    page.setDefaultNavigationTimeout(120_000);
    const path = "/demo/" + slug;
    await page.goto(new URL(path, origin).href, { waitUntil: "domcontentloaded" });
    const choices = page.getByRole("navigation", { name: "Варианты приглашения" });
    const ready = page.locator('[data-invitation-ready="true"]');
    await ready.waitFor({ timeout: 120_000 });
    const labels = await choices.getByRole("link").allTextContents();
    assert.deepEqual(labels, first === "Приглашение" ? [first, "После свадьбы"] : ["С фото", first, "После свадьбы"]);
    for (const [label, target] of [["После свадьбы", path + "/after-wedding"], [first, path + (first === "Без фото" ? "?cover=plain" : "")]]) {
      await checkScroll(page);
      await choices.getByRole("link", { name: label, exact: true }).click();
      await page.waitForURL(new URL(target, origin).href);
      await ready.waitFor();
      assert.deepEqual(await choices.getByRole("link").allTextContents(), labels);
      assert.deepEqual(await choices.locator('[aria-current="page"]').allTextContents(), [label]);
      assert.equal(await page.evaluate(() => scrollY), 0);
    }
    console.log("OK", slug, width);
  } finally {
    await browser.close();
  }
}
