#!/usr/bin/env node
// Run with Node 20+ and Playwright installed in the project or on NODE_PATH.
// Public targets: anonymous GETs only; no real form submission or publication.
// Optional write check is confined to a disposable database on loopback.
import assert from "node:assert/strict";
import { createLegacyFixture } from "./studio-legacy-fixture.mjs";
import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const env = process.env;
const target = new URL(process.argv[2] || env.VOWLY_SMOKE_ORIGIN || "http://localhost:3063");
const { origin } = target;
const local = ["127.0.0.1", "localhost", "[::1]"].includes(target.hostname);
const disposable = env.VOWLY_DISPOSABLE_DB === "1";
const checkAudio = env.VOWLY_CHECK_AUDIO === "1";
const output = env.VOWLY_SCREEN_DIR;
assert.ok(target.protocol === "https:" || (local && target.protocol === "http:"),
  "Supply an HTTPS release origin or an HTTP loopback origin");
assert.ok(!target.username && !target.password && target.pathname === "/" && !target.search && !target.hash,
  "Supply an origin only, without credentials or paths");
assert.ok(!disposable || local, "VOWLY_DISPOSABLE_DB is restricted to loopback; unset it to test a release");
if (output) await mkdir(output, { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
// Deliberately independent of the app registry: missing styles must fail the smoke.
const pairedFolk = ["lacquer-roses", "silver-frost", "linen-vow"];
const themes = ["in-frame", "citrus-villa", "red-window", ...pairedFolk, "garden-plan", "porcelain"];
const legacyThemes = [
  "letter", "white-space", "sunwoven", "afterform", "rose-noir", "midnight",
  "alpine", "silk-ribbon", "pearl-vows", "velvet-evening", "blossom-letter",
];
const needsPhoto = (slug) => !["garden-plan", "porcelain"].includes(slug);
const screens = [
  { label: "mobile", width: 390, height: 844, mobile: true },
  { label: "desktop", width: 1440, height: 900, mobile: false },
];
const originOf = (page) => new URL(page.url());
const visible = (page, selector) => page.locator(selector).filter({ visible: true }).first();
const field = (page, name) => page.locator('input[name="' + name + '"]');
const cover = (page, slug) => page.locator('[data-invitation-cover="' + slug + '"]').first();
const ready = (page) => page.locator('[data-vowly-studio="ready"]').waitFor({ timeout: 45000 });
const weddingDate = (new Date().getFullYear() + 2) + "-07-14";
const initialNames = { partnerOneName: "Екатерина", partnerTwoName: "Александр", weddingDate };
const changedName = "Алёна";
const changedVenue = "Усадьба у реки";

function checkThemes(actual, label) {
  assert.deepEqual([...actual].sort(), [...themes].sort(), label + ": every theme exactly once");
}

async function thumbnails(items, label) {
  const values = await items.evaluateAll((elements) => elements.map((item) => {
    const cover = item.querySelector("[data-invitation-cover]");
    const art = cover?.getBoundingClientRect();
    const photo = cover?.querySelector("picture[data-cover-portrait] img")?.getBoundingClientRect();
    return {
      slug: item.dataset.style ?? item.querySelector("input[name=theme]")?.value ?? item.dataset.editorTheme,
      required: item.dataset.photoRequired ?? item.dataset.withPhoto,
      artwork: cover?.dataset.invitationCover,
      full: photo && art.width > 0 && art.height > 0 &&
        ["top", "right", "bottom", "left"].every((edge) => Math.abs(photo[edge] - art[edge]) <= 1),
      paired: photo && art.width > 0 && art.height > 0 &&
        Math.abs(photo.width - art.width) <= 1 && photo.height >= art.height * .35,
      portraits: cover?.querySelectorAll('picture[data-cover-portrait="true"] img[src]').length,
      pictures: cover?.querySelectorAll("picture").length,
    };
  }));
  checkThemes(values.map((item) => item.slug), label);
  for (const { slug, required, artwork, portraits, pictures, full, paired } of values) {
    assert.equal(artwork, slug, label + ": wrong artwork " + slug);
    assert.equal(required, String(needsPhoto(slug)), label + ": wrong photo label " + slug);
    assert.equal(portraits, Number(needsPhoto(slug)), label + ": wrong portrait count " + slug);
    if (pairedFolk.includes(slug) || slug === "in-frame") assert.ok(paired, label + ": inset or tiny folk portrait " + slug);
    else if (needsPhoto(slug) && slug !== "red-window") assert.ok(full, label + ": inset photo " + slug);
    else if (!needsPhoto(slug)) assert.equal(pictures, 0, label + ": illustration has a photograph " + slug);
  }
}

async function photoMetrics(hero) {
  return hero.evaluate(async (art) => {
    await document.fonts.ready;
    const image = art.querySelector('picture[data-cover-portrait="true"] img');
    if (!image) return null;
    await image.decode();
    const rect = art.getBoundingClientRect();
    const photo = image.getBoundingClientRect();
    const text = art.querySelector("[data-photo-content]")?.getBoundingClientRect();
    const placement = art.dataset.coverPlacement;
    const separated = text && (placement === "BELOW"
      ? photo.bottom <= text.top + 1 && Math.abs(photo.width - rect.width) <= 1
      : placement === "BESIDE" && photo.right <= text.left + 1 && Math.abs(photo.height - rect.height) <= 1);
    const edges = ["top", "left", "bottom", "right"];
    const drift = Math.max(...edges.map((side) => Math.abs(rect[side] - photo[side])));
    const outside = [];
    const walker = document.createTreeWalker(art, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim() || node.parentElement.closest('svg,[aria-hidden="true"]')) continue;
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) {
        if (box.width > 0 && (box.left < rect.left - 2 || box.right > rect.right + 2 ||
          box.top < rect.top - 2 || box.bottom > rect.bottom + 2)) outside.push(node.parentElement.tagName);
      }
    }
    const venue = art.querySelector("[data-photo-venue], [data-cover-venue]");
    return {
      drift, x: rect.x, y: rect.y, width: rect.width, height: rect.height,
      split: text && (photo.bottom <= text.top + 1 || photo.top >= text.bottom - 1 ||
        photo.right <= text.left + 1 || photo.left >= text.right - 1),
      photoWidth: photo.width, photoHeight: photo.height,
      requested: art.dataset.coverLayout, placement, separated, fit: getComputedStyle(image).objectFit,
      vw: document.documentElement.clientWidth, vh: window.innerHeight,
      demoBar: document.querySelector("header:has(a[href='/#templates'])")?.getBoundingClientRect().bottom ?? 0,
      visible: image.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      venue: venue?.textContent?.trim(), venueVisible: Boolean(venue?.getClientRects().length),
      names: Boolean(art.querySelector("h1")?.textContent.trim()), outside,
    };
  });
}

