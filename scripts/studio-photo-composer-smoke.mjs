import assert from "node:assert/strict";
import { createLegacyFixture } from "./studio-legacy-fixture.mjs";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1", "Use a loopback server backed by a disposable database");
const { chromium } = createRequire(import.meta.url)("playwright");
const screenshots = process.env.VOWLY_SCREEN_DIR;
if (screenshots) await mkdir(screenshots, { recursive: true });
const phone = { width: 390, height: 844 };
const desktop = { width: 1440, height: 900 };
const date = new Date().getFullYear() + 2 + "-07-14";
const custom = "Где ты, там и дом";
const errors = [];
const browser = await chromium.launch({
  executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined,
  args: ["--no-sandbox", "--disable-gpu", "--renderer-process-limit=3"],
});

// All sessions are isolated. Only the owner can write the fictional invitation.
async function openPage(owner = false) {
  const page = await browser.newPage({ baseURL: origin.origin, viewport: phone, hasTouch: true,
    locale: "ru-RU", reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(15000);
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin.origin) return route.abort();
    if (["GET", "HEAD"].includes(req.method())) return route.continue();
    if (owner && ((req.method() === "POST" && url.pathname === "/api/wedding-sites") ||
      (req.method() === "PATCH" && /^\/api\/wedding-sites\/[\w-]+(\/content)?$/.test(url.pathname)))) {
      return route.continue();
    }
    errors.push("Unexpected write: " + req.method() + " " + url.pathname);
    return route.abort();
  });
  return page;
}

async function fit(page, label) {
  const width = await page.evaluate(async () => {
    await document.fonts.ready;
    const regions = [document.documentElement, ...document.querySelectorAll(
      '[data-studio-page="design"], [data-photo-composer-editor], main.public-invitation',
    )];
    return Math.max(...regions.map(el => el.scrollWidth - el.clientWidth));
  });
  assert.ok(width <= 1, label + ": horizontal overflow by " + width + "px");
  if (screenshots) await page.screenshot({ path: screenshots + "/" + label + ".png" });
}

async function catalog(page) {
  await page.goto("/");
  const cards = page.locator("#templates article[data-style]");
  const styles = await cards.evaluateAll(nodes => nodes.map(node => node.dataset.style));
  assert.equal(styles.length, 8, "one photo studio, Citrus, four folk and two illustrated designs");
  assert.equal(styles[0], "in-frame");
  assert.deepEqual(styles.slice().sort(), ["citrus-villa", "garden-plan", "in-frame", "lacquer-roses",
    "linen-vow", "porcelain", "red-window", "silver-frost"]);
  assert.match(await cards.first().innerText(), /Фотостудия/);
  assert.equal(await cards.first().locator('a[href="/create?theme=in-frame"]').count(), 1);
  assert.equal(await cards.locator('a[href="/create?theme=white-space"]').count(), 0);
  await page.goto("/demo/white-space");
  await page.locator('[data-invitation-ready="true"]').waitFor();
  assert.ok(await page.locator('[data-invitation-cover="white-space"]').isVisible(), "legacy link still works");
  assert.equal(await page.locator("[data-photo-composer]").count(), 0);
}

async function api(page, path, method = "GET", data) {
  const result = await page.evaluate(async args => {
    const response = await fetch(args.path, {
      method: args.method, redirect: "error", cache: "no-store",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(args.data),
    });
    return { status: response.status, data: await response.json() };
  }, { path, method, data });
  assert.ok(result.status < 300, method + " " + path + ": " + result.status);
  return result.data;
}

async function fixture(page, mobile) {
  return page.evaluate(phone => {
    const image = document.createElement("canvas");
    Object.assign(image, phone ? { width: 800, height: 1200 } : { width: 1600, height: 900 });
    const ctx = image.getContext("2d");
    ctx.fillStyle = phone ? "#614343" : "#334060";
    ctx.fillRect(0, 0, image.width, image.height);
    ctx.fillStyle = "#ffdeb1";
    for (const x of [.33, .64]) {
      ctx.beginPath();
      ctx.arc(x * image.width, .34 * image.height, 72, 0, 2 * Math.PI);
      ctx.fill();
    }
    return image.toDataURL("image/png");
  }, mobile);
}

