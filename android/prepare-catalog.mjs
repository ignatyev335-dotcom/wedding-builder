import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import sharp from "sharp";

// Use the same public CollectionCard prints as the site's gallery. No accounts,
// personalized projects, guest photos, or audio are used in the Android assets.
const origin = process.argv[2] ?? "https://parazovet.ru";
assert.ok(origin === "https://parazovet.ru" || /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(origin));
const dir = new URL("./.catalog/", import.meta.url);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1480, height: 1100 }, deviceScaleFactor: 2,
    locale: "ru-RU", reducedMotion: "reduce", serviceWorkers: "block",
  });
  const errors = [];
  await page.route("**/*", route => {
    const req = route.request();
    const local = new URL(req.url()).origin === origin;
    if (!local || req.method() !== "GET" || req.resourceType() === "media") return route.abort();
    return route.continue();
  });
  page.on("response", res => {
    if (res.status() >= 400 && ["image", "font"].includes(res.request().resourceType())) errors.push(res.url());
  });
  const response = await page.goto(origin + "/", { waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200);
  const gallery = page.locator("#templates .posters");
  await gallery.waitFor();
  // Expand the same gallery as the "Вся коллекция" control, even without hydration.
  await gallery.evaluate(node => node.classList.add("all"));
  const cards = gallery.locator("a[href^='/demo/']");
  const count = await cards.count();
  const catalog = [];
  const files = new Map();
  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const cover = card.locator(".poster-cover");
    const slug = await cover.locator("[data-print]").getAttribute("data-print");
    assert.match(slug, /^[a-z0-9-]{1,96}$/);
    assert.equal(await card.getAttribute("href"), "/demo/" + slug);
    const name = (await card.locator(":scope > span").innerText()).trim();
    assert.ok(name.length > 0 && name.length < 100 && !files.has(slug));
    await cover.scrollIntoViewIfNeeded();
    await cover.evaluate(async node => {
      await document.fonts.ready;
      await Promise.all([...node.querySelectorAll("img")].map(image => image.decode()));
    });
    const pixels = await cover.screenshot({
      animations: "disabled", style: ".cookie-banner,nextjs-portal{visibility:hidden!important}",
    });
    const { width, height } = await sharp(pixels).metadata();
    assert.ok(width >= 480 && Math.abs(width / height - 0.75) < 0.01);
    const result = await sharp(pixels).resize(480, 640).webp({ quality: 90 }).toBuffer();
    assert.ok(result.length > 2200, slug + " cover looks empty");
    catalog.push({ slug, name });
    files.set(slug, result);
  }
  assert.ok(files.has("in-frame") && files.has("do-luny-i-obratno"));
  assert.deepEqual(errors, []);
  await mkdir(dir, { recursive: true });
  for (const [slug, data] of files) await writeFile(new URL(slug + ".webp", dir), data);
  await writeFile(new URL("catalog.json", dir), JSON.stringify(catalog, null, 2) + "\n");
  console.log("Prepared", count, "wedding designs");
} finally {
  await browser.close();
}
