// Public landing only; assertions never create an invitation or enter a real account.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const origin = new URL(process.argv[2] || "http://127.0.0.1:3160");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
"Only test a disposable loopback deployment");
const { chromium } = createRequire(import.meta.url)("playwright");
const baseArgs = ["--disable-dev-shm-usage"];
const dimensions = [[320, 680], [390, 844], [1440, 900]];
const anchors = ["how", "templates", "features", "after", "faq"];
const demoPaths = ["/demo/in-frame", "/demo/red-window", "/demo/minimal-whisper"];

async function gpuAvailable(page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  });
}

async function goToNativeAnchor(page, id) {
  const candidates = page.locator('a[href="#' + id + '"]').filter({ visible: true });
  let link;
  for (const candidate of await candidates.all()) {
    if (await candidate.evaluate(node => {
      const box = node.getBoundingClientRect();
      return box.width >= 16 && box.height >= 16;
    })) { link = candidate; break; }
  }
  assert.ok(link, "Visible link to #" + id);
  await link.scrollIntoViewIfNeeded();
  const previousY = await page.evaluate(() => scrollY);
  await link.click();
  await page.waitForURL(url => url.hash === "#" + id);
  await assertVisibleChapter(page, id);
  return previousY;
}

async function assertVisibleChapter(page, id) {
  await page.waitForFunction(id => {
    const target = document.getElementById(id);
    const box = target?.getBoundingClientRect();
    return box && box.bottom > 0 && box.top < innerHeight;
  }, id);
}

async function assertStageMotion(page, stage) {
  await stage.locator("canvas").waitFor();
  await page.waitForFunction(() => document.querySelector("[data-cinema-stage]")?.dataset.cinemaState === "ready");
  const frames = [];
  for (const fraction of [0.08, 0.24, 0.52, 0.78, 0.24]) {
    await page.locator("[data-cinema-story]").evaluate((node, fraction) => {
      const { top, height } = node.getBoundingClientRect();
      window.scrollTo({ top: top + scrollY + Math.max(0, height - innerHeight) * fraction, behavior: "instant" });
    }, fraction);
    await page.waitForFunction(fraction => {
      const value = Number(document.querySelector("[data-cinema-stage]")?.dataset.cinemaProgress);
      return Number.isFinite(value) && Math.abs(value - fraction) < 0.035;
    }, fraction);
    const frame = await stage.evaluate(node => {
      const pen = node.closest('[data-landing-edition="cinematic"]');
      const header = pen.querySelector("header");
      const canvas = node.querySelector("canvas");
      const reel = pen.querySelector("[data-cinema-reel]");
      const current = reel?.querySelector('[aria-current="location"]');
      return {
        reelProgress: Number.parseFloat(reel?.style.getPropertyValue("--reel-progress") ?? ""),
        reelChapter: Number(current?.dataset.cinemaReelLink ?? -1),
        progress: Number(node.dataset.cinemaProgress),
        stageTop: node.getBoundingClientRect().top,
        mastTop: header.getBoundingClientRect().top,
        canvasTop: canvas.getBoundingClientRect().top,
        canvasHeight: canvas.getBoundingClientRect().height,
        screenHeight: innerHeight,
      };
    });
    assert.ok(Math.abs(frame.stageTop) <= 2 && Math.abs(frame.canvasTop) <= 2,
      "Scene and canvas must remain pinned during chapter " + fraction + "; got " + JSON.stringify(frame));
    assert.ok(Math.abs(frame.mastTop) <= 2, "Header must remain visible during chapter " + fraction);
    assert.ok(frame.canvasHeight >= frame.screenHeight * 0.92, "The scene must cover the screen");
    assert.equal(frame.reelChapter, Math.round(frame.progress * 4), "Chapter indicator follows the scene");
    assert.ok(Math.abs(frame.reelProgress / 100 - frame.progress) < 0.002, "Filmstrip progress follows scroll in either direction");
    frames.push(frame.progress);
  }
  assert.ok(frames.every(n => n >= 0 && n <= 1), "Scroll progress stays in its normalized range");
  return frames;
}