async function legacy() {
  const page = await openPage(true);
  await page.goto("/create?theme=white-space");
  await page.locator('[data-current-fitting="white-space"]').waitFor();
  // Same enum as the studio, but this request models an old client.
  const draft = await createLegacyFixture(page, () => api(page, "/api/wedding-sites", "POST", {
    theme: "EDITORIAL", templateStyle: "in-frame", partnerOneName: "Лев", partnerTwoName: "Анна",
    weddingDate: date, ceremonyTime: "16:00", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
  }));
  const path = "/api/wedding-sites/" + draft.id;
  const content = await api(page, path);
  assert.equal(content.currentTheme, "EDITORIAL");
  assert.ok(content.photoComposer, "Even a legacy link must create a new Photo Studio draft");
  // Recreate a pre-Photo Studio cover through the historical owner's own save path.
  const { draftVersion } = await api(page, path + "/content", "PATCH", {
    ...content, photoComposer: null, designThemeId: null, decorativeAssetId: null, heroImageDesktop: await fixture(page, false),
  });
  assert.ok(!(await api(page, path)).photoComposer, "old EDITORIAL must not be silently upgraded");
  await api(page, path, "PATCH", { status: "PUBLISHED", draftVersion });
  await page.goto("/builder/" + draft.id + "?tab=design");
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  await page.locator('[data-studio-tab="design"]').click();
  await design(page, "cover");
  await page.locator('#studio-preview [data-invitation-cover="in-frame"][data-photo-variant="EDITORIAL"]').waitFor({ state: "attached" });
  assert.equal(await page.locator("[data-photo-composer-editor]").count(), 0);
  assert.equal(await page.locator("#studio-preview [data-photo-composer]").count(), 0);
  await patch(page, path + "/content", () => page.getByRole("button", { name: "Перейти на Фотостудию" }).click());
  await page.locator("[data-photo-composer-editor]").waitFor();
  await design(page, "templates");
  await patch(page, path + "/content", () => page.getByRole("button", { name: "Вернуть шаблон «В кадре»" }).click());
  assert.ok(!(await api(page, path)).photoComposer, "undo restores the legacy unmarked draft");
  await page.close();

  const guest = await openPage();
  await guest.goto("/wedding/" + draft.slug);
  await guest.locator('[data-invitation-ready="true"]').waitFor();
  assert.ok(await guest.locator('[data-invitation-cover="in-frame"][data-photo-variant="EDITORIAL"]').isVisible());
  assert.equal(await guest.locator("[data-photo-composer]").count(), 0);
  await guest.close();
}

async function create(page) {
  await page.goto("/create?theme=in-frame");
  await page.locator('[data-create-ready="true"]').waitFor();
  assert.equal(await page.locator('input[name="theme"]').count(), 8);
  assert.ok(await page.locator('input[name="theme"][value="in-frame"]').isChecked());
  await page.locator('[name="partnerOneName"]').fill("Илья");
  await page.locator('[name="partnerTwoName"]').fill("Анна");
  await page.locator('[name="weddingDate"]').fill(date);
  await page.locator('[name="acceptedTerms"]').check();
  const response = page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/wedding-sites");
  await createLegacyFixture(page);
  const created = await response;
  assert.equal(created.status(), 201);
  assert.equal(created.request().postDataJSON().templateStyle, "photo-studio");
  const path = "/api/wedding-sites/" + new URL(page.url()).pathname.split("/").pop();
  const draft = await api(page, path);
  assert.equal(draft.currentTheme, "EDITORIAL");
  assert.deepEqual(draft.photoComposer, {
    palette: "IVORY", overlay: "SOFT", caption: "PLAIN", textMode: "DETAILS",
    customText: "", mobile: null, desktop: null,
  });
  return path;
}

async function patch(page, path, action, status = 200) {
  const saved = page.waitForResponse(r => r.request().method() === "PATCH" && new URL(r.url()).pathname === path);
  await action();
  const response = await saved;
  assert.equal(response.status(), status, "PATCH " + path);
  if (path.endsWith("/content")) await page.locator('[data-save-state="saved"]').waitFor({ state: "attached" });
  return response;
}

const tab = (page, name) => page.locator('[data-studio-tab="' + name + '"]').click();
const design = (page, area) => page.locator('[data-design-tab="' + area + '"]').click();
const publish = page => page.getByRole("button", { name: "Опубликовать приглашение", exact: true }).click();