async function assertPhotoLayout(hero, slug, { inEditor = false, venue, safeUpload = false } = {}) {
  const fixedCitrus = safeUpload && slug === "citrus-villa";
  if (safeUpload && !fixedCitrus && !pairedFolk.includes(slug)) {
    // The safe fallback already contains the photo. The measured position is
    // populated after the newly opened preview has a width and a decoded image.
    await hero.and(hero.page().locator('[data-cover-placement]')).waitFor();
  }
  const shape = await photoMetrics(hero);
  assert.ok(shape?.visible, slug + ": invisible photograph");
  if (pairedFolk.includes(slug)) {
    // The full-width portrait and the title occupy separate panes, not a text overlay.
    assert.ok(shape.split, slug + ": title covers the portrait");
    assert.ok(shape.photoWidth * shape.photoHeight >= .35 * shape.width * shape.height,
      slug + ": tiny portrait");
    if (shape.width < 600) assert.ok(Math.abs(shape.photoWidth - shape.width) <= 1,
      slug + ": mobile portrait is not edge-to-edge");
    assert.equal(shape.fit, safeUpload ? "contain" : "cover", slug + ": stretched or cropped portrait");
  } else if (fixedCitrus) {
    assert.equal(shape.requested, undefined, "Unmarked Citrus should retain its authored layout");
    assert.equal(shape.fit, "cover", "Citrus must fill the cover without stretching the image");
    assert.ok(shape.drift <= 1, "Citrus portrait must be edge-to-edge");
  } else if (safeUpload) {
    assert.equal(shape.requested, "AUTO", slug + ": new upload lacks automatic composition");
    assert.equal(shape.fit, "contain", slug + ": unmarked photo must not be cropped");
    assert.ok(shape.separated, slug + ": caption intersects photo or photo is inset (" + shape.placement + ")");
  } else {
    assert.equal(shape.fit, "cover", slug + ": demo photo may be stretched");
    assert.ok(shape.drift <= 1, slug + ": inset demo photo by " + shape.drift + "px");
  }
  assert.ok(shape.names && shape.venueVisible && shape.venue, slug + ": missing names or venue");
  if (venue) assert.ok(shape.venue.includes(venue), slug + ": stale venue");
  assert.deepEqual(shape.outside, [], slug + ": text extends past the cover");
  if (!inEditor) {
    // The folk showcase keeps a separate, non-overlaid toolbar. Count it
    // towards the first screen so the frost action can stay above the fold.
    const top = pairedFolk.includes(slug) ? shape.demoBar : 0;
    assert.ok(Math.abs(shape.x) <= 1 && Math.abs(shape.y - top) <= 1 && Math.abs(shape.vw - shape.width) <= 1 &&
      shape.height + top >= shape.vh - 1 && shape.height <= shape.vh + 1, slug + ": cover must fill the entire first viewport " +
      [shape.x, shape.y, shape.width, shape.height, shape.vw, shape.vh].join(", "));
  }
}

