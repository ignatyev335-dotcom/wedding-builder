import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Real touch gestures, synthetic images and invitations on a throwaway database.
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [];

async function mobile(viewport, owner = false, javaScriptEnabled = true) {
  const page = await browser.newPage({ baseURL: origin.origin, viewport, isMobile: true, hasTouch: true,
    deviceScaleFactor: 3, javaScriptEnabled, locale: "ru-RU", reducedMotion: "reduce", serviceWorkers: "block" });
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin.origin) return route.abort();
    if (owner || ["GET", "HEAD"].includes(req.method())) return route.continue();
    throw new Error("Unexpected guest write: " + req.method() + " " + url.pathname);
  });
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  return page;
}

async function makePhoto(page, portrait) {
  const png = await page.evaluate(portrait => {
    const bitmap = document.createElement("canvas");
    Object.assign(bitmap, portrait ? { width: 900, height: 1500 } : { width: 1500, height: 900 });
    const ctx = bitmap.getContext("2d");
    ctx.fillStyle = "#79816f";
    ctx.fillRect(0, 0, bitmap.width, bitmap.height);
    for (const [x, y, color] of [[.28, .36, "#edc299"], [.70, .44, "#533647"], [.55, .81, "#f3ead4"]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x * bitmap.width, y * bitmap.height, 85, 0, 2 * Math.PI);
      ctx.fill();
    }
    return bitmap.toDataURL("image/png").split(",")[1];
  }, portrait);
  return { name: portrait ? "portrait.png" : "landscape.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") };
}

