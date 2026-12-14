// Local only: uses fictional names and an isolated PostgreSQL database.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)
  && origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Only run against a disposable loopback database");
const editions = { FOLK: "red-window", FOLK_BLOOM: "lacquer-roses", FOLK_FROST: "silver-frost", FOLK_LINEN: "linen-vow" };
const guest = { name: "Анастасия Петрова", isCouple: true, partnerName: "Константин Александров" };
const screens = [{ width: 320, height: 640 }, { width: 390, height: 844 }, { width: 1440, height: 900 }];
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined,
  args: ["--disable-gpu", "--disable-dev-shm-usage"] });
const errors = [];

async function page(owner = false) {
  const view = await browser.newPage({ baseURL: origin.origin, viewport: screens[0], reducedMotion: "reduce" });
  await view.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  await view.route("**/*", route => {
    const url = new URL(route.request().url());
    const permitted = route.request().method() === "GET" || (owner && url.pathname.startsWith("/api/wedding-sites"));
    return url.origin === origin.origin && permitted ? route.continue() : route.abort();
  });
  view.on("pageerror", e => errors.push(e.message));
  return view;
}

async function fixture(theme, templateStyle) {
  const owner = await page(true);
  await owner.goto("/create?theme=" + templateStyle);
  const api = async (path, method, data) => {
    const response = await owner.evaluate(async args => {
      const res = await fetch(args.path, {
        method: args.method, redirect: "error", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(args.data),
      });
      return { status: res.status, data: await res.json() };
    }, { path, method, data });
    assert.ok(response.status < 300, method + " " + path + ": " + response.status);
    return response.data;
  };
  const draft = await api("/api/wedding-sites", "POST", {
    partnerOneName: "Екатерина", partnerTwoName: "Александр", ceremonyTime: "16:00",
    weddingDate: (new Date().getFullYear() + 2) + "-07-14", theme, templateStyle,
    modules: ["RSVP", "COUNTDOWN"], personalLinks: true, acceptedTerms: true,
  });
  const path = "/api/wedding-sites/" + draft.id;
  const content = await api(path, "GET");
  const { draftVersion } = await api(path + "/content", "PATCH", {
    ...content, designThemeId: null, decorativeAssetId: null,
    heroImageDesktop: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jC1sAAAAASUVORK5CYII=",
  });
  await api(path, "PATCH", { status: "PUBLISHED", draftVersion });
  const recipient = (await api(path + "/guests", "POST", guest)).guest;
  assert.ok(recipient.magicToken);
  if (theme === "FOLK") {
    await owner.goto("/builder/" + draft.id + "?tab=design");
    await owner.locator('[data-vowly-studio="ready"]').waitFor();
    await owner.locator('[data-studio-tab="design"]').click();
    const mini = owner.locator('[data-editor-theme="red-window"] [data-invitation-cover="red-window"]');
    await mini.scrollIntoViewIfNeeded();
    const padding = await mini.evaluate(async el => {
      await document.fonts.ready;
      const frame = el.getBoundingClientRect();
      return Math.min(el.firstElementChild.getBoundingClientRect().top - frame.top,
        frame.bottom - el.querySelector("time").getBoundingClientRect().bottom);
    });
    if (padding < 4) errors.push("red-window: miniature date touches its frame at 320px");
  }
  await owner.close();
  return "/wedding/" + draft.slug + "?guest=" + encodeURIComponent(recipient.magicToken);
}

async function check(view, theme, slug, named) {
  await view.locator('[data-invitation-ready="true"]').waitFor();
  const section = view.locator('[data-invitation-theme="' + theme + '"] [data-vowly-block="WELCOME"]');
  const label = section.locator(":scope > div:first-child > span");
  if (named) assert.equal(await label.textContent(), guest.name + " & " + guest.partnerName);
  else assert.equal(await label.count(), 0, "duplicate anonymous salutation");
  for (const viewport of screens) {
    await view.setViewportSize(viewport);
    await section.scrollIntoViewIfNeeded();
    const misses = await section.evaluate(async el => {
      await document.fonts.ready;
      const copy = el.firstElementChild;
      const column = copy.getBoundingClientRect();
      const date = el.querySelector("[data-invitation-date]").getBoundingClientRect();
      const mid = column.left + column.width / 2;
      const failures = [];
      // A centered box can still contain left-aligned text. Measure each rendered line.
      for (const node of copy.querySelectorAll(":scope > :is(h2, span)")) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const lines = [...range.getClientRects()].filter(line => line.width > 0);
        if (!lines.length || lines.some(line => Math.abs(line.left + line.width / 2 - mid) > 2 ||
          line.left < column.left - 2 || line.right > column.right + 2)) failures.push(node.tagName);
      }
      if (!copy.querySelector("h2")?.textContent.trim()) failures.push("missing heading");
      if (innerWidth > 1000 ? date.left <= column.right : date.top < column.bottom - 1) failures.push("calendar");
      if (document.documentElement.scrollWidth > innerWidth + 1) failures.push("overflow");
      if (el.closest('[data-invitation-theme="FOLK"]')) {
        const p = copy.querySelector("p");
        const drop = getComputedStyle(p, "::first-letter");
        if (drop.cssFloat !== "left" || !["left", "start"].includes(getComputedStyle(p).textAlign)) failures.push("drop cap");
      }
      return failures;
    });
    const name = [slug, viewport.width, named ? "personal" : "demo"].join("-");
    if (misses.length) errors.push(name + ": " + misses.join(", "));
    if (shots) await section.screenshot({ path: join(shots, name + "-welcome.png") });
  }
}

try {
  for (const [theme, slug] of Object.entries(editions)) {
    const url = await fixture(theme, slug);
    const visitor = await page();
    await visitor.goto("/demo/" + slug);
    await check(visitor, theme, slug, false);
    await visitor.goto(url);
    await check(visitor, theme, slug, true);
    await visitor.close();
  }
  assert.deepEqual(errors, []);
  console.log("PASS folk welcome: four demos and personal guest links at 320, 390 and 1440, calendar split, drop cap, compact frame");
} finally {
  await browser.close();
}
