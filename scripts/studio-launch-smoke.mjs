#!/usr/bin/env node
// Run with Node 20+ and Playwright installed in the project or on NODE_PATH.
// Public targets: anonymous GETs only; no real form submission or publication.
// Optional write check is confined to a disposable database on loopback.
import assert from "node:assert/strict";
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
const themes = [
  "letter", "in-frame", "garden-plan", "white-space", "sunwoven",
  "afterform", "rose-noir", "midnight", "porcelain", "alpine",
];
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

function checkThemes(actual, label) {
  assert.deepEqual([...actual].sort(), [...themes].sort(), label + ": every theme exactly once");
}

async function catalog(page) {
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
    await page.screenshot({ path: join(output, label + ".jpg"), type: "jpeg", quality: 85 });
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
  const notice = page.locator(".cookie-banner").getByRole("button", { name: "Понятно" });
  if (await notice.isVisible()) await activate(page, notice);
  await appState(page, screen.label + "-home", capture);
  if (capture) {
    const viewport = await page.evaluate(() => document.documentElement.clientWidth);
    assert.ok(viewport <= screen.width + 1, "mobile viewport meta missing");
  }
  assert.equal(await page.locator('main input[name="partnerOneName"],main input[name="partnerTwoName"]').count(), 0);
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
  if (capture) checkThemes(await field(page, "theme").evaluateAll((items) => items.map((item) => item.value)), "create");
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
    if (msg.type() === "error") errors.add(msg.text().slice(0, 250));
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.origin === origin && response.status() >= 400) {
      errors.add(response.status() + " " + url.pathname);
    }
  });
  return { page, context, errors, allowed };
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
  for (const slug of themes) {
    await visit(page, "/demo/" + slug);
    const hero = cover(page, slug);
    await hero.waitFor();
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
  console.log("PASS no-JS: 10 catalog pairs, 10 distinct server covers, safe pre-hydration form");
}

