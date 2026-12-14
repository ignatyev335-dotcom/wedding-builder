import assert from "node:assert/strict";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.origin + "/" === origin.href && origin.protocol === "http:"
  && origin.hostname === "127.0.0.1" && process.env.VOWLY_DISPOSABLE_DB === "1");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--disable-gpu", "--disable-dev-shm-usage"] });
try {
  const page = await browser.newPage({ baseURL: origin.origin, reducedMotion: "reduce" });
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    && route.request().method() === "GET" ? route.continue() : route.abort());
  await page.goto("/demo/red-window");
  await page.locator('[data-invitation-ready="true"]').waitFor();
  const invitation = page.locator('[data-invitation-theme="FOLK"]');
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const data = await invitation.evaluate(async el => {
      await document.fonts.ready;
      const style = getComputedStyle;
      const px = parseFloat;
      const blocks = [...el.querySelectorAll('[data-vowly-block]:not([data-vowly-block="HERO"],[hidden])')];
      const metric = node => {
        const s = style(node);
        return { font: s.fontFamily, size: px(s.fontSize), leading: px(s.lineHeight) / px(s.fontSize) };
      };
      return {
        blocks: blocks.map(node => {
          const s = style(node);
          const title = node.querySelector("h2");
          return [node.dataset.vowlyBlock, px(s.paddingTop), px(s.paddingBottom), metric(title)];
        }),
        summary: metric(el.querySelector("[data-folk-faq] summary")),
        transfer: metric(el.querySelector('[data-vowly-block="TRANSFER"] .transfer-details > span:nth-child(2) strong')),
        timer: [...el.querySelectorAll("[data-countdown-unit] small")].map(metric),
        coverButton: el.querySelector("[data-folk-toggle]").getBoundingClientRect().height,
        noOverflow: document.documentElement.scrollWidth <= innerWidth,
      };
    });
    assert.equal(data.blocks.length, 11);
    for (const [id, top, bottom, title] of data.blocks) {
      assert.ok(top >= 26 && top <= 65, width + "px: " + id + " section top spacing " + top);
      assert.ok(Math.abs(top - bottom) <= 5, width + "px: " + id + " unbalanced section insets");
      assert.ok(title.font.includes("Triodion"), id + " should retain the display type");
      assert.ok(title.size >= 31 && title.size <= 67 && title.leading >= 1.09,
        width + "px: " + id + " heading typography " + JSON.stringify(title));
      if (id === "TIMELINE" && width >= 760) assert.ok(title.size >= 38, "two-column program heading lost its hierarchy");
    }
    assert.ok(data.summary.font.includes("Studio Sans") && data.summary.size >= 16 && data.summary.leading >= 1.35,
      width + "px: long FAQ questions need readable typography");
    assert.ok(data.transfer.font.includes("Studio Sans") && data.transfer.size >= 15 && data.transfer.leading >= 1.35,
      width + "px: pickup address needs readable typography");
    assert.equal(data.timer.length, 4);
    assert.ok(data.timer.every(unit => unit.size >= 12 && unit.leading >= 1.2), width + "px: timer labels too small");
    assert.ok(data.coverButton >= 44 && data.noOverflow);
  }
  await page.goto("/demo/red-window/after-wedding");
  await page.locator('[data-invitation-ready="true"] [data-vowly-block="POST_WEDDING"]').waitFor();
  assert.equal(await page.locator('[data-vowly-block="RSVP"]').count(), 0);
  assert.ok(await page.locator('[data-vowly-block="POST_WEDDING"] h2').evaluate(el =>
    parseFloat(getComputedStyle(el).fontSize) <= 67));
  await page.goto("/demo/silver-frost");
  await page.locator('[data-invitation-ready="true"]').waitFor();
  assert.equal(await page.locator('[data-invitation-theme="FOLK"]').count(), 0);
  console.log("Red Window: balanced chapter insets, readable display and utility type across 320–1440px, after-wedding intact");
} finally {
  await browser.close();
}