// Only count the cover. Illustrations may still have separate gallery images in the body.
async function checkPortrait(hero, slug, expectedImage, interactive = true) {
  if (!needsPhoto(slug)) {
    assert.equal(await hero.locator("picture").count(), 0, slug + ": unexpected portrait");
    return;
  }
  const image = hero.locator('picture[data-cover-portrait="true"] img');
  assert.equal(await image.count(), 1, slug + ": missing or duplicated portrait");
  const frame = await image.evaluate(async (img) => {
    await img.decode();
    const box = img.getBoundingClientRect();
    return {
      src: img.currentSrc, width: box.width, height: box.height,
      loaded: img.naturalWidth > 0 && img.naturalHeight > 0,
    };
  });
  assert.ok(frame.loaded && frame.width > 40 && frame.height > 40, slug + ": portrait failed to render");
  if (slug === "silver-frost" && !interactive) {
    assert.equal(await hero.locator("[data-frost-toggle]").isVisible(), false, "frost control needs JavaScript");
    assert.equal(await hero.locator("[data-frost-mist]").isVisible(), false, "SSR must not conceal the portrait");
  }
  if (slug === "red-window") {
    assert.equal(await hero.getAttribute("data-folk-shutters"), "closed");
    if (interactive) {
      await hero.getByRole("button", { name: "Открыть ставни" }).click();
      assert.equal(await hero.getAttribute("data-folk-shutters"), "open");
    } else {
      assert.equal(await hero.locator("[data-folk-toggle]").isVisible(), false, "show the photo directly without JavaScript");
    }
    assert.ok(await hero.getByRole("heading", { name: /Варвара.*Степан/ }).isVisible());
  } else if (slug === "in-frame") {
    const art = await hero.boundingBox();
    assert.notEqual(await hero.getAttribute("data-composer-stage"), null);
    assert.ok(art && Math.abs(art.width - frame.width) <= 1, "composer portrait is inset");
  } else await assertPhotoLayout(hero, slug, { venue: expectedImage ? changedVenue : undefined, safeUpload: Boolean(expectedImage) });
  if (expectedImage) {
    // Comparing booleans avoids dumping a base64-encoded upload into CI output.
    assert.ok(frame.src === expectedImage, slug + ": guest sees the wrong crop or a stock image");
  } else {
    assert.equal(new URL(frame.src).origin, origin, slug + ": remote demo image");
  }
}

async function catalog(page) {
  await thumbnails(page.locator("#templates article"), "catalog");
  assert.equal(await page.locator('#with-photo article[data-photo-required="true"]').count(), 6);
  assert.equal(await page.locator('#without-photo article[data-photo-required="false"]').count(), 2);
  const links = await page.locator('#templates article').evaluateAll((cards) => cards.map((card) => ({
    demo: card.querySelector('a[href^="/demo/"]')?.getAttribute("href"),
    create: card.querySelector('a[href^="/create?theme="]')?.getAttribute("href"),
  })));
  checkThemes(links.map((card) => card.demo?.slice("/demo/".length)), "landing catalog");
  for (const { demo, create } of links) {
    const slug = demo.slice("/demo/".length);
    assert.equal(create?.replace("theme=vowly-", "theme="), "/create?theme=" + slug, "mismatched card links");
  }
}

