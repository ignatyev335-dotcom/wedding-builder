import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname));
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH });

async function firstPaint(slug, width, scripts, scroll = true) {
  const page = await browser.newPage({
    baseURL: origin.href, viewport: { width, height: 844 }, javaScriptEnabled: scripts, reducedMotion: "no-preference",
  });
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    page.setDefaultTimeout(9500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.name));
    if (scripts) {
      await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2", "no"));
      await page.route("**/*", async r => {
        if (r.request().resourceType() === "script") await gate;
        return r.continue();
      });
    }
    await page.goto("/demo/" + slug, { waitUntil: "commit", timeout: 60000 });
    const hero = page.locator('[data-invitation-ready=false] [data-vowly-block=HERO]');
    await hero.waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok((await hero.boundingBox()).height > 180, slug + ": blank first paint");
    assert.equal(await hero.locator("h1").evaluate(h => h.scrollWidth <= h.clientWidth + 2), true, slug);
    const welcome = page.locator("[data-vowly-block=WELCOME]");
    const opacity = () => welcome.evaluate(el => getComputedStyle(el).opacity);
    if (!scripts) {
      assert.equal(await opacity(), "1");
      assert.ok(await page.locator("[data-vowly-block=MAP] a").count());
      assert.ok(await page.locator("[data-vowly-block=COORDINATOR]").isVisible());
      return;
    }
    const original = await hero.elementHandle();
    assert.equal(await opacity(), "0", "the next chapter flashed before hydration");
    // A stalled script must not strand the reader or hide a chapter they reached.
    if (scroll) await welcome.scrollIntoViewIfNeeded();
    else assert.ok((await welcome.boundingBox()).y < 844, "expected a short cover");
    await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-vowly-block=WELCOME]")).opacity === "1");
    release();
    await page.locator("[data-invitation-ready=true]").waitFor();
    assert.ok(await original.evaluate(el => el.isConnected), "cover was replaced during hydration");
    assert.equal(await opacity(), "1", "visible chapter disappeared on hydration");
    assert.deepEqual(errors, []);
  } finally { release(); await page.close(); }
}

try {
  await firstPaint("more-na-dvoih", 390, false);
  await firstPaint("svadebnaya-vecherinka", 390, true, false);
  await firstPaint("svadebnaya-vecherinka", 320, true);
  await firstPaint("oranzhereya", 1440, true);
  for (const [width, height, slug, action] of [
    [390, 844, "gorko", "Горько!"],
    [320, 568, "do-luny-i-obratno", "Открыть приглашение"],
    [568, 320, "v-tsvetu"],
    [1440, 900, "mayskaya-siren"],
  ]) {
    const page = await browser.newPage({ baseURL: origin.href, viewport: { width, height }, reducedMotion: "reduce" });
    try {
      page.setDefaultTimeout(7500);
      await page.goto("/demo/" + slug, { waitUntil: "domcontentloaded", timeout: 60000 });
      const notice = page.getByRole("complementary", { name: "Настройки cookie" });
      await notice.waitFor();
      await page.locator("[data-invitation-ready=true]").waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await notice.count(), 1);
      const hero = page.locator('[data-vowly-block="HERO"]');
      const box = await notice.boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= (await hero.boundingBox()).y + 1,
        slug + ": first-visit choices should not cover the illustration");
      assert.ok(box.y + box.height <= height, slug + ": both choices should fit");
      if (action) {
        const button = hero.getByText(action, { exact: true });
        await button.scrollIntoViewIfNeeded();
        await button.click();
        if (slug === "gorko") await page.locator('[data-pose="kiss"]').waitFor({ state: "attached" });
      }
      const signature = page.locator('article[data-edition] a[href="/"]').last();
      await signature.scrollIntoViewIfNeeded();
      await signature.click({ trial: true, timeout: 2500 });
      assert.equal(await notice.evaluate(el => el.getBoundingClientRect().bottom <= 0), true);
      assert.equal(await page.evaluate(() => localStorage.getItem("parazovet-analytics-v2")), null);
      if (slug === "v-tsvetu") {
        await page.getByRole("button", { name: "Посмотреть открытку" }).click();
        const popup = page.getByRole("dialog", { name: "Открытка с букетом" });
        await popup.locator("img").evaluate(img => img.decode());
        assert.ok(await popup.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
          "the postcard and its controls must be visible together");
        await popup.getByRole("link", { name: "Сохранить PNG" }).click({ trial: true });
        await popup.getByRole("button", { name: "Закрыть открытку" }).click();
      }
      await notice.getByRole("button", { name: "Только нужные" }).click();
      await notice.waitFor({ state: "hidden" });
      await page.reload();
      await page.locator("[data-invitation-ready=true]").waitFor();
      assert.equal(await notice.count(), 0);
      if (slug === "v-tsvetu") {
        await page.route("**/bloom/bow.webp", route => route.abort(), { times: 1 });
        await page.reload();
        const pick = page.locator('[data-pick="0"] [data-flower="daisy"]');
        await pick.click();
        await page.locator('article[data-edition] a[href="/"]').last().scrollIntoViewIfNeeded();
        await page.getByRole("button", { name: "Загрузить снова" }).click();
        await page.getByRole("button", { name: "Посмотреть открытку" }).click();
        const postcard = page.getByRole("dialog", { name: "Открытка с букетом" });
        await postcard.locator("img").evaluate(img => img.decode());
        assert.deepEqual(await postcard.locator("img").evaluate(img => [img.naturalWidth, img.naturalHeight]), [1200, 1600]);
        await page.keyboard.press("Escape");
        assert.equal(await pick.getAttribute("aria-pressed"), "true");
        assert.match(await page.locator('canvas[aria-label^="Букет"]').getAttribute("aria-label"), /^Букет . Ромашка,/);
      }
      console.log("OK", slug, width, height);
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
