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
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    await page.goto(origin.href, { waitUntil: "domcontentloaded" });
    const covers = page.locator('article[data-photo-required="true"]');
    assert.equal(await covers.count(), 2);
    const photos = new Map();
    const portraits = new Set();
    for (const cover of await covers.all()) {
      const slug = await cover.getAttribute("data-style");
      await cover.scrollIntoViewIfNeeded();
      const img = cover.locator("picture[data-cover-portrait=true] img");
      const { source, pixels } = await img.evaluate(async (element) => {
        await element.decode();
        assertDimensions(element);
        // Different filenames must not conceal two copies of the same portrait.
        const sample = document.createElement("canvas");
        sample.width = sample.height = 32;
        sample.getContext("2d").drawImage(element, 0, 0, sample.width, sample.height);
        return { source: new URL(element.currentSrc || element.src).pathname, pixels: sample.toDataURL() };
        function assertDimensions(image) {
          if (image.naturalWidth < 400 || image.naturalHeight < 400) throw new Error("Portrait is missing or undersized");
        }
      });
      photos.set(slug, source);
      assert.ok(!portraits.has(pixels), slug + ": couple's picture reused");
      portraits.add(pixels);
    }
    assert.equal(new Set(photos.values()).size, 2);
    const illustrations = page.locator('article[data-photo-required="false"]');
    assert.equal(await illustrations.count(), 0);
    for (const slug of ["garden-plan", "porcelain"]) {
      await page.goto(new URL("/demo/" + slug, origin).href, { waitUntil: "domcontentloaded" });
      await page.locator('[data-invitation-ready="true"]').waitFor();
      const art = page.locator('[data-invitation-cover="' + slug + '"]');
      assert.equal(await art.count(), 1, "an archived illustrated example still renders");
      assert.equal(await art.locator('picture[data-cover-portrait=true]').count(), 0);
    }
    for (const [slug, source] of photos) {
      await page.goto(new URL("/demo/" + slug, origin).href, { waitUntil: "domcontentloaded" });
      await page.locator('[data-invitation-ready="true"]').waitFor();
      const demoSrc = await page.locator('[data-invitation-cover] picture[data-cover-portrait=true] img').evaluate(async (img) => {
        await img.decode();
        return new URL(img.currentSrc || img.src).pathname;
      });
      assert.equal(demoSrc, source, slug + " demo must use the exact same couple");
    }
    // Archive links remain viewable even though their cards are no longer in the gallery.
    const tunedAt = { alpine: 390, "rose-noir": 1440, midnight: 1440, "pearl-vows": 1440 };
    for (const [slug, width] of Object.entries(tunedAt)) {
      if (viewport.width === width) {
        await page.goto(new URL("/demo/" + slug, origin).href, { waitUntil: "domcontentloaded" });
        await page.locator('[data-invitation-ready="true"]').waitFor();
        const [plain, deployed, own] = await page.locator("[data-photo-hero] picture img").evaluate((img) => {
          const caption = img.closest("[data-photo-hero]").querySelector("[data-photo-content]");
          const original = img.getAttribute("src");
          const path = new URL(img.src).pathname;
          function measure(src) {
            img.setAttribute("src", src);
            return [getComputedStyle(img).objectPosition, getComputedStyle(caption).paddingBlock,
              getComputedStyle(caption).getPropertyValue("--photo-title-size")];
          }
          // Use the same filename in another directory to model a couple's own photograph.
          try { return [measure(path), measure(path + "?dpl=dpl_test"), measure(path.replace("/vowly/", "/uploads/"))]; }
          finally { img.setAttribute("src", original); }
        });
        assert.deepEqual(deployed, plain, slug + ": deployment query must not disable the demo crop");
        assert.notDeepEqual(own, plain, slug + ": custom photographs must not get stock-only adjustments");
      }
    }
    await page.close();
    console.log("PASS", viewport.width, "2 unique full-resolution photos, 2 archived illustrated demos, legacy crop behavior");
  }
} finally {
  await browser.close();
}