async function appState(page, label, screenshot = false, js = true) {
  const shape = await page.evaluate(async (js) => {
    if (js) {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    const root = document.documentElement;
    return {
      lang: root.lang,
      viewport: root.clientWidth,
      width: Math.max(root.scrollWidth, document.body.scrollWidth),
      brokenImages: [...document.images].filter((img) =>
        img.currentSrc && img.complete && !img.naturalWidth && img.getClientRects().length).length,
      playing: [...document.querySelectorAll("audio")].some((el) => el.autoplay || !el.paused),
      quiz: !!document.querySelector('a[href^="/quiz"], .quiz-wizard'),
      error: /Application error|Internal Server Error|This page could not be found|Authentication Required/i.test(document.body.innerText),
    };
  }, js);
  assert.equal(originOf(page).origin, origin, label + ": unexpected host");
  assert.match(shape.lang, /^ru\b/i, label + ": expected Russian content");
  assert.equal(shape.error, false, label + ": error/protection screen");
  assert.equal(shape.quiz, false, label + ": legacy quiz");
  assert.equal(shape.playing, false, label + ": unexpected audio playback");
  assert.equal(shape.brokenImages, 0, label + ": broken image");
  assert.ok(shape.width <= shape.viewport + 1, label + ": horizontal overflow " + JSON.stringify(shape));
  if (output && screenshot) {
    await page.screenshot({ path: join(output, label + ".jpg"), type: "jpeg", quality: 85, animations: "disabled" });
  }
}

async function visit(page, route) {
  const res = await page.goto(route, { waitUntil: "domcontentloaded" });
  assert.equal(res?.status(), 200, "GET " + route);
  const url = originOf(page);
  assert.equal(url.origin, origin);
  assert.equal(url.pathname, new URL(route, origin).pathname, "unexpected redirect: " + route);
}

async function activate(page, locator, path) {
  await locator.waitFor({ state: "visible" });
  const href = await locator.getAttribute("href");
  if (href !== null) {
    const target = new URL(href, page.url());
    assert.equal(target.origin, origin, "off-site action");
    if (path) assert.equal(target.pathname, path);
  }
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await locator.tap();
  else await locator.click();
  if (path) await page.waitForURL((u) => u.origin === origin && u.pathname === path);
}

async function home(page, screen, capture = false) {
  await visit(page, "/");
  await visible(page, 'a[href="/create"]').waitFor();
  // This notice is hydrated after the first paint. Do not let it cover a mobile tap.
  await page.waitForFunction(() => localStorage.getItem("vowly-cookie-consent") === "accepted" ||
    document.querySelector(".cookie-banner button"), null, { timeout: 3500 }).catch(() => {});
  const notice = page.locator(".cookie-banner").getByRole("button", { name: "Понятно" });
  if (await notice.isVisible()) await activate(page, notice);
  await appState(page, screen.label + "-home", capture);
  if (capture) {
    const viewport = await page.evaluate(() => document.documentElement.clientWidth);
    assert.ok(viewport <= screen.width + 1, "mobile viewport meta missing");
  }
  assert.equal(await page.locator('main form[action*="/api/wedding-sites"],main input[name="acceptedTerms"]').count(), 0,
    "landing fitting must not act as the real creation form");
  if (capture) await catalog(page);
}

async function createPage(page, screen, theme, capture = false) {
  await page.locator('[data-testid="studio-create"][data-create-ready="true"]').waitFor();
  const url = originOf(page);
  assert.equal(url.pathname, "/create");
  if (theme) {
    assert.equal(url.searchParams.get("theme")?.replace(/^vowly-/, ""), theme, "wrong theme in link");
    await page.locator('input[name="theme"][value="' + theme + '"]:checked').waitFor({ state: "attached" });
  }
  for (const name of ["partnerOneName", "partnerTwoName", "weddingDate"]) {
    await field(page, name).waitFor({ state: "visible" });
  }
  const submit = page.getByTestId("create-invitation");
  await submit.waitFor();
  assert.doesNotMatch(await submit.innerText(), /войти|регистрац/i, "guest creation must not require login");
  if (capture) {
    await activate(page, page.getByRole("button", { name: "Сменить шаблон", exact: true }));
    await thumbnails(page.locator('label[data-photo-required]'), "create");
    await activate(page, page.getByRole("button", { name: "К именам и дате", exact: true }));
  }
  const selected = await page.locator('input[name="theme"]:checked').inputValue();
  const note = page.locator("p[data-photo-required]");
  assert.equal(await note.getAttribute("data-photo-required"), String(needsPhoto(selected)), "photo warning out of date");
  const guidance = await note.innerText();
  assert.match(guidance, needsPhoto(selected) ? /добавьте своё фото/i : /фото не нужно/i);
  assert.match(guidance, selected === "in-frame" ? /палитру, календарь и таймер/i : /оформление не меняется/i);
  assert.match(await page.locator("[data-current-fitting]").innerText(),
    selected === "in-frame" ? /бесплатный шаблон/i : /авторский шаблон/i);
  await appState(page, screen.label + "-create", capture);
}

async function fillNames(page) {
  for (const [key, value] of Object.entries(initialNames)) {
    await field(page, key).fill(value);
    assert.equal(await field(page, key).inputValue(), value);
    assert.ok(!decodeURIComponent(page.url()).includes(value), "form data leaked into URL");
  }
}

async function demo(page, screen, theme) {
  const key = screen.label + "-" + theme;
  await activate(page, visible(page, '#templates article a[href="/demo/' + theme + '"]'), "/demo/" + theme);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  // Hard refresh covers a link opened from a messenger, not just Next's client router.
  const response = await page.reload({ waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200, key);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  await cover(page, theme).waitFor();
  await checkPortrait(cover(page, theme), theme);
  await appState(page, key, true);
  const play = page.getByRole("button", { name: "Включить музыку", exact: true });
  await play.waitFor();
  if (checkAudio) {
    await activate(page, play);
    await page.waitForFunction(() => [...document.querySelectorAll("audio")]
      .some((el) => el.currentTime > .03 && !el.paused));
    await activate(page, page.getByRole("button", { name: /музыку на паузу/i }));
    await page.waitForFunction(() => [...document.querySelectorAll("audio")].every((el) => el.paused));
  }
  const route = page.locator('[data-vowly-block="MAP"] a[href^="https://yandex.ru/maps/"]').first();
  await route.waitFor();
  // Never open a third-party map. On public releases stop before the demo confirmation.
  const section = page.locator('[data-vowly-block="RSVP"]');
  await activate(page, section.locator(":scope > button").first());
  const form = section.locator(".rsvp-questionnaire");
  await form.locator("input").first().fill("Тестовая гостья");
  const answers = form.locator(".rsvp-status").first().locator("button");
  assert.equal(await answers.count(), 2, key + ": yes and no options");
  for (const i of [1, 0]) {
    await activate(page, answers.nth(i));
    assert.equal(await answers.nth(i).getAttribute("aria-pressed"), "true");
    if (i === 0) {
      await form.scrollIntoViewIfNeeded();
      await appState(page, key + "-rsvp", true);
      const tiny = await form.locator(".rsvp-question,legend").evaluateAll((nodes) =>
        nodes.some((node) => parseFloat(getComputedStyle(node).fontSize) < 14));
      assert.ok(!tiny, key + ": unreadable RSVP question");
    }
    if (!disposable) continue;
    // On the isolated server only, verify both demo endings without any real RSVP request.
    const steps = i === 1 ? 1 : Number(await form.getByRole("progressbar").getAttribute("aria-valuemax"));
    assert.ok(steps >= 1 && steps <= 3, "unexpected demo questionnaire step count");
    for (let step = 1; step <= steps; step++) {
      await form.locator('[role="progressbar"][aria-valuenow="' + step + '"]').waitFor();
      await activate(page, form.locator(".rsvp-navigation button").last());
    }
    await section.getByRole("status").filter({ hasText: /Ответ не отправлен/i }).waitFor();
    if (i === 1) await activate(page, section.getByRole("button", { name: "Вернуться к анкете" }));
  }
  await activate(page, visible(page, 'a[href^="/create?theme="]'), "/create");
  await createPage(page, screen, theme);
}

// A fresh context for each flow; guest and owner must never share storage.
// Block all non-read requests by default. Local tests grant exactly one request
// at a time for the specific synthetic site, never auth, payments or an RSVP.
async function session(browser, screen, javaScriptEnabled = true) {
  const { width, height, mobile } = screen;
  const context = await browser.newContext({
    baseURL: origin, viewport: { width, height }, javaScriptEnabled,
    hasTouch: mobile, isMobile: mobile, locale: "ru-RU", serviceWorkers: "block",
    reducedMotion: mobile ? "no-preference" : "reduce",
  });
  const errors = new Set();
  const allowed = new Set();
  const expectedValidation = new Set();
  await context.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (["partnerOneName", "partnerTwoName", "weddingDate"].some((key) => url.searchParams.has(key))) {
      errors.add("blocked form fields in query string: " + url.pathname);
      return route.abort();
    }
    const method = req.method();
    if (["GET", "HEAD", "OPTIONS"].includes(method)) return route.continue();
    if (local && disposable && url.origin === origin && !url.search && allowed.delete(method + " " + url.pathname)) {
      return route.continue();
    }
    if (url.origin === origin && !url.pathname.startsWith("/_vercel/")) {
      errors.add("blocked write " + method + " " + url.pathname);
    }
    return route.fulfill({ status: 204 });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(45000);
  page.on("pageerror", (e) => errors.add(e.message));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    if (expectedValidation.has(msg.location().url) && /Failed to load resource.*422/.test(msg.text())) return;
    errors.add(msg.text().slice(0, 250));
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (response.status() === 422 && expectedValidation.has(response.url()) && response.request().method() === "PATCH") return;
    if (url.origin === origin && response.status() >= 400) {
      errors.add(response.status() + " " + url.pathname);
    }
  });
  return { page, context, errors, allowed, expectedValidation };
}

