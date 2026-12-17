import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Only run against a disposable local database");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [];

async function builder(width, touch) {
  const page = await browser.newPage({ baseURL: origin.origin, locale: "ru-RU", reducedMotion: "reduce",
    viewport: { width, height: 900 }, hasTouch: touch, isMobile: touch });
  page.setDefaultTimeout(90000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/create?theme=in-frame", {waitUntil: "domcontentloaded", timeout: 120000});
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.getByLabel("Имя жениха", { exact: true }).fill("Михаил");
  await page.getByLabel("Имя невесты", { exact: true }).fill("София");
  await page.locator('[name="weddingDate"]').fill((new Date().getFullYear() + 2) + "-09-19");
  await page.locator('[name="acceptedTerms"]').check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  return page;
}

const frame = page => page.locator("#studio-preview");
const ownerCover = page => frame(page).locator('[data-photo-composer]');

async function photoFixture(page) {
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: 1440, height: 900 });
    const ctx = canvas.getContext("2d");
    const sky = ctx.createLinearGradient(0, 0, 1440, 900);
    sky.addColorStop(0, "#806264"); sky.addColorStop(1, "#25302b");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1440, 900);
    ctx.fillStyle = "#e9c6a9"; ctx.beginPath(); ctx.arc(625, 307, 135, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#755248"; ctx.beginPath(); ctx.arc(902, 360, 123, 0, Math.PI * 2); ctx.fill();
    return canvas.toDataURL("image/png").split(",")[1];
  });
  return { name: "synthetic-cover.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}

try {
  const page = await builder(1440, false);
  await page.locator('[data-studio-tab="design"]').click();
  await page.getByRole("tab", {name: "Обложка", exact: true}).click();
  const formatting = page.locator("[data-composer-caption-style]");
  const gradients = page.locator("button[data-composer-overlay]");
  assert.equal(await formatting.count(), 0, "no obsolete caption controls");
  assert.equal(await gradients.count(), 0, "no photo gradient until there is a photo");
  await page.getByTestId("cover-photo-input").setInputFiles(await photoFixture(page));
  await page.getByText("Обложка сохранена.", {exact: true}).waitFor();

  // Model a modern draft last edited before we removed the paper and glass
  // choice. The archived value may stay in JSON, but both editor views must
  // use the new plain caption without needing an unrelated save.
  const api = "/api/wedding-sites/" + new URL(page.url()).pathname.split("/").at(-1);
  const oldDraft = await page.evaluate(async path => {
    const data = await (await fetch(path, {cache: "no-store"})).json();
    const response = await fetch(path + "/content", { method: "PATCH",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ ...data, designThemeId: null, decorativeAssetId: null,
        photoComposer: { ...data.photoComposer, caption: "PAPER" },
      }) });
    return { status: response.status, text: await response.text() };
  }, api);
  assert.equal(oldDraft.status, 200, oldDraft.text);
  await page.reload();
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  const edit = page.locator("[data-photo-composer-editor]");
  await edit.waitFor();
  assert.equal(await formatting.count(), 0);
  assert.equal(await page.getByText("Подложка надписи", {exact: true}).count(), 0);
  assert.equal(await gradients.count(), 4);
  await gradients.and(page.locator('[data-composer-overlay="NONE"]')).click();
  await ownerCover(page).and(page.locator('[data-composer-shade="NONE"]')).waitFor();
  assert.equal(await ownerCover(page).locator("[data-photo-shade]").count(), 0);
  assert.equal(await edit.locator("[data-photo-shade]").count(), 0);
  assert.equal(await edit.locator('[data-composer-caption="PLAIN"]').count(), 1);
  assert.equal(await ownerCover(page).locator('[data-composer-caption="PLAIN"]').count(), 1);
  await page.locator('[data-save-state="saved"]').waitFor();
  await page.reload();
  await edit.waitFor();
  assert.equal(await ownerCover(page).getAttribute("data-composer-shade"), "NONE");
  await gradients.filter({hasText: "Глубокий"}).click();
  await ownerCover(page).and(page.locator('[data-composer-shade="DEEP"]')).waitFor();
  await page.getByRole("group", {name: "Размер кадра"}).getByRole("button", {name: "Компьютер"}).click();
  await ownerCover(page).and(page.locator('[data-composer-device="desktop"]')).waitFor();
  await page.locator('[data-crop-fit="COVER"]').click();
  await page.locator('[data-crop-zoom-step="1"]').click();
  await page.locator('[data-save-state="saved"]').waitFor();
  const writes = [];
  page.on("request", r => {
    if (r.method() === "PATCH" && /api\/wedding-sites\//.test(r.url())) writes.push(r.url());
  });
  const imagePosition = () => ownerCover(page).locator("picture img").evaluate(img => getComputedStyle(img).objectPosition);
  const cropFrame = page.locator('[data-cover-crop-frame="desktop"]');
  await cropFrame.scrollIntoViewIfNeeded();
  const crop = await cropFrame.boundingBox();
  assert.ok(crop);
  const beforeCrop = await imagePosition();
  await page.mouse.move(crop.x + crop.width * .5, crop.y + crop.height * .5);
  await page.mouse.down();
  await page.mouse.move(crop.x + crop.width * .68, crop.y + crop.height * .5, {steps: 9});
  await page.waitForFunction(old => getComputedStyle(document.querySelector("#studio-preview [data-photo-composer] picture img")).objectPosition !== old, beforeCrop, {timeout: 3000});
  await new Promise(resolve => setTimeout(resolve, 750));
  assert.equal(writes.length, 0, "moving crop must not write");
  const liveCrop = await imagePosition();
  await page.mouse.up();
  assert.equal(await imagePosition(), liveCrop);
  await page.locator('[data-save-state="saved"]').waitFor();
  const count = writes.length;
  const handle = edit.locator("[data-composer-handle]");
  await handle.scrollIntoViewIfNeeded();
  const point = await handle.boundingBox();
  const area = await edit.locator("[data-composer-stage]").boundingBox();
  const start = await ownerCover(page).getAttribute("data-composer-y");
  const readShade = () => ownerCover(page).locator("[data-photo-shade]").evaluate(node => getComputedStyle(node).backgroundImage);
  const startShade = await readShade();
  assert.ok(point && area);
  await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * .26, point.y - 44, {steps: 10});
  await page.waitForFunction(([old, shade]) => {
    const stage = document.querySelector("#studio-preview [data-composer-stage]");
    return stage.getAttribute("data-composer-y") !== old &&
      getComputedStyle(stage.querySelector("[data-photo-shade]")).backgroundImage !== shade;
  }, [start, startShade], {timeout: 3000});
  assert.equal(writes.length, count, "moving caption must not write");
  const liveCaption = await ownerCover(page).getAttribute("data-composer-y");
  const shade = await readShade();
  assert.match(shade, / at [0-9.]+% [0-9.]+%/);
  await page.mouse.up();
  assert.equal(await ownerCover(page).getAttribute("data-composer-y"), liveCaption);
  await page.locator('[data-save-state="saved"]').waitFor();

  const scale = edit.locator("[data-composer-scale]");
  await edit.getByRole("button", {name: "К размеру"}).click();
  assert.equal(await scale.evaluate(input => document.activeElement === input), true);
  await edit.getByRole("button", {name: "Компьютер", exact: true}).focus();
  await scale.scrollIntoViewIfNeeded();
  const names = [edit, ownerCover(page)].map(area => area.locator("[data-photo-names]"));
  const sizes = () => Promise.all(names.map(name => name.evaluate(element => parseFloat(getComputedStyle(element).fontSize))));
  const nextScaleSave = (key) => page.waitForResponse(response => response.url().endsWith(api + "/content") &&
    response.request().method() === "PATCH" && typeof response.request().postDataJSON().photoComposer?.[key] === "number");
  const track = await scale.boundingBox();
  assert.ok(track);
  const x = fraction => track.x + track.width * fraction;
  const y = track.y + track.height / 2;
  const initialScale = await scale.inputValue();
  const initialSizes = await sizes();
  const beforeScale = writes.length;
  await page.mouse.move(x(.9), y);
  await page.mouse.down();
  const clickedScale = await scale.inputValue();
  assert.ok(Number(clickedScale) > Number(initialScale), "clicking the track changes the thumb");
  for (const [i, size] of (await sizes()).entries()) {
    assert.ok(size > initialSizes[i], "clicking track enlarges actual text on both covers before release");
  }
  assert.equal(writes.length, beforeScale, "holding a scale change is preview only");
  const clickSaved = nextScaleSave("scaleDesktop");
  await page.mouse.up();
  assert.equal((await clickSaved).status(), 200);
  await page.locator('[data-save-state="saved"]').waitFor();
  assert.equal(writes.length, beforeScale + 1);
  assert.equal(await scale.inputValue(), clickedScale);

  await page.mouse.move(x(.9), y);
  await page.mouse.down();
  await page.mouse.move(x(.15), y, {steps: 9});
  const draggedScale = await scale.inputValue();
  assert.ok(Number(draggedScale) < Number(initialScale));
  for (const [i, size] of (await sizes()).entries()) {
    assert.ok(size < initialSizes[i], "dragging track reduces actual text on both covers before release");
  }
  assert.equal(writes.length, beforeScale + 1, "dragging must not churn autosave");
  const dragSaved = nextScaleSave("scaleDesktop");
  await page.mouse.up();
  assert.equal((await dragSaved).status(), 200);
  await page.locator('[data-save-state="saved"]').waitFor();
  assert.equal(writes.length, beforeScale + 2);

  const keyboardSaved = nextScaleSave("scaleDesktop");
  await scale.press("ArrowRight");
  const desktopSize = String(Number(draggedScale) + 5);
  assert.equal(await scale.inputValue(), desktopSize);
  assert.equal((await keyboardSaved).status(), 200);
  await page.locator('[data-save-state="saved"]').waitFor();
  assert.equal(writes.length, beforeScale + 3);

  await edit.getByRole("button", {name: "Телефон", exact: true}).click();
  assert.equal(await scale.inputValue(), "100", "desktop scale is isolated from mobile");
  await edit.getByRole("button", {name: "Компьютер", exact: true}).click();
  assert.equal(await scale.inputValue(), desktopSize);
  await page.reload();
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  await page.getByRole("group", {name: "Размер кадра"}).getByRole("button", {name: "Компьютер"}).click();
  assert.equal(await imagePosition(), liveCrop);
  assert.equal(await ownerCover(page).getAttribute("data-composer-y"), liveCaption);
  assert.equal(await ownerCover(page).locator('[data-composer-caption="PLAIN"]').count(), 1);
  assert.equal(await readShade(), shade);
  assert.equal(await scale.inputValue(), desktopSize);
  if (process.env.VOWLY_CHECK_CANCEL === "1") {
    const sliders = ["[data-crop-zoom]", "[data-composer-scale]"];
    for (const selector of sliders) {
      const slider = page.locator(selector);
      await slider.scrollIntoViewIfNeeded();
      const bounds = await slider.boundingBox();
      const old = await slider.inputValue();
      const writesBefore = writes.length;
      await page.mouse.move(bounds.x + bounds.width * .9, bounds.y + bounds.height / 2);
      await page.mouse.down();
      assert.notEqual(await slider.inputValue(), old, "pointer must change the visible slider before cancelling");
      await slider.dispatchEvent("pointercancel", {pointerId: 1, pointerType: "mouse", isPrimary: true});
      await page.mouse.up();
      await page.waitForFunction(([selector, old]) => document.querySelector(selector).value === old, [selector, old]);
      await new Promise(resolve => setTimeout(resolve, 750));
      assert.equal(writes.length, writesBefore, "cancelled slider gesture must not save");
    }
  }
  assert.deepEqual(errors, []);
  console.log("Desktop photo, plain caption and its gradient move before mouseup with no draft writes, then persist.");
} finally {
  await browser.close();
}
