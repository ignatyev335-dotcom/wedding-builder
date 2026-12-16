import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1", "Use a local build");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--disable-gpu", "--disable-dev-shm-usage"] });
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    && route.request().method() === "GET" ? route.continue() : route.abort());
  await page.goto(new URL("/demo/red-window", origin).href);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  const date = page.locator('[data-invitation-date][data-calendar-style="CARVED"]');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await date.scrollIntoViewIfNeeded();
    const stamp = await date.getAttribute("data-invitation-date");
    assert.match(stamp, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(await date.locator("[data-selected-day]").getAttribute("data-selected-day"), stamp);
    assert.equal(await date.locator("time").getAttribute("datetime"), stamp);
    assert.equal(await date.locator("[data-folk-calendar-clock]").count(), 0);
    const cover = page.locator('[data-vowly-block="HERO"]');
    assert.equal(await cover.locator('time[datetime="' + stamp + '"]').count(), 1);
    assert.doesNotMatch(await cover.innerText(), /18:00/);
    const programme = page.locator('[data-vowly-block="TIMELINE"]');
    assert.equal(await programme.locator('time[datetime="18:00"]').textContent(), "18:00");
    const geometry = await date.evaluate(async el => {
      await document.fonts.ready;
      const frame = el.querySelector('[data-calendar-art="CARVED"]').getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return {
        centered: Math.abs(bounds.x + bounds.width / 2 - (frame.x + frame.width / 2)) <= 1,
        framed: frame.left >= 0 && frame.right <= innerWidth && frame.height > 100,
        noOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
      };
    });
    for (const [check, ok] of Object.entries(geometry)) assert.ok(ok, width + "px: " + check);
    if (shots) await date.screenshot({ path: join(shots, "red-window-" + width + ".png") });
  }
  await page.goto(new URL("/demo/silver-frost", origin).href);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  assert.equal(await page.locator('[data-invitation-date] time[datetime*=":"], [data-folk-calendar-clock]').count(), 0);
  console.log("Date-only calendars verified at 320, 390, 768 and 1440px; Red Window time remains in the programme");
} finally {
  await browser.close();
}