async function check(browser, screen, flow, js = true) {
  const state = await session(browser, screen, js);
  const { page, context, errors, allowed } = state;
  try {
    await flow(state);
    assert.equal(allowed.size, 0, "missing expected local write");
    assert.deepEqual([...errors], [], screen.label + ": runtime/network errors " + [...errors].join("; "));
  } catch (error) {
    if (output) await page.screenshot({ path: join(output, screen.label + "-failure.jpg") }).catch(() => {});
    console.error(screen.label, originOf(page).pathname, [...errors]);
    throw error;
  } finally {
    await context.close();
  }
}

// A slow phone can display server HTML while JavaScript is still in flight.
// Test the actual visual covers without relying on distinct URL or title strings.
async function serverHtml({ page }) {
  await visit(page, "/");
  await catalog(page);
  await visit(page, "/create");
  const form = page.locator('[data-testid="studio-create"] form');
  assert.equal((await form.getAttribute("method"))?.toLowerCase(), "post", "native form must not leak names via GET");
  assert.ok(await field(page, "partnerOneName").isDisabled(), "unexpected typing before hydration");
  assert.ok(await page.getByTestId("create-invitation").isDisabled(), "unexpected submit before hydration");
  const pixels = new Map();
  for (const slug of [...themes, ...legacyThemes]) {
    await visit(page, "/demo/" + slug);
    const hero = cover(page, slug);
    await hero.waitFor();
    await checkPortrait(hero, slug, undefined, false);
    await appState(page, "SSR " + slug, false, false);
    const bounds = await hero.boundingBox();
    assert.ok(bounds && bounds.width >= 200 && bounds.height >= 160, slug + ": blank SSR cover");
    const image = await hero.screenshot({
      animations: "disabled",
      style: "* { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }",
    });
    const digest = createHash("sha256").update(image).digest("hex");
    assert.ok(!pixels.has(digest), slug + ": cover identical to " + pixels.get(digest));
    pixels.set(digest, slug);
  }
  console.log("PASS no-JS: 8 catalog choices, 19 compatible server demos, safe pre-hydration form");
}

