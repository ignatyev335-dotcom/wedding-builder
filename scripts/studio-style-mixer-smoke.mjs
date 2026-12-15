import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const origin = new URL(process.argv[2] || "http://127.0.0.1:3098");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && process.env.VOWLY_DISPOSABLE_DB === "1", "Run against a disposable loopback database");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const year = new Date().getFullYear() + 2;
const out = process.env.VOWLY_SCREEN_DIR;
if (out) await mkdir(out, { recursive: true });

async function save(page, action) {
  const request = page.waitForResponse(r => r.url().endsWith("/content") && r.request().method() === "PATCH");
  await action();
  const response = await request;
  assert.equal(response.status(), 200, await response.text());
  await page.locator('[data-save-state="saved"]').waitFor();
  return JSON.parse(response.request().postData());
}

async function pick(page, group, value, persist = true) {
  const area = group.startsWith("cover") ? "cover" : "date";
  await page.locator('[data-design-tab="' + area + '"]').click();
  const box = page.locator('details[data-mixer="' + group + '"]');
  if (await box.getAttribute("open") === null) await box.locator("summary").click();
  const choice = box.locator('label[data-option="' + value + '"]');
  if (persist) await save(page, () => choice.click());
  assert.equal(await choice.locator("input").isChecked(), true, group);
}

async function style(page, scope) {
  const root = page.locator(scope);
  const title = root.locator("h1").first();
  await title.waitFor();
  const font = await title.evaluate(async e => {
    await document.fonts.ready;
    return { family: getComputedStyle(e).fontFamily, used: [...document.fonts].some(f => f.family.includes("Vowly Mix Marck Script") && f.status === "loaded") };
  });
  assert.match(font.family, /Vowly Mix Marck Script/);
  assert.ok(font.used, "selected Cyrillic font must have loaded");
  assert.equal(await root.locator("[data-invitation-date]").getAttribute("data-calendar-style"), "STRIP");
  assert.equal(await root.locator("[data-countdown-style]").getAttribute("data-countdown-style"), "FLIP");
  assert.equal(await root.locator("[data-week-strip] [data-selected-day]").count(), 1);
}

async function focus(page) {
  const surface = page.getByTestId("cover-focus-surface");
  await surface.scrollIntoViewIfNeeded();
  const rect = await surface.boundingBox();
  assert.ok(rect && rect.width > 100 && rect.height > 100, "focus control too small");
  return save(page, async () => {
    await page.mouse.move(rect.x + rect.width * .20, rect.y + rect.height * .18);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * .80, rect.y + rect.height * .54, { steps: 8 });
    await page.mouse.up();
    await page.getByTestId("cover-focus-rect").waitFor();
  });
}

async function verifyPhoto(root, focus, landscape) {
  const shape = await root.evaluate(async (art, rectangle) => {
    const image = art.querySelector("picture[data-cover-portrait] img");
    const content = art.querySelector("[data-photo-content]");
    await image.decode();
    const mode = art.getAttribute("data-cover-placement");
    const css = getComputedStyle(image);
    const img = image.getBoundingClientRect();
    const text = content.getBoundingClientRect();
    const scale = Math.max(img.width / image.naturalWidth, img.height / image.naturalHeight);
    const [posX, posY] = css.objectPosition.split(" ").map(x => parseFloat(x) / 100);
    const x = img.left + scale * image.naturalWidth * rectangle.x - (scale * image.naturalWidth - img.width) * posX;
    const y = img.top + scale * image.naturalHeight * rectangle.y - (scale * image.naturalHeight - img.height) * posY;
    const right = x + scale * image.naturalWidth * rectangle.width;
    const bottom = y + scale * image.naturalHeight * rectangle.height;
    return {
      mode, fit: css.objectFit, landscape: image.naturalWidth > image.naturalHeight,
      viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth,
      separate: img.bottom <= text.top + 2 || img.right <= text.left + 2 || img.left >= text.right - 2,
      allHeads: x >= img.left - 2 && y >= img.top - 2 && right <= img.right + 2 && bottom <= img.bottom + 2,
      overlap: x < text.right - 2 && right > text.left + 2 && y < text.bottom - 2 && bottom > text.top + 2,
    };
  }, focus);
  assert.equal(shape.landscape, landscape, "mobile/desktop received the wrong photo");
  assert.ok(shape.page <= shape.viewport + 1, "horizontal overflow at " + shape.viewport);
  if (shape.fit === "contain") {
    assert.ok(shape.separate, JSON.stringify(shape));
  } else {
    assert.equal(shape.fit, "cover");
    assert.ok(shape.allHeads && !shape.overlap, JSON.stringify(shape));
  }
}