async function frames(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function touchOn(page, locator, move) {
  await locator.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await frames(page);
  const cdp = await page.context().newCDPSession(page);
  const box = await locator.boundingBox();
  assert.ok(box);
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  try {
    const contacts = move(x, y);
    await send("touchStart", contacts[0]);
    for (const points of contacts.slice(1)) await send("touchMove", points);
    await send("touchEnd", []);
  } finally { await cdp.detach(); }
}

async function measure(stage) {
  await stage.waitFor({ state: "visible" });
  return stage.evaluate(async frame => {
    const image = frame.querySelector("img");
    await image.decode();
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const photoCss = getComputedStyle(image);
    const box = frame.getBoundingClientRect();
    if (!box.width || !box.height) throw new Error("Cover is hidden during measurement");
    const fittedBox = image.getBoundingClientRect();
    const crop = photoCss.objectPosition.split(" ").map(p => parseFloat(p) / 100);
    const fit = photoCss.objectFit === "contain" ? Math.min : Math.max;
    const sourceScale = fit(fittedBox.width / image.naturalWidth, fittedBox.height / image.naturalHeight);
    const width = image.naturalWidth * sourceScale;
    const height = image.naturalHeight * sourceScale;
    const caption = frame.querySelector("[data-composer-caption]");
    const names = frame.querySelector("[data-photo-names]");
    const rectangle = element => {
      const r = element.getBoundingClientRect();
      return [(r.left - box.left) / box.width, (r.top - box.top) / box.height, r.width / box.width, r.height / box.height];
    };
    return {
      aspect: box.width / box.height,
      captionAnchorX: caption ? (() => {
        const [left, , width] = rectangle(frame.querySelector("[data-photo-content]"));
        return left / Math.max(1 / box.width, 1 - width);
      })() : undefined,
      image: [(fittedBox.left - box.left + (fittedBox.width - width) * crop[0]) / box.width,
        (fittedBox.top - box.top + (fittedBox.height - height) * crop[1]) / box.height,
        width / box.width, height / box.height],
      fit: photoCss.objectFit,
      position: photoCss.objectPosition,
      caption: caption ? rectangle(caption) : undefined,
      names: names ? rectangle(names) : undefined,
      font: names ? parseFloat(getComputedStyle(names).fontSize) / box.width : undefined,
      ratios: [box.width, box.height],
    };
  });
}

function near(value, expected, tolerance, label) {
  assert.ok(Math.abs(value - expected) < tolerance, label + ": " + value + " != " + expected);
}

function photoParity(first, second, label) {
  near(second.aspect, first.aspect, .002, label + " frame aspect ratio");
  assert.equal(second.fit, first.fit, label + " object-fit");
  assert.equal(second.position, first.position, label + " crop anchor");
  second.image.forEach((value, i) => near(value, first.image[i], .005, label + " image " + i));
}

function captionParity(first, second, label) {
  near(second.captionAnchorX, first.captionAnchorX, .004, label + " horizontal anchor");
  near(second.font, first.font, .0005, label + " proportional font scale");
  // Chrome can hint glyph widths differently at different CSS pixel sizes.
  // Test the actual baseline position/height and check for clipped text, not
  // identical glyph measurements from 250px and 430px-wide renderings.
  for (const key of ["caption", "names"]) {
    near(second[key][1], first[key][1], .007, label + " " + key + " top");
    near(second[key][3], first[key][3], .007, label + " " + key + " height");
    const [left, top, width, height] = second[key];
    assert.ok(left >= -.001 && top >= -.001 && left + width <= 1.001 && top + height <= 1.001,
      label + " clips the " + key);
  }
}

async function exercise(viewport, portrait) {
  const owner = await mobile(viewport, true);
  await owner.goto("/create?theme=in-frame");
  await owner.locator('[data-create-ready="true"]').waitFor();
  await owner.getByLabel("Имя жениха", { exact: true }).fill("Александр");
  await owner.getByLabel("Имя невесты", { exact: true }).fill("Валентина");
  await owner.locator('[name="weddingDate"]').fill((new Date().getFullYear() + 2) + "-07-15");
  await owner.locator('[name="acceptedTerms"]').check();
  await owner.getByTestId("create-invitation").click();
  await owner.waitForURL(/\/builder\//);
  await owner.locator("[data-vowly-studio=ready]").waitFor();
  const api = "/api/wedding-sites/" + new URL(owner.url()).pathname.split("/").at(-1);
  const draft = () => owner.evaluate(async path => {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("Cannot read saved cover: " + response.status);
    return response.json();
  }, api);
  const waitSave = action => {
    const save = owner.waitForResponse(r => r.url().endsWith("/content") && r.request().method() === "PATCH");
    return action().then(() => save).then(response => assert.ok(response.ok()));
  };
  await owner.getByRole("button", { name: "Добавить фото", exact: true }).first().tap();
  await owner.getByTestId("cover-photo-input").setInputFiles(await makePhoto(owner, portrait));
  await owner.getByText("Обложка сохранена.", { exact: true }).waitFor();
  const editor = owner.locator("[data-photo-composer-editor]");

  const crop = owner.locator('[data-cover-crop-frame="mobile"]');
  assert.equal(await owner.locator("[data-crop-fit]").count(), 0);
  assert.ok((await crop.boundingBox()).width >= 240);
  await crop.locator("img").evaluate(img => img.decode());
  const fingers = (x, y, spread) => [{ id: 1, x: x - spread, y }, { id: 2, x: x + spread, y }];
  await waitSave(() => touchOn(owner, crop, (x, y) => [fingers(x, y, 21), fingers(x + 13, y - 22, 32)]));
  const framing = await measure(crop);
  for (const target of ["templates", "decor", "text", "date", "music", "guests"]) {
    const next = owner.locator(`[data-studio-next="${target}"]`);
    await next.waitFor();
    assert.ok(await next.evaluate(button => button.getBoundingClientRect().bottom <= innerHeight));
    await next.tap();
    if (target === "text") await owner.locator('[data-cover-tool="text"][aria-pressed="true"]').waitFor();
    else if (target === "guests") await owner.locator("#guest-add").waitFor();
    else await owner.locator(`[data-design-panel="${target}"]`).waitFor();
  }
  await owner.locator('[data-studio-tab="design"]').tap();
  await owner.locator('[data-design-tab="cover"]').tap();
  assert.equal(await owner.locator('[data-cover-tool="photo"]').getAttribute("aria-pressed"), "true");
  await owner.locator('[data-cover-tool="text"]').tap();
  await editor.locator('[data-lettering-group="Романтика"]').tap();
  await waitSave(() => editor.locator('[data-composer-lettering-choice="VOWS"]').tap());
  await waitSave(() => editor.locator('[data-size-step="1"]').tap());
  assert.equal(await editor.locator("[data-composer-scale]").inputValue(), "105");
  const composition = editor.locator("[data-composer-stage]");
  await waitSave(() => touchOn(owner, composition.locator("[data-composer-handle]"), (x, y) => [
    [{ x, y }], [{ x: x - 20, y: y - 68 }], [{ x: x - 35, y: y - 126 }],
  ]));
  if (portrait) await waitSave(() => editor.locator('[data-composer-overlay="NONE"]').tap());
  const config = await draft();
  if (portrait) assert.equal(config.photoComposer.overlay, "NONE");
  assert.ok(config.photoComposer.cropMobile.zoom > 1, "The touch gesture actually zoomed the photo");
  assert.ok(config.photoComposer.cropMobile.x !== .5 || config.photoComposer.cropMobile.y !== .5, "The touch gesture panned the photo");
  assert.ok(config.photoComposer.mobile.x < .43 && config.photoComposer.mobile.y < .8, "Actual touch moved the text left and up");
  const editing = await measure(composition);
  photoParity(framing, editing, "Crop control and editable composition");

  await owner.locator("[data-preview-toggle]").tap();
  await owner.getByRole("button", { name: "К правкам", exact: true }).waitFor();
  const proof = owner.locator('#studio-preview [data-composer-stage]');
  const preview = await measure(proof);
  photoParity(framing, preview, "Full-viewport editor preview");
  captionParity(editing, preview, "Full-viewport editor preview");
  await owner.setViewportSize({ width: viewport.width, height: viewport.height - 70 });
  const changedChrome = await measure(proof);
  photoParity(preview, changedChrome, "Browser bars change height only");
  captionParity(preview, changedChrome, "Browser bars change height only");
  await owner.setViewportSize(viewport);
  await owner.getByRole("button", { name: "К правкам", exact: true }).tap();
  await editor.waitFor();
  captionParity(editing, await measure(composition), "Returned editor");
  await owner.locator('[data-studio-tab="publish"]').tap();
  await owner.getByTestId("publication-submit").click();
  await owner.locator(".publish-result > a").waitFor();
  const guest = await mobile(viewport);
  await guest.goto("/wedding/" + encodeURIComponent(config.slug));
  const publicCover = guest.locator('[data-invitation-ready="true"] [data-composer-stage]');
  await publicCover.waitFor();
  assert.equal(await publicCover.locator("[data-photo-shade]").count(), portrait ? 0 : 1);
  for (const size of [viewport, { width: 320, height: 610 }, { width: 430, height: 932 }]) {
    await guest.setViewportSize(size);
    const published = await measure(publicCover);
    photoParity(framing, published, "Published " + size.width);
    captionParity(editing, published, "Published " + size.width);
    if (size.width === viewport.width && size.height === viewport.height) {
      // Here the browser rasterizes the same physical sizes. Every relative
      // edge must match, even though the editor chrome is outside the frame.
      for (const key of ["caption", "names"])
        published[key].forEach((value, i) => near(value, preview[key][i], .002, "Guest at the same width " + key + " " + i));
    }
    assert.ok(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(await guest.locator("main [data-vowly-block=RSVP]").count(), 1);
  }
  await guest.close();
  if (portrait) {
    // Hold React hydration off to inspect the first server-painted frame.
    const beforeHydration = await mobile(viewport, false, false);
    await beforeHydration.goto("/wedding/" + encodeURIComponent(config.slug));
    const firstPaint = await beforeHydration.locator('[data-invitation-ready="false"] [data-composer-stage]').boundingBox();
    near(firstPaint.width / firstPaint.height, framing.aspect, .002, "Server-painted frame before hydration");
    await beforeHydration.close();
  }
  await owner.close();
  console.log("PASS", portrait ? "portrait" : "landscape", viewport.width, "physical touch, crop, actual text boxes and scale agree in editor, full preview and public mobile rendering");
}

try {
  await exercise({ width: 390, height: 844 }, false);
  await exercise({ width: 430, height: 850 }, true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