async function upload(page, path, save) {
  await tab(page, "publish");
  const blocked = await patch(page, path, () => publish(page), 422);
  assert.equal((await blocked.json()).code, "PHOTO_REQUIRED");
  await page.getByTestId("publish-add-photo").click();
  assert.equal(await page.getByTestId("cover-photo-preview").count(), 0, "demo images are not uploads");
  for (const key of ["cover", "mobile"]) {
    const png = await fixture(page, key === "mobile");
    await save(() => page.getByTestId(key + "-photo-input").setInputFiles({
      name: key + ".png", mimeType: "image/png", buffer: Buffer.from(png.split(",")[1], "base64"),
    }));
    await page.locator('[data-testid="studio-media"][aria-busy="false"]').waitFor();
    const crop = page.locator("[data-cover-crop-frame]");
    assert.equal(await crop.count(), 1, "fixed first-screen frame appears immediately after upload");
    assert.equal(await crop.getAttribute("data-cover-crop-frame"), "mobile", "phone framing is the default");
    await crop.locator("img").evaluate(img => img.decode());
    const geometry = await crop.evaluate(frame => {
      const area = frame.getBoundingClientRect();
      return { ratio: area.width / area.height, objectFit: getComputedStyle(frame.querySelector("img")).objectFit };
    });
    assert.ok(Math.abs(geometry.ratio - 390 / 844) < .005, "the preview has the first-screen aspect ratio");
    assert.equal(geometry.objectFit, "cover");
    if (key === "cover") {
      const box = await crop.boundingBox();
      await crop.scrollIntoViewIfNeeded();
      const bounds = await crop.boundingBox();
      const cdp = await page.context().newCDPSession(page);
      const x = bounds.x + box.width / 2, y = bounds.y + box.height / 2;
      const moved = await save(async () => {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{x, y}] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{x: x + 70, y}] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      });
      assert.ok(moved.request().postDataJSON().photoComposer.cropMobile.x < .5, "a finger drags the picture within the fixed frame");
      await cdp.detach();
      const saved = await api(page, path);
      assert.equal(saved.photoComposer.cropDesktop.x, .5, "one upload supplies both device frames independently");
      assert.equal(saved.heroImageMobile, null, "an alternate file is optional");
      if (screenshots) await crop.screenshot({path: screenshots + "/phone-crop.png"});
    }
  }
  await page.getByRole("group", { name: "Размер кадра" }).getByRole("button", { name: "Компьютер", exact: true }).click();
  const wide = page.locator('[data-cover-crop-frame="desktop"]');
  await wide.locator("img").evaluate(img => img.decode());
  const landscape = await wide.boundingBox();
  assert.ok(Math.abs(landscape.width / landscape.height - 1.6) < .005);
  await save(() => wide.press("ArrowLeft"));
  await page.locator("[data-photo-composer-editor]").waitFor();
  assert.equal(await page.locator('[data-mixer="coverLayout"]').count(), 0);
  await design(page, "templates");
  assert.equal(await page.locator("[data-editor-theme]").count(), 8);
}

async function customize(page, save) {
  await design(page, "decor");
  const palette = page.locator('button[data-composer-palette="OLIVE"]');
  await save(() => palette.click());
  assert.equal(await palette.getAttribute("aria-pressed"), "true");
  await design(page, "cover");
  const editor = page.locator("[data-photo-composer-editor]");
  for (const [key, value] of [["overlay", "DEEP"], ["caption-style", "GLASS"], ["text", "CUSTOM"]]) {
    const button = editor.locator('button[data-composer-' + key + '="' + value + '"]');
    await save(() => button.click());
    assert.equal(await button.getAttribute("aria-pressed"), "true");
  }
  await save(() => editor.locator("[data-composer-custom]").fill(custom));
  const font = page.locator('details[data-mixer="coverFont"]');
  if (!await font.evaluate(e => e.open)) await font.locator("summary").click();
  await save(() => font.locator('label[data-option="MARCK"]').click());
  assert.ok(await font.locator('input[value="MARCK"]').isChecked());
}

const preview = (page, device) => page.locator('[data-composer-preview="' + device + '"] [data-composer-stage]');

async function chooseDevice(page, device) {
  const button = page.locator('button[data-composer-device="' + device + '"]');
  if (await button.getAttribute("aria-pressed") !== "true") await button.click();
  const stage = preview(page, device);
  await stage.waitFor();
  await stage.locator("picture img").evaluate(img => img.decode());
  await stage.evaluate(async e => {
    await document.fonts.ready;
    e.scrollIntoView({ block: "center", behavior: "instant" });
  });
  return stage;
}