async function photoFixture(page, width, height) {
  const image = await page.evaluate(({ width, height }) => {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width, height });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#576453";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#dfd3a9";
    for (const x of [.30, .65]) {
      ctx.beginPath();
      ctx.arc(width * x, height * .32, Math.min(width, height) * .095, 0, Math.PI * 2);
      ctx.fill();
    }
    return canvas.toDataURL("image/png").split(",")[1];
  }, { width, height });
  return { name: "test-cover.png", mimeType: "image/png", buffer: Buffer.from(image, "base64") };
}

try {
  const owner = await browser.newContext({ baseURL: origin.origin, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await owner.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  const page = await owner.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("/create?theme=letter");
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.locator('input[name="partnerOneName"]').fill("Екатерина");
  await page.locator('input[name="partnerTwoName"]').fill("Александр");
  await page.locator('input[name="weddingDate"]').fill(year + "-08-16");
  await page.locator('input[name="acceptedTerms"]').check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  const builder = new URL(page.url()).pathname;
  await page.locator('[data-studio-tab="design"]').click();
  await pick(page, "coverFont", "MARCK");
  await pick(page, "coverLayout", "RIGHT");
  await pick(page, "calendarStyle", "STRIP");
  await pick(page, "timerStyle", "FLIP");
  const checkPreview = async () => {
    await page.locator("[data-preview-toggle]").click();
    await style(page, "#studio-preview");
    await page.locator("[data-preview-toggle]").click();
  };
  await checkPreview();
  await page.locator('[data-design-tab="templates"]').click();
  await save(page, () => page.locator('[data-editor-theme="citrus-villa"]').click());
  await checkPreview();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('[data-editor-theme="citrus-villa"][aria-pressed=true]').waitFor();
  for (const [k,v] of [["coverFont","MARCK"], ["coverLayout","RIGHT"], ["calendarStyle","STRIP"], ["timerStyle","FLIP"]]) await pick(page,k,v,false);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  if (out) await page.screenshot({path:out + "/mixer-mobile.png"});

  await pick(page,"coverLayout","AUTO");
  await page.locator('[data-media-scope="cover"]').waitFor();
  const wide = await photoFixture(page, 1600, 900);
  const tall = await photoFixture(page, 800, 1200);
  await save(page, () => page.getByTestId("cover-photo-input").setInputFiles(wide));
  await page.locator("[data-preview-toggle]").click();
  const hero = page.locator("#studio-preview [data-photo-hero]");
  await hero.locator("picture img").evaluate(img => img.decode());
  await hero.locator('picture img').waitFor();
  await verifyPhoto(hero, {x: 0, y: 0, width: 1, height: 1}, true);
  await page.locator("[data-preview-toggle]").click();
  const firstFocus = (await focus(page)).coverFocusDesktop;
  assert.ok(firstFocus?.width > .5 && firstFocus?.height > .3);
  await save(page, () => page.getByTestId("mobile-photo-input").setInputFiles(tall));
  await page.getByTestId("cover-focus-mobile").click();
  const secondFocus = (await focus(page)).coverFocusMobile;
  assert.ok(secondFocus?.width > .5 && secondFocus?.height > .3);
  if (out) await page.screenshot({path:out + "/focus-mobile.png"});
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByTestId("cover-focus-desktop").waitFor();
  await page.getByTestId("cover-focus-rect").waitFor();
  await page.getByTestId("cover-focus-mobile").click();
  await page.getByTestId("cover-focus-rect").waitFor();
  await page.locator('[data-studio-tab="publish"]').click();
  const published = page.waitForResponse(r => r.request().method() === "PATCH" && new URL(r.url()).pathname === "/api/wedding-sites/" + builder.split("/").pop());
  await page.getByRole("button", { name: "Опубликовать приглашение", exact: true }).click();
  const result = await published;
  const data = await result.json();
  assert.equal(result.status(), 200, JSON.stringify(data));
  for (const width of [320, 390, 1440]) {
    const guest = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: "reduce" });
    guest.on("pageerror", e => errors.push(e.message));
    await guest.goto(data.publicUrl);
    await guest.locator('[data-invitation-ready="true"]').waitFor();
    await style(guest, "main.public-invitation");
    await verifyPhoto(guest.locator("[data-photo-hero]"), width >= 768 ? firstFocus : secondFocus, width >= 768);
    if (out) await guest.screenshot({path:out + "/guest-" + width + ".png"});
    await guest.close();
  }
  assert.deepEqual(errors, []);
  console.log("PASS: mix and switch themes, restore on reload, 2 independently marked photos, guest styles and correct sources at 320/390/1440");
  await owner.close();
} finally { await browser.close(); }
