// Run with the local dev server: node scripts/countdown-layout-smoke.mjs
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.STUDIO_INTEGRATION_ORIGIN || "http://127.0.0.1:3000";
const demos = {
  firebird: "2027-08-21T16:00",
  "in-frame": "2027-08-14T18:40",
  "minimal-whisper": "2027-09-14T16:30",
  "red-window": "2027-09-04T18:00",
  "villa-toscana": "2027-09-14T16:30",
};

function measure(timer) {
  // Layout offsets ignore the intentional tilt of Villa's two-column card.
  function top(node) {
    return node ? node.offsetTop + top(node.offsetParent) : 0;
  }
  return [...timer.querySelectorAll("[data-countdown-value]")].map(number => {
    const cell = number.closest("[data-countdown-unit]") ?? number.parentElement;
    const label = cell.querySelector("small") ?? number.nextElementSibling;
    const fits = node => {
      const text = document.createRange();
      text.selectNodeContents(node);
      return text.getClientRects().length === 1 && text.getBoundingClientRect().width <= cell.clientWidth + 1;
    };
    return { value: number.textContent, fits: fits(number) && fits(label),
      center: top(number) + number.offsetHeight / 2, label: top(label) };
  });
}

const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    const allowed = url.origin === origin && /^\/(demo|_next|vowly|fonts|invitations)\//.test(url.pathname);
    return allowed && request.method() === "GET" ? route.continue() : route.abort();
  });
  for (const [slug, ceremony] of Object.entries(demos)) {
    if (process.argv[2] && slug !== process.argv[2]) continue;
    for (const days of [99, 100, 365]) {
      // 02:02:02 exercises the longer Russian plurals on the tower clock.
      await page.clock.setFixedTime(new Date(Date.parse(ceremony + ":00+03:00") - (days * 86400 + 7322) * 1000));
      if (days === 99) await page.goto(origin + "/demo/" + slug, { waitUntil: "domcontentloaded" });
      const timer = page.getByRole("timer");
      await timer.locator('[data-countdown-value="days"]').getByText(String(days), { exact: true }).waitFor();
      await timer.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready);
      for (const width of [1440, 390, 260]) {
        await page.setViewportSize({ width: width === 260 ? 1440 : width, height: 900 });
        await page.locator(".public-invitation").evaluate((root, w) => {
          root.style.maxWidth = w === 260 ? "260px" : "";
        }, width);
        const cells = await timer.evaluate(measure);
        const where = slug + " " + days + "d " + width + "px";
        assert.deepEqual(cells.map(cell => cell.value), [String(days), "02", "02", "02"], where);
        assert.ok(cells.every(cell => cell.fits), where + ": wrapped or overflowing text");
        const columns = slug === "villa-toscana" ? 2 : 4;
        cells.forEach((cell, i) => {
          const first = cells[i - i % columns];
          assert.ok(Math.abs(cell.center - first.center) <= 1, where + ": number alignment");
          assert.ok(Math.abs(cell.label - first.label) <= 1, where + ": label alignment");
        });
      }
    }
    console.log(slug + ": 9 layouts OK");
  }
} finally {
  await browser.close();
}
