#!/usr/bin/env node
// Run with Node 20+ and Playwright installed in the project or on NODE_PATH.
// Public targets: anonymous GETs only; no real form submission or publication.
// Optional write check is confined to a disposable database on loopback.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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
const themes = ["letter", "in-frame", "garden-plan"];
const screens = [
  { label: "mobile", width: 390, height: 844, mobile: true },
  { label: "desktop", width: 1440, height: 900, mobile: false },
];
const nextPath = "/create?resume=1";
const originOf = (page) => new URL(page.url());
const visible = (page, selector) => page.locator(selector).filter({ visible: true }).first();
const field = (page, name) => page.locator('input[name="' + name + '"]');

async function appState(page, label, screenshot) {
  const shape = await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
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
  });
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
  for (const slug of themes) {
    await visible(page, 'a[href="/demo/' + slug + '"]').waitFor();
  }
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
  await page.getByTestId("create-invitation").waitFor();
  await appState(page, screen.label + "-create", capture);
}

async function fillNames(page) {
  const values = {
    partnerOneName: "Екатерина", partnerTwoName: "Александр",
    weddingDate: (new Date().getFullYear() + 2) + "-07-14",
  };
  for (const [key, value] of Object.entries(values)) {
    await field(page, key).fill(value);
    assert.equal(await field(page, key).inputValue(), value);
    assert.ok(!decodeURIComponent(page.url()).includes(value), "form data leaked into URL");
  }
}