async function catalogFlow({ page, context }, screen) {
  await home(page, screen, true);
  for (const anchor of ["without-photo", "with-photo"]) {
    await activate(page, page.locator('#templates nav a[href="#' + anchor + '"]'));
    await page.waitForURL((u) => u.hash === "#" + anchor);
    await page.locator("#" + anchor).waitFor();
  }
  await activate(page, visible(page, 'a[href="/create"]'), "/create");
  await createPage(page, screen, null, true);
  await fillNames(page);
  await activate(page, page.getByRole("button", { name: "Сменить шаблон", exact: true }));
  for (const choice of ["porcelain", "in-frame"]) {
    await activate(page, page.locator('label:has(input[name="theme"][value="' + choice + '"])'));
    await page.locator('a[href="/demo/' + choice + '"]').waitFor();
    await page.locator('p[data-photo-required="' + needsPhoto(choice) + '"]').waitFor();
  }
  for (const [name, value] of Object.entries(initialNames)) assert.equal(await field(page, name).inputValue(), value);
  await appState(page, screen.label + "-typed");
  await visit(page, "/dashboard");
  await page.getByTestId("studio-dashboard").waitFor();
  await thumbnails(page.locator('a[data-style][data-photo-required]'), "empty dashboard");
  await appState(page, screen.label + "-empty-dashboard", true);
  if (screen.mobile) {
    const legacy = await context.request.get("/quiz", { maxRedirects: 0 });
    if ([301, 302, 303, 307, 308].includes(legacy.status())) {
      const to = new URL(legacy.headers().location, origin);
      assert.equal(to.origin, origin);
      assert.equal(to.pathname, "/create", "legacy quiz must redirect to create or be removed");
    } else {
      assert.ok([404, 410].includes(legacy.status()), "old /quiz unexpectedly reachable, status " + legacy.status());
    }
  }
}

async function styleFlow({ page }, screen, slug) {
  await home(page, screen);
  await demo(page, screen, slug);
  await home(page, screen);
  const style = visible(page, '#templates article a[href="/create?theme=' + slug +
    '"],#templates article a[href="/create?theme=vowly-' + slug + '"]');
  await activate(page, style, "/create");
  await createPage(page, screen, slug);
}

async function writeOnce({ page, allowed, expectedValidation }, method, path, status, action) {
  assert.ok(local && disposable);
  assert.match(method + " " + path, /^(POST \/api\/wedding-sites|PATCH \/api\/wedding-sites\/[a-z\d_-]+(\/content)?)$/i);
  if (status === 422) expectedValidation.add(origin + path);
  allowed.add(method + " " + path);
  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url() === origin + path && res.request().method() === method, { timeout: 45000 }),
    action(),
  ]);
  assert.equal(response.status(), status, method + " " + path);
  // Creation immediately replaces the document. Chromium may already have
  // discarded its response body; validate the real builder URL instead.
  if (method === "PATCH") return response.json();
}

async function editorValues(page, expected) {
  await ready(page);
  for (const [name, value] of Object.entries(expected)) {
    assert.equal(await field(page, name).first().inputValue(), value, "wrong editor " + name);
  }
}

async function guestView({ page, context }, screen, site, theme, expectedImage) {
  assert.ok(local && disposable);
  assert.ok(!(await context.cookies()).some((cookie) => cookie.name === "vowly-session"));
  const denied = await context.request.get("/api/wedding-sites/" + site.id, { maxRedirects: 0 });
  assert.ok([401, 403, 404].includes(denied.status()), "a guest can access owner data");
  await visit(page, "/wedding/" + site.slug);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  const hero = cover(page, theme);
  await hero.waitFor();
  await checkPortrait(hero, theme, expectedImage);
  const names = await hero.textContent();
  assert.ok(names.includes(changedName) && names.includes(initialNames.partnerTwoName), "published names stale");
  assert.equal(await page.locator('[data-vowly-studio], [data-studio-tab], a[href^="/builder/"]').count(), 0);
  await appState(page, screen.label + "-guest-" + theme, true);
  const rsvp = page.locator('[data-vowly-block="RSVP"]');
  await activate(page, rsvp.locator(":scope > button").first());
  await rsvp.locator(".rsvp-questionnaire input").first().waitFor();
  await appState(page, screen.label + "-guest-rsvp");
}

