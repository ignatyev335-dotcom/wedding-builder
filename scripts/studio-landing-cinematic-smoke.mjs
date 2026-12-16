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
const chapterIds = ["opening", "how", "templates", "features", "after"];
const anchors = [...chapterIds, "faq"];
const demoPaths = ["/demo/in-frame", "/demo/red-window", "/demo/minimal-whisper", "/demo/villa-toscana"];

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

async function chapterGesture(page, width, height, direction, inertia = false) {
  if (width > 390) {
    const x = Math.round(width * .86), y = Math.round(height * .55);
    await page.mouse.move(x, y);
    if (!inertia) {
      await page.mouse.wheel(0, 120 * direction);
      return;
    }
    // A real wheel sequence with hardware-like event timestamps. Do not let
    // renderer response time turn each falling delta into a separate gesture.
    const mouse = await page.context().newCDPSession(page);
    const started = Date.now();
    const packets = [];
    try {
      for (const [i, delta] of [120, 100, 65, 36, 16].entries()) {
        if (i) await page.waitForTimeout(20);
        packets.push(mouse.send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y,
          deltaX: 0, deltaY: delta * direction, timestamp: (started + i * 20) / 1000 }));
      }
      await Promise.all(packets);
    } finally { await mouse.detach(); }
    return;
  }
  // Send real browser touch events to get the same compositor scrolling and
  // momentum as a finger flick. Never substitute scrollTo for this regression.
  const touch = await page.context().newCDPSession(page);
  try {
    const x = Math.round(width * .87);
    const start = Math.round(height * (direction > 0 ? .79 : .19));
    const distance = Math.round(height * .60) * direction;
    const started = Date.now();
    const packets = [touch.send("Input.dispatchTouchEvent", {
      type: "touchStart", touchPoints: [{ x, y: start, id: 0 }], timestamp: started / 1000,
    })];
    for (let i = 1; i <= 6; i++) {
      await page.waitForTimeout(17); // Timing is part of the gesture, not a page readiness check.
      packets.push(touch.send("Input.dispatchTouchEvent", {
        type: "touchMove", touchPoints: [{ x, y: start - Math.round(distance * i / 6), id: 0 }],
        timestamp: (started + i * 17) / 1000,
      }));
    }
    const finish = touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd", touchPoints: [], timestamp: (started + 7 * 17) / 1000,
    });
    await Promise.all([...packets, finish]);
  } finally { await touch.detach(); }
}

