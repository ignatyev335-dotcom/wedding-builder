import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3109");
assert.ok(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname));
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined });

try {
  for (const [slug, width, reducedMotion] of [
    ["svadebnaya-vecherinka", 390, "no-preference"],
    ["mayskaya-siren", 390, "no-preference"],
    ["golubaya-gortenziya", 389, "no-preference"],
    ["siniy-chas", 393, "no-preference"],
    ["barhatny-sezon", 390, "no-preference"],
    ["svet", 1440, "no-preference"],
    ["in-frame", 390, "reduce"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 840 }, reducedMotion });
    await page.goto(new URL("/demo/" + slug, origin).href, { waitUntil: "domcontentloaded" });
    await page.locator('[data-invitation-ready="true"] article[data-edition]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const timeline = page.locator('[data-vowly-block="TIMELINE"]');
    assert.ok(await timeline.evaluate(el => el.getBoundingClientRect().top > innerHeight));
    await timeline.evaluate(el => {
      window.entrances = [];
      el.addEventListener("animationstart", event => {
        if (event.target === el) window.entrances.push(event.animationName);
      });
    });
    const enter = () => timeline.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "start" }));
    // At a slow scroll the old animation finished before the title was visible.
    await timeline.evaluate(el => window.scrollBy({
      top: el.getBoundingClientRect().top - innerHeight + 40, behavior: "instant",
    }));
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.entrances.length), 0);
    await page.evaluate(() => window.scrollBy({ top: 110, behavior: "instant" }));
    if (reducedMotion === "no-preference") {
      await page.waitForFunction(() => window.entrances.length > 0, null, { timeout: 3000 });
      await timeline.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(150);
    await enter();
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => window.entrances.length), reducedMotion === "reduce" ? 0 : 1);
    assert.equal(await timeline.evaluate(el => getComputedStyle(el).opacity), "1");
    const faq = page.locator('[data-vowly-block="FAQ"] summary').first();
    const isOpen = () => faq.evaluate(el => el.parentElement.open);
    const initial = await isOpen();
    await faq.focus();
    await faq.press("Enter");
    assert.equal(await isOpen(), !initial);
    await faq.press("Enter");
    assert.equal(await isOpen(), initial);
    await page.close();
    console.log("PASS", slug, width, reducedMotion);
  }
} finally {
  await browser.close();
}
