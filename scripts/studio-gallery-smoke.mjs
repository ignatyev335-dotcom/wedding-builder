// Run against an isolated, local Vowly server. No database or form writes.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3109");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname));
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({
  executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined,
  args: process.env.VOWLY_LIGHT_CHROMIUM === "1" ?
    ["--disable-gpu", "--disable-accelerated-2d-canvas", "--renderer-process-limit=3", "--num-raster-threads=1"] : [],
});

try {
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      javaScriptEnabled: width !== 320,
      hasTouch: width < 768,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(7500);
    await page.goto(new URL("/#templates", origin).href);
    const notice = page.locator(".cookie-banner button");
    if (await notice.isVisible()) await notice.click();
    const gallery = page.locator('#templates[data-product-section="designs"]');
    const cards = gallery.locator("article:visible");
    const large = gallery.getByRole("checkbox", { name: "Крупные обложки" });
    assert.equal(await cards.count(), 8);
    assert.equal(await cards.first().getAttribute("data-style"), "in-frame");
    assert.equal(await cards.first().locator("h4").textContent(), "Фотостудия");
    assert.equal(await cards.first().locator("[data-photo-composer]").count(), 1);
    assert.deepEqual(await gallery.locator("#folk-collection article").evaluateAll(items =>
      items.map(item => item.dataset.style)), ["red-window", "lacquer-roses", "silver-frost", "linen-vow"]);
    assert.equal(await large.count(), 1, "readable size toggle must be available before hydration");

    const labels = await cards.evaluateAll((items) => items.map((card) =>
      card.querySelector("p")?.textContent?.trim()));
    assert.ok(labels.every((cue) => cue && cue.length <= 25), "short cover descriptions");
    assert.equal(new Set(labels).size, 8, "each cover has its own style cue");

    async function checkLayout() {
      const bad = await cards.evaluateAll((items) => items.filter((card) => {
        const rect = card.getBoundingClientRect();
        const actions = [...card.querySelectorAll("a")];
        const title = card.querySelector("h4, h5");
        return rect.left < -1 || rect.right > document.documentElement.clientWidth + 1 ||
          !title?.textContent.trim() || title.id !== card.getAttribute("aria-labelledby") ||
          actions.length !== 2 || actions.some((a) => a.getBoundingClientRect().height < 44 ||
            !a.getAttribute("aria-label")?.includes(title.textContent));
      }).map((card) => card.dataset.style));
      assert.deepEqual(bad, [], "two named, tappable actions per design, no clipping");
    }

    await checkLayout();
    const cover = gallery.locator("[data-invitation-cover]").first();
    const normalWidth = (await cover.boundingBox()).width;
    const coverLink = await cover.evaluate((art) => {
      art.scrollIntoView({ block: "center" });
      const { x, y, width, height } = art.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2)?.closest("a")?.getAttribute("href");
    });
    assert.equal(coverLink, "/demo/" + await cover.getAttribute("data-invitation-cover"), "the artwork itself opens the example");
    await large.check();
    assert.ok((await cover.boundingBox()).width > normalWidth * 1.25, "larger view enlarges the actual previews");
    await checkLayout();
    for (const [anchor, count] of [["without-photo", 2], ["with-photo", 6], ["templates", 8]]) {
      await gallery.locator('a[href="#' + anchor + '"]').click();
      await page.waitForURL((url) => url.hash === "#" + anchor);
      assert.equal(await cards.count(), count);
      assert.equal(await gallery.locator("article:visible picture").count(), count === 2 ? 0 : 6);
      assert.equal(await large.isChecked(), true, "preserve scale across filters");
      await checkLayout();
    }
    await large.uncheck();
    assert.equal((await cover.boundingBox()).width, normalWidth);
    await page.goBack();
    assert.equal(await cards.count(), 6, "Back restores the selected collection");
    await page.close();
    console.log("PASS gallery", width, "size, 8/6/2 filters, Back, cover links, named targets, mobile fit");
  }
} finally {
  await browser.close();
}