async function drag(page, device, save) {
  const mobile = device === "mobile";
  await page.setViewportSize(mobile ? phone : desktop);
  const stage = await chooseDevice(page, device);
  const handle = stage.locator("[data-composer-handle]");
  await handle.hover({ trial: true });
  const frame = await stage.boundingBox();
  const before = await handle.boundingBox();
  const x = before.x + before.width / 2;
  const y = before.y + before.height / 2;
  const endX = frame.x + frame.width * (mobile ? .31 : .73);
  const endY = frame.y + frame.height * (mobile ? .28 : .60);
  const points = Array.from({ length: 10 }, (_, i) => ({
    x: x + (endX - x) * ((i + 1) / 10), y: y + (endY - y) * ((i + 1) / 10),
  }));
  const saved = await save(async () => {
    if (mobile) {
      // Send real touchscreen input so browser scrolling, pointer capture and
      // pointer cancellation participate in the test, not just JS handlers.
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [{ x, y }]);
      for (const point of points) await touch("touchMove", [point]);
      await touch("touchEnd", []);
      await cdp.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (const point of points) await page.mouse.move(point.x, point.y);
      await page.mouse.up();
    }
  });
  const position = saved.request().postDataJSON().photoComposer[device];
  assert.ok(position && [position.x, position.y].every(n => Number.isFinite(n) && n >= 0 && n <= 1));
  const after = await handle.boundingBox();
  assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 10, device + " drag must move the caption");
  await fit(page, "composer-editor-" + device);
  return position;
}

async function checkStage(stage, device, settings) {
  await stage.waitFor();
  const view = await stage.evaluate(async root => {
    const img = root.querySelector("picture img");
    await img.decode();
    await document.fonts.ready;
    const caption = root.querySelector("[data-composer-caption]");
    const frame = root.getBoundingClientRect();
    const text = caption.getBoundingClientRect();
    const style = getComputedStyle(root);
    const padded = root.querySelector("[data-photo-content]").getBoundingClientRect();
    const inset = parseFloat(style.getPropertyValue("--composer-inset"));
    const left = frame.left + (frame.width - padded.width) * Number(root.dataset.composerX);
    const top = frame.top + inset + (frame.height - padded.height - inset) * Number(root.dataset.composerY);
    return {
      tone: root.dataset.composerTone, shade: root.dataset.composerShade,
      gradient: style.getPropertyValue("--composer-gradient").trim(),
      opacity: Number(getComputedStyle(root.querySelector("[data-photo-shade]")).opacity),
      offset: Math.max(Math.abs(padded.left - left), Math.abs(padded.top - top)),
      objectFit: getComputedStyle(img).objectFit, position: getComputedStyle(img).objectPosition,
      coverSize: Math.abs(img.width - frame.width) <= 1 && Math.abs(img.height - frame.height) <= 1,
      card: caption.dataset.composerCaption, text: caption.textContent.trim(),
      font: getComputedStyle(caption.querySelector("h1, [data-photo-names]") ?? caption).fontFamily,
      x: root.dataset.composerX, y: root.dataset.composerY, portrait: img.naturalHeight > img.naturalWidth,
      inside: text.width > 0 && text.height > 0 && text.left >= frame.left - 1 && text.right <= frame.right + 1
        && text.top >= frame.top - 1 && text.bottom <= frame.bottom + 1,
    };
  });
  const framing = settings[device === "mobile" ? "cropMobile" : "cropDesktop"];
  assert.equal(view.objectFit, "cover");
  assert.ok(view.coverSize, "the image element fills the first screen");
  view.position.split(" ").forEach((value, i) => assert.ok(
    Math.abs(parseFloat(value) / 100 - framing[i ? "y" : "x"]) < .001, "guest and editor use the same crop"));
  assert.equal(view.portrait, device === "mobile", "wrong uploaded photo");
  assert.ok(view.inside, "caption outside photograph");
  assert.equal(view.tone, settings.palette);
  assert.equal(view.shade, settings.overlay);
  assert.equal(view.gradient, "#283524", "olive gradient on the cover");
  assert.ok(view.opacity >= .75, "deep overlay is applied");
  assert.ok(view.offset < 2, device + " actual text position disagrees with saved fractions by " + view.offset + "px");
  assert.equal(view.card, settings.caption);
  assert.equal(view.text, settings.customText);
  assert.match(view.font, /Vowly Mix Marck Script/);
  for (const axis of ["x", "y"]) {
    assert.ok(Math.abs(Number(view[axis]) - settings[device][axis]) < .001,
      device + " " + axis + ": expected " + settings[device][axis] + ", got " + view[axis]);
  }
}