async function localRoundTrip(state, browser, screen, portrait) {
  assert.ok(local && disposable);
  const { page, context } = state;
  const [theme, changedTheme] = portrait
    ? (screen.mobile ? ["citrus-villa", "silver-frost"] : ["linen-vow", "citrus-villa"])
    : (screen.mobile ? ["garden-plan", "porcelain"] : ["porcelain", "garden-plan"]);
  const nav = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) nav.push(new URL(frame.url()).pathname);
  });
  await visit(page, "/create?theme=" + theme);
  await createPage(page, screen, theme);
  assert.ok(!(await context.cookies()).some((cookie) => cookie.name === "vowly-session"));
  await fillNames(page);
  const terms = field(page, "acceptedTerms");
  assert.equal(await terms.isChecked(), false, "consent must not be pre-selected");
  await terms.check();
  const legacyMusic = !screen.mobile && !portrait;
  const create = () => writeOnce(state, "POST", "/api/wedding-sites", 201,
    () => activate(page, page.getByTestId("create-invitation")));
  if (legacyMusic) await createLegacyFixture(page, create);
  else await create();
  await editorValues(page, initialNames);
  const builder = originOf(page).pathname;
  assert.match(builder, /^\/builder\/[a-z\d_-]+$/i);
  const siteId = builder.slice("/builder/".length);
  const api = "/api/wedding-sites/" + siteId;
  // Chromium accepts Secure cookies on trustworthy loopback, but Playwright's
  // URL filter can discard them when the local origin starts with http://.
  const cookie = (await context.cookies()).find((item) =>
    item.name === "vowly-session" && item.domain === target.hostname);
  // Check signing envelope and browser protections without logging or exporting the token.
  assert.ok(cookie?.httpOnly && cookie.path === "/" && cookie.sameSite === "Lax", "missing protected session cookie");
  assert.ok(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(cookie.value), "expected signed session envelope");
  assert.ok(cookie.expires > Date.now() / 1000, "guest session must survive browser restart");
  if (target.protocol === "https:") assert.ok(cookie.secure, "insecure session cookie");
  assert.ok(!(await page.evaluate(() => document.cookie.includes("vowly-session="))));
  await appState(page, screen.label + "-editor", true);

  const save = async (action) => {
    const saved = await writeOnce(state, "PATCH", api + "/content", 200, action);
    assert.equal(saved.id, siteId);
    await page.locator('[data-save-state="saved"]').waitFor({ state: "attached" });
  };
  await save(async () => {
    const first = field(page, "partnerOneName").first();
    await first.fill(changedName);
    await first.blur();
  });
  if (portrait) await save(async () => {
    await activate(page, page.locator('[data-studio-block="MAP"] button[aria-expanded="false"]'));
    const venue = field(page, "venueName").first();
    await venue.fill(changedVenue);
    await venue.blur();
  });
  await activate(page, page.locator('[data-studio-tab="design"]'));
  const options = page.locator("[data-editor-theme]");
  await thumbnails(options, "editor");
  for (const [mode, count] of [["photo", 6], ["art", 2], ["folk", 4], ["all", 8]]) {
    await activate(page, page.locator('[data-photo-filter="' + mode + '"]'));
    assert.equal(await options.count(), count, "wrong editor filter " + mode);
    if (mode === "folk") {
      const selected = await options.evaluateAll(nodes => nodes.map(node => node.dataset.editorTheme));
      assert.deepEqual(selected.sort(), ["red-window", ...pairedFolk].sort(), "wrong Russian collection");
    }
  }
  await page.locator('[data-editor-theme="' + theme + '"][aria-pressed="true"]').waitFor();
  await save(() => activate(page, page.locator('[data-editor-theme="' + changedTheme + '"]')));
  await page.locator('[data-editor-theme="' + changedTheme + '"][aria-pressed="true"]').waitFor();
  await appState(page, screen.label + "-design", true);
  const coverTab = page.locator('[data-design-tab="cover"]');
  if (portrait || legacyMusic) {
    await activate(page, coverTab);
    await page.locator('[data-media-scope="cover"]').waitFor();
  } else {
    assert.equal(await coverTab.count(), 0, "Illustrated author designs do not offer a cover upload");
  }
  assert.equal(await page.getByTestId("cover-photo-input").count(), Number(portrait));
  assert.equal(await page.getByTestId("mobile-photo-input").count(), Number(portrait));
  assert.equal(await page.getByTestId("gallery-photo-input").count(), 0, "gallery must be separate from the cover");
  assert.equal(await page.getByTestId("cover-photo-preview").count(), 0, "new project contains a demo image");
  await appState(page, screen.label + "-media-" + changedTheme, true);
  await activate(page, page.locator('[data-studio-tab="content"]'));
  const story = page.locator('[data-studio-block="GALLERY"]');
  await activate(page, story.locator("button[aria-expanded]"));
  await activate(page, story.getByRole("button", { name: /^Добавить фото в Love Story/ }));
  await page.locator('[data-media-scope="gallery"]').waitFor();
  assert.equal(await page.getByTestId("gallery-photo-input").count(), 1);
  assert.equal(await page.getByTestId("cover-photo-input").count(), 0);
  await activate(page, page.getByRole("button", { name: "К содержанию", exact: true }));
  if (legacyMusic) {
    await activate(page, page.locator('[data-studio-tab="design"]'));
    await activate(page, page.locator('[data-design-tab="music"]'));
    const music = page.locator(".custom-music-upload input:enabled");
    await save(() => music.setInputFiles("public/vowly/audio/letter.mp3"));
    const track = page.locator(".custom-music-preview audio");
    const previous = await track.getAttribute("src");
    assert.ok(previous?.startsWith("data:audio/mpeg;base64,"));
    await music.setInputFiles({ name: "large.mp3", mimeType: "audio/mpeg", buffer: Buffer.alloc(3_000_001) });
    await page.getByRole("alert").filter({ hasText: /3 МБ/ }).waitFor();
    assert.ok(await track.getAttribute("src") === previous, "rejected MP3 replaced the working song");
    assert.equal(await music.inputValue(), "", "selecting the same file should be possible");
  }
  await activate(page, page.locator('[data-studio-tab="content"]'));
  await page.reload({ waitUntil: "domcontentloaded" });
  await editorValues(page, { ...initialNames, partnerOneName: changedName });
  for (const expanded of ["true", "false"]) {
    await activate(page, page.locator("[data-preview-toggle]"));
    await page.locator('[data-vowly-studio="ready"][data-full="' + expanded + '"]').waitFor();
    if (expanded === "true") {
      const blank = page.locator('#studio-preview [data-invitation-cover="' + changedTheme + '"]');
      await blank.waitFor();
      assert.equal(await blank.locator("picture").count(), 0, "sample photo present in new draft");
    }
    await appState(page, screen.label + "-preview", expanded === "true");
  }

  await activate(page, page.locator('[data-studio-tab="publish"]'));
  const publish = page.getByRole("button", { name: "Опубликовать приглашение", exact: true });
  let expectedImage;
  if (portrait) {
    const blocked = await writeOnce(state, "PATCH", api, 422, () => activate(page, publish));
    assert.equal(blocked.code, "PHOTO_REQUIRED");
    assert.equal(await page.locator(".publish-result > a").count(), 0, "published without required photo");
    await activate(page, page.getByTestId("publish-add-photo"));
    await page.getByTestId("studio-media").waitFor();
    assert.equal(originOf(page).searchParams.get("tab"), "design");
    assert.equal(originOf(page).searchParams.get("section"), "cover");
    const upload = async (target, path) => {
      const input = page.getByTestId(target + "-photo-input");
      await save(() => input.setInputFiles(path));
      await page.locator('[data-testid="studio-media"][aria-busy="false"]').waitFor();
      const image = page.getByTestId(target + "-photo-preview").locator("img");
      await image.waitFor();
      const src = await image.getAttribute("src");
      assert.ok(src?.startsWith("data:image/") && src.length > 2000, target + ": upload missing");
      return src;
    };
    // Two different local fixtures prove that the correct source reaches the guest.
    const main = await upload("cover", "public/vowly/landing/cover-2027.webp");
    const mobile = await upload("mobile", "public/vowly/editorial-couple.webp");
    assert.ok(main !== mobile, "separate mobile crop was ignored");
    expectedImage = screen.mobile ? mobile : main;
    await appState(page, screen.label + "-upload", true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready(page);
    for (const [key, src] of [["cover", main], ["mobile", mobile]]) {
      const restored = page.getByTestId(key + "-photo-preview").locator("img");
      await restored.waitFor();
      assert.ok(await restored.getAttribute("src") === src, key + ": photo lost after reload");
    }
    await activate(page, page.locator("[data-preview-toggle]"));
    await page.locator('[data-vowly-studio="ready"][data-full="true"]').waitFor();
    const live = page.locator('#studio-preview [data-invitation-cover="' + changedTheme + '"]');
    await live.waitFor();
    await assertPhotoLayout(live, changedTheme, { inEditor: true, venue: changedVenue, safeUpload: true });
    await activate(page, page.locator("[data-preview-toggle]"));
    await activate(page, page.locator('[data-studio-tab="publish"]'));
  }
  const result = await writeOnce(state, "PATCH", api, 200, () => activate(page, publish));
  assert.equal(result.status, "PUBLISHED");
  assert.equal(result.id, siteId);
  assert.match(result.slug, /^[a-z\d_-]+$/i);
  const link = page.locator(".publish-result > a").first();
  await link.waitFor();
  assert.equal(await link.getAttribute("href"), origin + "/wedding/" + result.slug);
  assert.equal(await page.locator(".publish-auth-modal").count(), 0, "asked guest to register");
  await appState(page, screen.label + "-published", true);
  await check(browser, screen, (guest) => guestView(guest, screen, result, changedTheme, expectedImage));

  await visit(page, "/dashboard");
  await page.getByTestId("studio-dashboard").waitFor();
  await visible(page, 'a[href="' + builder + '"]').waitFor();
  await appState(page, screen.label + "-dashboard", true);
  assert.ok(!nav.some((path) => /^\/(login|register|quiz)(\/|$)/.test(path)), "guest passed through login or quiz");
}