async function checkLanding(browser, [width, height], mode) {
  const page = await browser.newPage({
    baseURL: origin.origin,
    viewport: { width, height },
    isMobile: width <= 390,
    hasTouch: width <= 390,
    deviceScaleFactor: width <= 390 ? 2 : 1,
    locale: "ru-RU",
    reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  const unsafeRequests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin.origin || !["GET", "HEAD"].includes(request.method())) {
      unsafeRequests.push(request.method() + " " + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  try {
    const response = await page.goto("/");
    assert.equal(response.status(), 200);
    assert.match(await response.text(), /data-landing-edition="cinematic"/u, "Homepage has cinematic HTML without a client render");
    const landing = page.locator('[data-landing-edition="cinematic"]');
    assert.equal(await landing.count(), 1, "Homepage should server-render the cinematic edition");
    await landing.getByRole("heading", { level: 1 }).waitFor();
    const stage = landing.locator("[data-cinema-stage]");
    const story = landing.locator("[data-cinema-story]");
    assert.equal(await landing.getAttribute("data-cinema-art-direction"), "atelier");
    assert.equal(await story.locator("[data-cinema-chapter-name]").count(), 5);
    await stage.waitFor({ state: "attached" });
    await story.waitFor();
    const still = story.locator("[data-cinema-static]").first();
    await still.waitFor({ state: "attached" });
    const envelope = landing.locator("button[data-cinema-envelope]");
    assert.equal(await envelope.getAttribute("aria-pressed"), "false");

    for (const id of anchors) {
      assert.equal(await page.locator("#" + id).count(), 1, "One destination for #" + id);
      assert.ok(await landing.locator('a[href="#' + id + '"]').count(), "Native link to #" + id);
    }
    for (const path of ["/create", "/dashboard"]) {
      assert.ok(await landing.locator('a[href="' + path + '"]').count(), "Actual route " + path);
    }
    const templates = page.locator("#templates");
    const demoHrefs = await templates.locator('a[href^="/demo/"]').evaluateAll(links =>
      [...new Set(links.map(link => new URL(link.href).pathname))].sort());
    assert.deepEqual(demoHrefs, [...demoPaths].sort(), "Show the three selectable invitation examples");
    if (width === 1440 && mode === "reduce") {
      for (const path of demoPaths) {
        const response = await page.request.get(path, { maxRedirects: 0 });
        assert.equal(response.status(), 200, "Template demo is an actual page: " + path);
      }
    }

    const consent = page.locator(".cookie-banner button").first();
    if (await consent.isVisible()) await consent.click();
    const hasGl = await gpuAvailable(page);
    if (mode === "no-webgl") assert.equal(hasGl, false, "Test must actually disable WebGL");
    if (mode === "reduce" && process.env.VOWLY_REQUIRE_WEBGL === "1") {
      assert.ok(hasGl, "Reduced-motion mode must be tested with graphics available");
    }
    let motion;
    if (mode === "gpu" && hasGl) {
      await envelope.waitFor();
      assert.ok(await envelope.evaluate(button => button.getBoundingClientRect().width >= 40 &&
        button.getBoundingClientRect().height >= 40), "Envelope has a comfortable touch target");
      if (width <= 390) await envelope.tap();
      else await envelope.click();
      assert.equal(await envelope.getAttribute("aria-pressed"), "true");
      await envelope.press("Space");
      assert.equal(await envelope.getAttribute("aria-pressed"), "false");
      motion = await assertStageMotion(page, stage);
    } else {
      await still.waitFor();
      await page.waitForFunction(() => document.querySelector("[data-cinema-stage]")?.dataset.cinemaState === "static");
      assert.equal(await stage.locator("canvas").count(), 0, "Use only the static scene when GPU isn't allowed");
    }

    // The browser should carry meaningful chapter URLs and keep its ordinary
    // history semantics rather than routing from hidden synthetic buttons.
    await goToNativeAnchor(page, "templates");
    const previousY = await goToNativeAnchor(page, "faq");
    const faq = page.locator("#faq details").first();
    await faq.locator("summary").click();
    assert.ok(await faq.evaluate(node => node.open), "FAQ works without the animation");
    await page.goBack();
    await page.waitForURL(url => url.pathname === "/" && url.hash === "#templates");
    await page.waitForFunction(y => {
      const box = document.getElementById("templates")?.getBoundingClientRect();
      return Math.abs(scrollY - y) < 8 || Boolean(box && box.bottom > 0 && box.top < innerHeight);
    }, previousY);
    await page.goto("/#how");
    await assertVisibleChapter(page, "how");
    const dimensions = await landing.evaluate(async root => {
      await document.fonts.ready;
      const key = root.querySelectorAll('a[href="/create"], a[href="/dashboard"], button[data-cinema-envelope]');
      const clipped = [...key].filter(node => {
        if (!node.getClientRects().length) return false;
        const bounds = node.getBoundingClientRect();
        return bounds.left < -1 || bounds.right > innerWidth + 1;
      }).map(node => node.textContent?.trim());
      return { vw: innerWidth, scroll: document.documentElement.scrollWidth, clipped };
    });
    assert.ok(dimensions.scroll <= dimensions.vw, "Page overflows at " + width + "px: " + dimensions.scroll);
    assert.deepEqual(dimensions.clipped, [], "Important controls must stay within the viewport horizontally");
    assert.deepEqual(unsafeRequests, [], "Landing must not send data to outside services or mutate the server");
    assert.deepEqual(errors, [], "Unexpected runtime/console errors");
    console.log("PASS cinematic " + mode + " " + width + "px", motion ?? (mode === "gpu" ? "software GL unavailable; static fallback" : "static"));
    if (process.env.VOWLY_SCREEN_DIR) {
      await mkdir(process.env.VOWLY_SCREEN_DIR, { recursive: true });
      const shot = async scene => page.screenshot({
        path: join(process.env.VOWLY_SCREEN_DIR, "cinematic-" + mode + "-" + width + "-" + scene + ".jpg"),
        quality: 85, timeout: 25000, scale: "css",
      });
      await shot("cover");
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await shot("hero");
    }
    return Boolean(motion);
  } finally { await page.close(); }
}

let verifiedMotion = false;
for (const mode of ["gpu", "reduce", "no-webgl"]) {
  const args = mode === "no-webgl" ? ["--disable-webgl", "--disable-gpu"]
    : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args: [...baseArgs, ...args] });
  try {
    for (const viewport of mode === "no-webgl" ? [dimensions[1]] : dimensions) {
      verifiedMotion = await checkLanding(browser, viewport, mode) || verifiedMotion;
    }
  } finally { await browser.close(); }
}
if (process.env.VOWLY_REQUIRE_WEBGL === "1") assert.ok(verifiedMotion, "At least one SwiftShader run must exercise visible scroll motion");
console.log("PASS cinematic landing: working navigation, viewport matrix, reduced motion and WebGL-disabled fallback");
