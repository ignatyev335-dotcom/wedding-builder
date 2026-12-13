import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3109");
if (origin.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(origin.hostname)) {
  throw new Error("Run this smoke test against an isolated loopback server.");
}

const browser = await chromium.launch({
  executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined,
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({ viewport, reducedMotion });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(origin.href, { waitUntil: "domcontentloaded" });
      const landing = page.locator("[data-motion-landing]");
      await landing.waitFor();
      const names = await landing.evaluate((el) => [
        ...el.querySelectorAll("[data-motion-headline],[data-motion-light],[data-motion-ink]"),
      ].map((item) => getComputedStyle(item).animationName));
      assert.equal(names.length, 3);
      assert.equal(names.some((s) => s !== "none"), reducedMotion === "no-preference");
      const action = page.getByRole("link", { name: "Создать приглашение", exact: true }).first();
      await action.click({ timeout: 5000 });
      await page.waitForURL(/\/create(?:\?|$)/);
      for (const slug of ["letter", "midnight"]) {
        await page.goto(new URL("/demo/" + slug, origin).href, { waitUntil: "domcontentloaded" });
        await page.locator('[data-invitation-ready="true"]').waitFor();
        const hero = page.locator('[data-photo-motion="true"]');
        await hero.waitFor();
        const measurement = await hero.evaluate((element) => {
          const image = element.querySelector("picture img");
          const a = element.getBoundingClientRect();
          const b = image.getBoundingClientRect();
          return {
            names: getComputedStyle(element.querySelector("[data-photo-names]")).animationName,
            trace: getComputedStyle(element.querySelector("[data-photo-glint]")).animationName,
            width: a.width, height: a.height, drift: Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y),Math.abs(a.width-b.width),Math.abs(a.height-b.height)),
            audio: Array.from(document.querySelectorAll("audio")).some((track) => !track.paused),
          };
        });
        assert.ok(measurement.drift <= 1, JSON.stringify(measurement));
        assert.ok(measurement.width >= viewport.width-1 && measurement.height >= viewport.height-1);
        assert.equal(measurement.audio, false);
        assert.equal(measurement.names !== "none", reducedMotion === "no-preference");
        assert.equal(measurement.trace !== "none", reducedMotion === "no-preference");
        await page.getByRole("link", { name: "Выбрать стиль" }).click({ timeout: 5000 });
        await page.waitForURL(/\/create\?theme=/);
      }
      assert.equal(errors.length, 0, errors.join("\n"));
      await page.close();
      console.log("PASS", viewport.width, reducedMotion, "landing, opening sequence, real CTA, photo coverage, and audio off");
    }
  }
} finally {
  await browser.close();
}