async function catalogFlow({ page, context }, screen) {
  await home(page, screen, true);
  await activate(page, visible(page, 'a[href="/create"]'), "/create");
  await createPage(page, screen, null, true);
  await fillNames(page);
  await activate(page, page.locator('label:has(input[name="theme"][value="alpine"])'));
  await page.locator('a[href="/demo/alpine"]').waitFor();
  for (const [name, value] of Object.entries(initialNames)) assert.equal(await field(page, name).inputValue(), value);
  await appState(page, screen.label + "-typed");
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

async function writeOnce({ page, allowed }, method, path, status, action) {
  assert.ok(local && disposable);
  assert.match(method + " " + path, /^(POST \/api\/wedding-sites|PATCH \/api\/wedding-sites\/[a-z\d_-]+(\/content)?)$/i);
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

async function guestView({ page, context }, screen, site, theme) {
  assert.ok(local && disposable);
  assert.ok(!(await context.cookies()).some((cookie) => cookie.name === "vowly-session"));
  const denied = await context.request.get("/api/wedding-sites/" + site.id, { maxRedirects: 0 });
  assert.ok([401, 403, 404].includes(denied.status()), "a guest can access owner data");
  await visit(page, "/wedding/" + site.slug);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  const hero = cover(page, theme);
  await hero.waitFor();
  const names = await hero.textContent();
  assert.ok(names.includes(changedName) && names.includes(initialNames.partnerTwoName), "published names stale");
  assert.equal(await page.locator('[data-vowly-studio], [data-studio-tab], a[href^="/builder/"]').count(), 0);
  await appState(page, screen.label + "-guest", true);
  const rsvp = page.locator('[data-vowly-block="RSVP"]');
  await activate(page, rsvp.locator(":scope > button").first());
  await rsvp.locator(".rsvp-questionnaire input").first().waitFor();
  await appState(page, screen.label + "-guest-rsvp");
}

async function localRoundTrip(state, browser, screen) {
  assert.ok(local && disposable);
  const { page, context } = state;
  const theme = screen.mobile ? "alpine" : "midnight";
  const changedTheme = screen.mobile ? "sunwoven" : "porcelain";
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
  await writeOnce(state, "POST", "/api/wedding-sites", 201,
    () => activate(page, page.getByTestId("create-invitation")));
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
  await activate(page, page.locator('[data-studio-tab="design"]'));
  const options = page.locator("[data-editor-theme]");
  checkThemes(await options.evaluateAll((items) => items.map((item) => item.dataset.editorTheme)), "editor");
  await page.locator('[data-editor-theme="' + theme + '"][aria-pressed="true"]').waitFor();
  await save(() => activate(page, page.locator('[data-editor-theme="' + changedTheme + '"]')));
  await page.locator('[data-editor-theme="' + changedTheme + '"][aria-pressed="true"]').waitFor();
  await appState(page, screen.label + "-design", true);
  await activate(page, page.getByRole("button", { name: /Обложка и галерея/ }));
  await page.locator('[data-studio-tool="media"] .media-heading').waitFor();
  await appState(page, screen.label + "-media", true);
  await activate(page, page.getByRole("button", { name: "К дизайну", exact: true }));
  await activate(page, page.locator('[data-studio-tab="content"]'));
  await page.reload({ waitUntil: "domcontentloaded" });
  await editorValues(page, { ...initialNames, partnerOneName: changedName });
  for (const expanded of ["true", "false"]) {
    await activate(page, page.locator("[data-preview-toggle]"));
    await page.locator('[data-vowly-studio="ready"][data-full="' + expanded + '"]').waitFor();
    if (expanded === "true") await page.locator('#studio-preview [data-invitation-cover="' + changedTheme + '"]').waitFor();
    await appState(page, screen.label + "-preview", expanded === "true");
  }

  await activate(page, page.locator('[data-studio-tab="publish"]'));
  const publish = page.getByRole("button", { name: "Опубликовать приглашение", exact: true });
  const result = await writeOnce(state, "PATCH", api, 200, () => activate(page, publish));
  assert.equal(result.status, "PUBLISHED");
  assert.equal(result.id, siteId);
  assert.match(result.slug, /^[a-z\d_-]+$/i);
  const link = page.locator(".publish-result > a").first();
  await link.waitFor();
  assert.equal(await link.getAttribute("href"), origin + "/wedding/" + result.slug);
  assert.equal(await page.locator(".publish-auth-modal").count(), 0, "asked guest to register");
  await appState(page, screen.label + "-published", true);
  await check(browser, screen, (guest) => guestView(guest, screen, result, changedTheme));

  await visit(page, "/dashboard");
  await page.getByTestId("studio-dashboard").waitFor();
  await visible(page, 'a[href="' + builder + '"]').waitFor();
  await appState(page, screen.label + "-dashboard", true);
  assert.ok(!nav.some((path) => /^\/(login|register|quiz)(\/|$)/.test(path)), "guest passed through login or quiz");
}

console.log("Studio smoke:", origin, disposable ? "disposable loopback" : "read-only", checkAudio ? "+ audio" : "");
const browser = await chromium.launch({ executablePath: env.VOWLY_CHROMIUM_PATH || undefined, headless: true });
try {
  await check(browser, screens[0], serverHtml, false);
  for (const screen of screens) {
    await check(browser, screen, (state) => catalogFlow(state, screen));
    if (disposable) {
      await check(browser, screen, (state) => localRoundTrip(state, browser, screen));
      console.log("PASS " + screen.label + ": anonymous create → signed session → edit → reload → publish → guest and dashboard");
    }
    for (const slug of themes) {
      await check(browser, screen, (state) => styleFlow(state, screen, slug));
      console.log("PASS " + screen.label + ": /demo/" + slug + " → RSVP + themed create; catalog → themed create");
    }
    console.log("PASS " + screen.label + ": " + screen.width + "×" + screen.height +
      ", 10 styles, no overflow, no autoplay, no runtime errors");
  }
} finally {
  await browser.close();
}
