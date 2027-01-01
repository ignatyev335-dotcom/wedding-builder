// Local, uncustomised demo DB: node scripts/countdown-layout-smoke.mjs [slug]
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { chromium } from "playwright";

const origin = new URL(process.env.STUDIO_INTEGRATION_ORIGIN || "http://127.0.0.1:3000");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname));
const src = new URL("../src/", import.meta.url);
registerHooks({resolve(specifier, context, next) {
  return specifier.startsWith("@/")
    ? { url: new URL(specifier.slice(2) + ".ts", src).href, shortCircuit: true }
    : next(specifier, context);
}});
const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { makeEditorialDemo } = await import("@/features/onboarding/lib/editorial-demo");
const { toInvitation } = await import("@/invitations/adapt");
const demos = selectableEditorialThemes.filter(t => !process.argv[2] || t.slug === process.argv[2]);
assert.ok(demos.length, "Unknown demo");

function measure(timer) {
  return [...timer.children].map(cell => {
    const number = cell.querySelector("strong");
    const label = cell.querySelector("span");
    const bounds = node => {
      const text = document.createRange();
      text.selectNodeContents(node);
      const rect = text.getBoundingClientRect();
      return { fits: text.getClientRects().length === 1 && rect.width <= cell.getBoundingClientRect().width + 1,
        center: rect.top + rect.height / 2 };
    };
    return { value: number.textContent, number: bounds(number), label: bounds(label) };
  });
}

const browser = await chromium.launch({executablePath: process.env.VOWLY_CHROMIUM_PATH || chromium.executablePath()});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.route("**/*", route => {
    const request = route.request();
    const local = new URL(request.url()).origin === origin.origin;
    return local && request.method() === "GET" ? route.continue() : route.abort();
  });
  const errors = [];
  for (const theme of demos) {
    const { startsAt } = toInvitation(makeEditorialDemo(theme), {}, null, "", false, true);
    for (const days of [99, 365, 1456]) {
      // 02:02:02 exercises long Russian plurals.
      await page.clock.setFixedTime(new Date(startsAt - (days * 86400 + 7322) * 1000));
      if (days === 99) await page.goto(origin.origin + "/demo/" + theme.slug, { waitUntil: "domcontentloaded" });
      const timer = page.locator('[data-vowly-block="COUNTDOWN"] [role="timer"]');
      await timer.getByText(String(days), { exact: true }).waitFor({ timeout: 15000 });
      await timer.scrollIntoViewIfNeeded();
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(async () => { await document.fonts.ready; });
        const cells = await timer.evaluate(measure);
        const where = theme.slug + " " + days + "d " + width + "px";
        assert.deepEqual(cells.map(cell => cell.value), [String(days), "02", "02", "02"], where);
        for (const part of ["number", "label"]) {
          if (cells.some(cell => !cell[part].fits)) errors.push(where + ": wrapped or overflowing " + part);
          const centers = cells.map(cell => cell[part].center);
          if (Math.max(...centers) - Math.min(...centers) > 2) {
            errors.push(where + ": " + part + " centers " + centers.map(Math.round));
          }
        }
      }
    }
    console.log(theme.slug + ": 12 layouts checked");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