async function assertStageMotion(page, stage, width, height) {
  await stage.locator("canvas").waitFor();
  await page.waitForFunction(() => {
    const data = document.querySelector("[data-cinema-stage]")?.dataset;
    return data?.cinemaState === "ready" && data.cinemaPlaying === "false";
  });
  const sequence = [0];
  const moves = [
    { from: 0, to: 1, input: "forward" },
    { from: 1, to: 2, input: "forward" },
    { from: 2, to: 1, input: "reverse" },
    { from: 1, to: 3, input: "anchor" },
    { from: 3, to: 4, input: "forward" },
  ];
  for (const { from, to, input } of moves) {
    await stage.evaluate(node => {
      const timeline = [];
      const read = () => timeline.push({
        chapter: Number(node.dataset.cinemaChapter),
        progress: Number(node.dataset.cinemaProgress),
        playing: node.dataset.cinemaPlaying === "true",
        y: window.scrollY,
      });
      const watcher = new MutationObserver(read);
      watcher.observe(node, { attributes: true, attributeFilter: ["data-cinema-chapter", "data-cinema-progress", "data-cinema-playing"] });
      window.__vowlyChapterSmoke = { timeline, watcher };
      read();
    });
    if (input === "anchor") await goToNativeAnchor(page, chapterIds[to]);
    else await chapterGesture(page, width, height, input === "forward" ? 1 : -1, from === 1 && to === 2);
    try {
      await page.waitForFunction(({ to, id }) => {
        const node = document.querySelector("[data-cinema-stage]");
        const chapter = document.getElementById(id);
        const data = node?.dataset;
        return chapter && Math.abs(chapter.getBoundingClientRect().top) <= 3 &&
          data?.cinemaChapter === String(to) && data.cinemaPlaying === "false" &&
          Math.abs(Number(data.cinemaProgress) - to / 4) <= .002;
      }, { to, id: chapterIds[to] }, { timeout: 5000 });
    } catch (error) {
      const diagnostic = await stage.evaluate(node => ({
        chapter: node.dataset.cinemaChapter, progress: node.dataset.cinemaProgress, y: scrollY,
        steps: Array.from(document.querySelectorAll("[data-cinema-step]"), section => [section.id, section.getBoundingClientRect().top]),
      }));
      throw new Error(width + "px " + input + " should reach exactly " + from + "→" + to + ": " + JSON.stringify(diagnostic), { cause: error });
    }

    const frame = await stage.evaluate(node => {
      const landing = node.closest('[data-landing-edition="cinematic"]');
      const header = landing.querySelector("header");
      const canvas = node.querySelector("canvas");
      const reel = landing.querySelector("[data-cinema-reel]");
      const current = reel?.querySelector('[aria-current="location"]');
      const { timeline, watcher } = window.__vowlyChapterSmoke;
      watcher.disconnect();
      delete window.__vowlyChapterSmoke;
      return {
        y: window.scrollY, timeline,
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
    if (input !== "anchor") {
      assert.ok(frame.timeline.every(item => item.chapter === from || item.chapter === to),
        "One " + input + " gesture must not visit an extra chapter");
    }
    const low = Math.min(from, to) / 4, high = Math.max(from, to) / 4;
    assert.ok(frame.timeline.some(item => item.chapter === to && item.playing && item.progress > low + .006 &&
      item.progress < high - .006 && Math.abs(item.y - frame.y) <= 3),
    "Autoplay must show a real intermediate frame at the already settled scroll position: " + input + " " + from + "→" + to);
    assert.ok([frame.stageTop, frame.mastTop, frame.canvasTop].every(n => Math.abs(n) <= 2),
      "Header and stage must stay pinned while chapter " + to + " plays");
    assert.ok(frame.canvasHeight >= frame.screenHeight * 0.92, "The scene must cover the screen");
    assert.equal(frame.reelChapter, to, "Reel shows the chosen chapter");
    assert.ok(Math.abs(frame.reelProgress / 100 - frame.progress) < 0.002, "Reel describes autonomous progress");
    sequence.push(to);
  }
  if (width > 390) {
    await chapterGesture(page, width, height, 1);
    await page.waitForFunction(() => {
      const faq = document.getElementById("faq")?.getBoundingClientRect();
      return faq && faq.top >= -3 && faq.top < 120;
    });
  }
  return sequence;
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
    const html = await response.text();
    assert.ok(html.includes('data-landing-edition="cinematic"'), "Homepage has cinematic HTML without a client render");
    assert.ok(html.includes('data-cinema-navigation="chapters"'), "Landing should declare its native whole-screen chapter navigation in SSR");
    const landing = page.locator('[data-landing-edition="cinematic"]');
    assert.equal(await landing.count(), 1, "Homepage should server-render the cinematic edition");
    await landing.getByRole("heading", { level: 1 }).waitFor();
    const stage = landing.locator("[data-cinema-stage]");
    const story = landing.locator("[data-cinema-story]");
    assert.equal(await landing.getAttribute("data-cinema-art-direction"), "atelier");
    assert.equal(await story.locator("[data-cinema-chapter-name]").count(), 5);
    assert.deepEqual(await story.locator("[data-cinema-step]").evaluateAll(nodes => nodes.map(node => node.id)), chapterIds);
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
    assert.deepEqual(demoHrefs, [...demoPaths].sort(), "Show the four selectable invitation examples");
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
      motion = await assertStageMotion(page, stage, width, height);
    } else {
      await still.waitFor();
      if (mode === "reduce") assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType), "none",
        "Reduced motion also disables whole-screen snapping");
      await page.waitForFunction(() => document.querySelector("[data-cinema-stage]")?.dataset.cinemaState === "static");
      assert.equal(await stage.locator("canvas").count(), 0, "Use only the static scene when GPU isn't allowed");
      if (mode === "no-webgl" && width > 390) {
        await chapterGesture(page, width, height, 1);
        await page.waitForFunction(() => Math.abs(document.getElementById("how")?.getBoundingClientRect().top) <= 3);
      }
    }

    // The browser should carry meaningful chapter URLs and keep its ordinary
    // history semantics rather than routing from hidden synthetic buttons.
    await goToNativeAnchor(page, "templates");
    const previousY = await goToNativeAnchor(page, "faq");
    const faq = page.locator("#faq details").first();
    await faq.locator("summary").click();
    assert.ok(await faq.evaluate(node => node.open), "FAQ works without the animation");
    if (width > 390) {
      const before = await page.evaluate(() => {
        window.__faqScrollEnd = false;
        document.addEventListener("scrollend", () => { window.__faqScrollEnd = true; }, { once: true });
        return scrollY;
      });
      await chapterGesture(page, width, height, 1);
      await page.waitForFunction(before => window.__faqScrollEnd && Math.abs(scrollY - before - 120) <= 10, before);
    }
    await faq.locator("summary").focus();
    await page.keyboard.press("Tab");
    assert.equal(await faq.locator("summary").evaluate(node => document.activeElement === node), false,
      "Keyboard focus can move past the FAQ accordion and out of the story");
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
    for (const viewport of mode === "no-webgl" ? [dimensions[1], dimensions[2]] : dimensions) {
      verifiedMotion = await checkLanding(browser, viewport, mode) || verifiedMotion;
    }
  } finally { await browser.close(); }
}
if (process.env.VOWLY_REQUIRE_WEBGL === "1") assert.ok(verifiedMotion, "At least one SwiftShader run must exercise visible scroll motion");
console.log("PASS cinematic landing: one-gesture chapters, autonomous transition, native anchors and static fallbacks");
