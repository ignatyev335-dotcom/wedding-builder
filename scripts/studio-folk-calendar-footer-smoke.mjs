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
  const clock = date.locator("[data-folk-calendar-clock]");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await date.scrollIntoViewIfNeeded();
    assert.equal(await clock.count(), 1, "The carved calendar should own a themed clock footer");
    assert.equal(await clock.innerText(), "НАЧАЛО\n18:00");
    assert.equal(await clock.locator("time").getAttribute("datetime"), "18:00");
    const geometry = await date.evaluate(async el => {
      await document.fonts.ready;
      const frame = el.querySelector('[data-calendar-art="CARVED"]').getBoundingClientRect();
      const clock = el.querySelector("[data-folk-calendar-clock]");
      const footer = clock.getBoundingClientRect();
      const time = clock.querySelector("time").getBoundingClientRect();
      const styles = getComputedStyle(clock);
      return {
        centered: Math.abs(footer.x + footer.width / 2 - (frame.x + frame.width / 2)) <= 1,
        attached: footer.top <= frame.bottom + 5 && footer.top >= frame.bottom - 16,
        narrow: footer.width < frame.width * 0.8 && footer.width > 84,
        legible: time.height >= 23 && time.left > footer.left && time.right < footer.right,
        lettered: getComputedStyle(clock.querySelector("time")).fontFamily.includes("Triodion"),
        framed: styles.backgroundColor !== "rgba(0, 0, 0, 0)" && parseFloat(styles.borderTopWidth) > 0,
        noOverflow: document.documentElement.scrollWidth <= innerWidth,
      };
    });
    for (const [check, ok] of Object.entries(geometry)) assert.ok(ok, width + "px: " + check);
    if (shots) await date.screenshot({ path: join(shots, "red-window-" + width + ".png") });
  }
  await page.goto(new URL("/demo/silver-frost", origin).href);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  assert.equal(await page.locator("[data-folk-calendar-clock]").count(), 0, "Other designs keep their original clock");
  console.log("Carved clock verified at 320, 390, 768 and 1440px; Frost is unchanged");
} finally {
  await browser.close();
}