async function editAndPublish(page) {
  const path = await create(page);
  const save = action => patch(page, path + "/content", action);
  await upload(page, path, save);
  await customize(page, save);
  const stage = await chooseDevice(page, "mobile");
  const handle = stage.locator("[data-composer-handle]");
  await save(() => handle.press("Shift+ArrowUp"));
  assert.ok(Number(await stage.getAttribute("data-composer-y")) < 1);
  await save(() => page.locator("[data-composer-reset]").click());
  assert.equal(await stage.getAttribute("data-composer-y"), null, "Auto cancels the manual override");
  const mobile = await drag(page, "mobile", save);
  const wide = await drag(page, "desktop", save);
  assert.notDeepEqual(mobile, wide);
  const { cropMobile, cropDesktop } = (await api(page, path)).photoComposer;
  assert.ok(cropMobile && cropDesktop && cropDesktop.x > .5);
  const settings = { cropMobile, cropDesktop, palette: "OLIVE", caption: "GLASS", overlay: "DEEP", textMode: "CUSTOM", customText: custom,
    mobile, desktop: wide };
  const draft = await api(page, path);
  assert.equal(draft.coverFont, "MARCK");
  assert.deepEqual(draft.photoComposer, settings, "edits reached the stored draft");

  // Switching away must neither restyle the unrelated design nor erase the studio edits.
  await design(page, "templates");
  await save(() => page.locator('[data-editor-theme="citrus-villa"]').click());
  await design(page, "cover");
  await page.locator('#studio-preview [data-invitation-cover="citrus-villa"]').waitFor({ state: "attached" });
  assert.equal(await page.locator("[data-photo-composer-editor]").count(), 0);
  assert.equal(await page.locator("#studio-preview [data-photo-composer]").count(), 0);
  await design(page, "templates");
  await save(() => page.locator('[data-editor-theme="in-frame"]').click());
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  await page.locator('[data-editor-theme="in-frame"][aria-pressed="true"]').waitFor();
  await design(page, "cover");
  for (const device of ["desktop", "mobile"]) {
    await checkStage(await chooseDevice(page, device), device, settings);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await chooseDevice(page, "mobile");
  await fit(page, "composer-editor-320");
  await tab(page, "publish");
  const response = await patch(page, path, () => publish(page));
  assert.equal((await response.json()).status, "PUBLISHED");
  await page.locator(".publish-result > a").waitFor();
  // Save an unpublished edit: old guest link must still show the last publication.
  await tab(page, "design");
  await save(() => page.locator('button[data-composer-text="HIDDEN"]').click());
  assert.equal(await page.locator("[data-composer-preview] [data-composer-caption]").count(), 0);
  assert.equal((await api(page, path)).photoComposer.customText, custom, "hiding keeps the author's caption");
  return { slug: draft.slug, settings, path };
}

async function verifyPublic({ slug, settings }) {
  const page = await openPage();
  await page.goto("/wedding/" + encodeURIComponent(slug));
  const root = page.locator('[data-invitation-ready="true"] [data-invitation-theme="EDITORIAL"]');
  await root.waitFor();
  assert.equal(await root.getAttribute("data-composer-palette"), settings.palette);
  assert.equal(await root.evaluate(e => getComputedStyle(e).getPropertyValue("--theme-accent").trim()), "#526146");
  assert.equal(await root.locator("[data-composer-handle]").count(), 0, "guest view must be read only");
  for (const viewport of [{ width: 320, height: 640 }, phone, desktop]) {
    const device = viewport.width < 768 ? "mobile" : "desktop";
    await page.setViewportSize(viewport);
    const stage = root.locator("[data-photo-composer]");
    await stage.locator("picture img").evaluate(img => img.decode());
    await checkStage(stage, device, settings);
    await fit(page, "composer-guest-" + viewport.width);
  }
  await page.close();
}

try {
  const page = await openPage(true);
  await catalog(page);
  await legacy();
  const invitation = await editAndPublish(page);
  await verifyPublic(invitation);
  await tab(page, "publish");
  await patch(page, invitation.path, () => page.getByRole("button", { name: "Опубликовать изменения", exact: true }).click());
  await page.close();
  const guest = await openPage();
  const response = await guest.goto("/wedding/" + encodeURIComponent(invitation.slug));
  await guest.locator('[data-invitation-ready="true"] [data-photo-composer]').waitFor();
  assert.equal(await guest.locator("[data-composer-caption]").count(), 0);
  assert.ok(!(await response.text()).includes(custom), "hidden private caption leaked in guest HTML");
  await guest.close();
  assert.deepEqual(errors, []);
  console.log("PASS photo studio: 8 choices, archive, old EDITORIAL, uploads, palette, tint, caption, font, touch + mouse, reload, guest at 320/390/1440");
} finally {
  await browser.close();
}