async function demo(page, screen, theme) {
  const key = screen.label + "-" + theme;
  await activate(page, visible(page, 'a[href="/demo/' + theme + '"]'), "/demo/" + theme);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  // Hard refresh covers a link opened from a messenger, not just Next's client router.
  const response = await page.reload({ waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200, key);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  await page.locator('[data-invitation-cover="' + theme + '"]').first().waitFor();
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
    if (i === 0) await appState(page, key + "-rsvp", true);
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

async function login(page, screen) {
  await activate(page, page.getByRole("button", { name: "Войти", exact: true }), "/login");
  assert.equal(originOf(page).searchParams.get("next"), nextPath);
  await page.locator('input[autocomplete="current-password"]').waitFor();
  await page.getByRole("heading", { name: /Продолжим/ }).waitFor();
  await activate(page, page.getByRole("button", { name: "Регистрация", exact: true }));
  await page.locator('input[autocomplete="new-password"]').waitFor();
  assert.equal(originOf(page).searchParams.get("next"), nextPath);
  await appState(page, screen.label + "-login", true);
}

async function localRoundTrip(page, screen, allowed) {
  // Synthetic identity, local disposable database only. Do not publish the draft.
  assert.ok(disposable && local);
  await visit(page, "/create?theme=garden-plan");
  await createPage(page, screen, "garden-plan");
  await fillNames(page);
  const terms = field(page, "acceptedTerms");
  if (!(await terms.isChecked())) await terms.check();
  await activate(page, page.getByTestId("create-invitation"), "/login");
  assert.equal(originOf(page).searchParams.get("next"), nextPath);
  await activate(page, page.getByRole("button", { name: "Регистрация", exact: true }));
  await page.locator('input[autocomplete="username"]').fill("studio-" + randomUUID() + "@example.test");
  await page.locator('input[autocomplete="new-password"]').fill(randomUUID() + "Aa1!");
  allowed.add("/api/auth/password");
  allowed.add("/api/wedding-sites");
  const resumed = page.waitForURL((u) => u.origin === origin && u.pathname + u.search === nextPath, { waitUntil: "commit" });
  await Promise.all([resumed, activate(page, page.locator('form button[type="submit"]'))]);
  await page.waitForURL((u) => u.origin === origin && /^\/builder\/[^/]+$/.test(u.pathname));
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  assert.equal(allowed.size, 0, "registration and exactly one draft creation expected");
  assert.equal(await field(page, "partnerOneName").first().inputValue(), "Екатерина");
  assert.equal(await field(page, "partnerTwoName").first().inputValue(), "Александр");
  await appState(page, screen.label + "-editor", true);
  const preview = page.locator("[data-preview-toggle]");
  for (const expanded of ["true", "false"]) {
    await activate(page, preview);
    await page.locator('[data-vowly-studio="ready"][data-full="' + expanded + '"]').waitFor();
    await appState(page, screen.label + "-preview", expanded === "true");
  }
  await activate(page, page.locator('[data-studio-tab="design"]'));
  await page.locator('[data-editor-theme="garden-plan"][aria-pressed="true"]').waitFor();
  await activate(page, page.getByRole("button", { name: /Обложка и галерея/ }));
  await page.locator('[data-studio-tool="media"] .media-heading').waitFor();
  await appState(page, screen.label + "-media", true);
  await activate(page, page.getByRole("button", { name: "К дизайну", exact: true }));
  await activate(page, page.locator('[data-studio-tab="content"]'));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  assert.equal(await field(page, "partnerOneName").first().inputValue(), "Екатерина");
  await page.setViewportSize({ width: 1440, height: 900 });
  await appState(page, "desktop-editor", true);
  console.log("PASS isolated DB: registration → resume → one unpublished draft → editor/preview/reload");
}

// A slow phone can display server HTML while the JavaScript bundle is in flight.
async function beforeHydration(browser) {
  const page = await browser.newPage({ baseURL: origin, javaScriptEnabled: false });
  try {
    await visit(page, "/create");
    const form = page.locator('[data-testid="studio-create"] form');
    assert.equal((await form.getAttribute("method"))?.toLowerCase(), "post", "native form must not leak names via GET");
    assert.ok(await field(page, "partnerOneName").isDisabled(), "unexpected typing before hydration");
    assert.ok(await page.getByTestId("create-invitation").isDisabled(), "unexpected submit before hydration");
    console.log("PASS pre-hydration: disabled inputs and no default GET submission");
  } finally {
    await page.close();
  }
}

async function run(browser, screen) {
  const { label, width, height, mobile } = screen;
  const context = await browser.newContext({
    baseURL: origin, viewport: { width, height },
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
    if (["GET", "HEAD", "OPTIONS"].includes(req.method())) return route.continue();
    if (local && disposable && req.method() === "POST" && url.origin === origin && allowed.delete(url.pathname)) {
      return route.continue();
    }
    // Never let an unexpected create, payment or RSVP through, including in disposable mode.
    if (url.origin === origin && !url.pathname.startsWith("/_vercel/")) {
      errors.add("blocked write " + req.method() + " " + url.pathname);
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
  try {
    await home(page, screen, true);
    await activate(page, visible(page, 'a[href="/create"]'), "/create");
    await createPage(page, screen, null, true);
    await fillNames(page);
    await activate(page, page.locator('label:has(input[name="theme"][value="garden-plan"])'));
    await page.locator('a[href="/demo/garden-plan"]').waitFor();
    assert.equal(await field(page, "partnerOneName").inputValue(), "Екатерина");
    await appState(page, label + "-typed");
    for (const theme of themes) {
      await home(page, screen);
      await demo(page, screen, theme);
      await home(page, screen);
      const style = visible(page, 'a[href="/create?theme=' + theme + '"],a[href="/create?theme=vowly-' + theme + '"]');
      await activate(page, style, "/create");
      await createPage(page, screen, theme);
      console.log("PASS " + label + ": /demo/" + theme + " → RSVP + themed create; catalog → themed create");
    }
    await login(page, screen);
    if (mobile) {
      const legacy = await context.request.get("/quiz", { maxRedirects: 0 });
      if ([301, 302, 303, 307, 308].includes(legacy.status())) {
        const to = new URL(legacy.headers().location, origin);
        assert.equal(to.origin, origin);
        assert.equal(to.pathname, "/create", "legacy quiz must redirect to create or be removed");
      } else {
        assert.ok([404, 410].includes(legacy.status()), "old /quiz unexpectedly reachable, status " + legacy.status());
      }
      if (disposable) await localRoundTrip(page, screen, allowed);
    }
    assert.deepEqual([...errors], [], label + ": runtime/network errors " + [...errors].join("; "));
    console.log("PASS " + label + ": " + width + "×" + height + ", no overflow, no autoplay, create, login next");
  } catch (error) {
    if (output) await page.screenshot({ path: join(output, label + "-failure.jpg") }).catch(() => {});
    console.error(label, originOf(page).pathname, [...errors]);
    throw error;
  } finally {
    await context.close();
  }
}

console.log("Studio smoke:", origin, disposable ? "disposable loopback" : "read-only", checkAudio ? "+ audio" : "");
const browser = await chromium.launch({ executablePath: env.VOWLY_CHROMIUM_PATH || undefined, headless: true });
try {
  await beforeHydration(browser);
  for (const screen of screens) await run(browser, screen);
} finally {
  await browser.close();
}