console.log("Studio smoke:", origin, disposable ? "disposable loopback" : "read-only", checkAudio ? "+ audio" : "");
const browser = await chromium.launch({
  executablePath: env.VOWLY_CHROMIUM_PATH || undefined,
  headless: true,
  // Optional lower-memory mode for a shared CI host with software rendering.
  args: env.VOWLY_LIGHT_CHROMIUM === "1" ?
    ["--disable-gpu", "--disable-accelerated-2d-canvas", "--renderer-process-limit=3", "--num-raster-threads=1"] : [],
});
try {
  await check(browser, screens[0], serverHtml, false);
  for (const screen of screens) {
    await check(browser, screen, (state) => catalogFlow(state, screen));
    if (disposable) {
      for (const portrait of [true, false]) {
        await check(browser, screen, (state) => localRoundTrip(state, browser, screen, portrait));
        console.log("PASS " + screen.label + ": anonymous edit → " +
          (portrait ? "blocked without photo → upload both crops" : "no-photo illustration") +
          " → publish → guest and dashboard");
      }
    }
    for (const slug of themes) {
      await check(browser, screen, (state) => styleFlow(state, screen, slug));
      console.log("PASS " + screen.label + ": /demo/" + slug + " → RSVP + themed create; catalog → themed create");
    }
    console.log("PASS " + screen.label + ": " + screen.width + "×" + screen.height +
      ", 8 selectable styles, no overflow, no autoplay, no runtime errors");
  }
} finally {
  await browser.close();
}
