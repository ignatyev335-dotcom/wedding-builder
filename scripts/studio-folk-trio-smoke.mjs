// Local integration test. Creates synthetic invitations only in a disposable database.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const target = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(target.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname)
  && target.href === target.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Only run against a disposable loopback database");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });

const editions = [
  { slug: "lacquer-roses", code: "FOLK_BLOOM", names: ["Пелагея", "Артём"], calendar: "CARVED", clock: "DIAL", day: "2027-08-21" },
  { slug: "silver-frost", code: "FOLK_FROST", names: ["Таисия", "Михаил"], calendar: "ORBIT", clock: "CRYSTAL", day: "2027-02-20" },
  { slug: "linen-vow", code: "FOLK_LINEN", names: ["Лада", "Глеб"], calendar: "STRIP", clock: "MINIMAL", day: "2027-07-17" },
];
const screens = [{ width: 320, height: 640 }, { width: 390, height: 844 }, { width: 1440, height: 900 }];
const date = new Date().getFullYear() + 2 + "-08-16";
const names = ["Екатерина", "Александр"];
const mix = { coverFont: "MARCK", coverLayout: "TOP", calendarStyle: "TICKET", timerStyle: "FLIP" };
const errors = [];
const digest = value => createHash("sha256").update(value).digest("hex");
const hero = (page, slug) => page.locator('[data-invitation-cover="' + slug + '"]');
const article = (page, code) => page.locator('[data-invitation-theme="' + code + '"]');
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({
  executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined,
  args: ["--disable-gpu", "--renderer-process-limit=3", "--disable-dev-shm-usage"],
});

async function freshPage(viewport, owner = false) {
  // A new context for each page: never carry an owner's session into a guest check.
  const page = await browser.newPage({
    baseURL: target.origin, locale: "ru-RU", viewport, hasTouch: viewport.width < 768,
    reducedMotion: "reduce", serviceWorkers: "block",
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== target.origin) return route.abort();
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
  const clipped = await page.evaluate(async () => {
    await document.fonts.ready;
    const w = document.documentElement.clientWidth;
    const errors = [];
    if (Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > w + 1) errors.push("page");
    for (const el of document.querySelectorAll(
      "[data-invitation-cover] h1, [data-invitation-cover] time, [data-cover-venue], [data-vowly-block] h2, " +
      "[data-vowly-block=TIMELINE] :is(time,p), [data-calendar-style], [data-countdown-style]")) {
      const r = el.getBoundingClientRect();
      const range = document.createRange();
      // Measure glyphs, not decorative markers or the calendar's visually
      // hidden, screen-reader-only date (checked separately below).
      const widget = el.matches("[data-calendar-style], [data-countdown-style]");
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let outside = widget && el.scrollWidth > el.clientWidth + 2;
      while (!outside && walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent.trim()) continue;
        let clipped = false;
        for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
          const css = getComputedStyle(ancestor);
          if (css.clipPath === "inset(50%)" || css.clip === "rect(0px, 0px, 0px, 0px)") {
            clipped = true;
            break;
          }
          if (ancestor === el) break;
        }
        if (clipped) continue;
        range.selectNodeContents(node);
        outside = [...range.getClientRects()].some(b => b.width && (b.left < -2 || b.right > w + 2));
      }
      if (r.width && (r.left < -1 || r.right > w + 1 || outside)) {
        errors.push(el.tagName + " " + el.innerText.slice(0, 40));
      }
    }
    return errors;
  });
  assert.deepEqual(clipped, [], label + ": clipped text or horizontal overflow");
  assert.ok(await page.locator("audio").evaluateAll(nodes => nodes.every(node => !node.autoplay && node.paused)));
}

async function checkCover(page, { slug, code }, expectedNames, own) {
  await page.locator('[data-invitation-ready="true"]').waitFor();
  await article(page, code).waitFor();
  const cover = hero(page, slug);
  const title = cover.getByRole("heading", { level: 1 });
  assert.equal(await title.count(), 1, slug + ": one accessible pair name");
  const text = await title.innerText();
  for (const name of expectedNames) assert.ok(text.toLowerCase().includes(name.toLowerCase()), slug + ": missing " + name);
  const state = await cover.evaluate(async (el, source) => {
    await document.fonts.ready;
    const photo = el.querySelector("picture[data-cover-portrait=true] img");
    await photo.decode();
    const r = photo.getBoundingClientRect();
    const panel = el.querySelector("[data-photo-content]").getBoundingClientRect();
    const outer = el.getBoundingClientRect();
    const css = getComputedStyle(photo);
    // A selected crop is safe only when the entire marked rectangle fits the rendered pane.
    const focus = source?.focus;
    const scale = Math.max(r.width / photo.naturalWidth, r.height / photo.naturalHeight);
    const [px, py] = css.objectPosition.split(" ").map(p => parseFloat(p) / 100);
    const safe = (size, frame, start, extent, position) => {
      const offset = (size - frame) * position;
      return size * start - offset >= -1 && size * (start + extent) - offset <= frame + 1;
    };
    return {
      fit: css.objectFit, font: getComputedStyle(el.querySelector("h1")).fontFamily,
      safe: css.objectFit === "contain" || (css.objectFit === "cover" && focus &&
        safe(photo.naturalWidth * scale, r.width, focus.x, focus.width, px) &&
        safe(photo.naturalHeight * scale, r.height, focus.y, focus.height, py)),
      visible: photo.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      fullWidth: Math.abs(outer.width - innerWidth) <= 1 && Math.abs(outer.left) <= 1,
      separate: r.top >= panel.bottom - 1 || r.bottom <= panel.top + 1 ||
        r.right <= panel.left + 1 || r.left >= panel.right - 1,
      width: r.width, fraction: r.width * r.height / (outer.width * outer.height),
      top: panel.bottom <= r.top + 1, layout: el.dataset.coverLayout,
      own: photo.currentSrc.startsWith("data:image/"), matches: photo.currentSrc === source?.src,
      landscape: photo.naturalWidth > photo.naturalHeight,
      path: photo.currentSrc.startsWith("data:") ? null : new URL(photo.currentSrc).pathname,
      description: Boolean(photo.alt?.trim()),
    };
  }, own?.[page.viewportSize().width < 768 ? "mobile" : "cover"]);
  const width = page.viewportSize().width;
  const label = slug + " " + width + "px: " + JSON.stringify(state);
  assert.ok(state.fullWidth && state.separate && state.fraction > .35 && state.visible && state.description, label);
  if (width < 768) assert.ok(Math.abs(state.width - width) <= 1, label);
  assert.equal(state.own, Boolean(own), label);
  if (own) {
    assert.ok(state.matches, label + ": changed image after publishing");
    assert.ok(state.safe, label + ": marked faces cropped");
    assert.equal(state.landscape, width >= 768, label);
    assert.equal(state.layout, mix.coverLayout, label);
    if (width < 768) assert.ok(state.top, label);
    assert.match(state.font, /Vowly Mix Marck Script/);
  } else {
    assert.equal(state.fit, "cover", label);
    assert.equal(state.path, "/vowly/" + code.toLowerCase().replace("_", "-") + "/portrait.webp");
  }
  await fit(page, label);
  if (shots) await page.screenshot({ path: join(shots, slug + "-" + width + (own ? "-guest" : "") + ".jpg") });
  if (code === "FOLK_FROST") {
    assert.equal(await cover.getByRole("button", { name: "Растопить иней" }).getAttribute("aria-expanded"), "false");
  }
  for (const button of await cover.getByRole("button").all()) {
    const rect = await button.boundingBox();
    assert.ok(rect && rect.width >= 44 && rect.height >= 44 && rect.y >= 0 &&
      rect.y + rect.height <= page.viewportSize().height + 1, label + ": opening control");
    await button.focus();
    await page.keyboard.press("Enter");
    assert.equal(await button.getAttribute("aria-expanded"), "true", label + ": keyboard open");
  }
  return state.path;
}

async function checkDate(root, day, calendar, clock) {
  const card = root.locator("[data-invitation-date]");
  assert.equal(await card.getAttribute("data-calendar-style"), calendar);
  assert.equal(await root.locator("[data-countdown-style]").getAttribute("data-countdown-style"), clock);
  assert.equal(await card.locator("[data-selected-day]").getAttribute("data-selected-day"), day);
  const spoken = card.locator(":scope > time[datetime='" + day + "']");
  assert.equal(await spoken.count(), 1, "calendar must also have one semantic date");
  assert.match(await spoken.textContent(), /^Дата свадьбы: .+\d{4}/);
  assert.ok(await spoken.evaluate(node => !node.closest('[aria-hidden="true"]') &&
    node.checkVisibility({ visibilityProperty: true })), "date hidden from assistive technology");
}

async function demo(page, edition) {
  const { code, slug, calendar, clock } = edition;
  const response = await page.goto("/demo/" + slug);
  assert.equal(response.status(), 200, slug);
  const path = await checkCover(page, edition, edition.names);
  const root = article(page, code);
  const art = hero(page, slug);
  const portrait = await page.request.get(path, { maxRedirects: 0 });
  assert.equal(portrait.status(), 200);
  const design = await art.screenshot({
    animations: "disabled",
    // The title, photo and timestamp must not be the only visual differences.
    style: "picture[data-cover-portrait] { visibility:hidden!important } * { -webkit-text-fill-color:transparent!important; text-shadow:none!important }",
  });
  const ornaments = await root.locator("[data-emblem]").evaluateAll(nodes => nodes.map(n => ({
    name: n.dataset.emblem, visible: Boolean(n.getBoundingClientRect().width),
    drawing: [...n.querySelectorAll("path")].map(path => path.getAttribute("d")).join(" "),
  })));
  for (const chapter of ["WELCOME", "COUNTDOWN", "TIMELINE", "MAP", "DRESS_CODE", "RSVP"]) {
    assert.ok(ornaments.some(o => o.name === chapter && o.visible && o.drawing), slug + ": missing " + chapter);
  }
  await checkDate(root, edition.day, calendar, clock);
  const programme = root.locator('[data-vowly-block="TIMELINE"]');
  assert.ok(await programme.locator("time").count() >= 3, slug + ": missing programme");
  assert.equal(await programme.locator("h2").innerText().then(s => s.toLowerCase()), "программа дня");
  if (shots) await programme.screenshot({ path: join(shots, slug + "-" + page.viewportSize().width + "-schedule.jpg") });
  // The generic seven-pixel diamond is rotated 45°. A full-width folk seam
  // must not inherit that rotation and cross the programme heading.
  assert.ok(await programme.evaluate(el => {
    const seam = getComputedStyle(el, "::before");
    return parseFloat(seam.width) >= el.clientWidth * .95 &&
      (seam.transform === "none" || Math.abs(new DOMMatrixReadOnly(seam.transform).b) < .001);
  }), slug + ": programme border missing or running diagonally through the title");
  const targets = root.locator('[data-location-actions] :is(a,button), [data-vowly-block="RSVP"] > button');
  assert.ok(await targets.count() >= 3, slug + ": incomplete map/RSVP controls");
  for (const control of await targets.all()) {
    const box = await control.boundingBox();
    assert.ok(box && box.width >= 44 && box.height >= 44, slug + ": small tap target " + await control.innerText());
  }
  await root.locator('[data-vowly-block="RSVP"] > button').click();
  await root.locator(".rsvp-questionnaire").waitFor();
  await fit(page, slug + " RSVP");
  return { portrait: digest(await portrait.body()), design: digest(design),
    programme: digest(ornaments.find(o => o.name === "TIMELINE").drawing),
    venue: digest(ornaments.find(o => o.name === "MAP").drawing) };
}

async function photo(page, mobile) {
  const png = await page.evaluate(phone => {
    const c = document.createElement("canvas");
    Object.assign(c, phone ? { width: 800, height: 1200 } : { width: 1600, height: 900 });
    const ctx = c.getContext("2d");
    ctx.fillStyle = phone ? "#553546" : "#244558";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#ffdeb1";
    for (const x of [.33, .64]) {
      ctx.beginPath();
      ctx.arc(x * c.width, .34 * c.height, 72, 0, 2 * Math.PI);
      ctx.fill();
    }
    return c.toDataURL("image/png").split(",")[1];
  }, mobile);
  return { name: "fixture.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") };
}

async function publish(edition) {
  const { slug, code } = edition;
  const page = await freshPage(screens[1], true);
  await page.goto("/create?theme=" + slug);
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.locator('[name="partnerOneName"]').fill(names[0]);
  await page.locator('[name="partnerTwoName"]').fill(names[1]);
  await page.locator('[name="weddingDate"]').fill(date);
  await page.locator('[name="acceptedTerms"]').check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  const api = "/api/wedding-sites/" + new URL(page.url()).pathname.split("/").pop();
  const tab = name => page.locator('[data-studio-tab="' + name + '"]').click();
  const design = area => page.locator('[data-design-tab="' + area + '"]').click();
  async function patch(action, status = 200, suffix = "/content") {
    const saved = page.waitForResponse(r => r.request().method() === "PATCH" && new URL(r.url()).pathname === api + suffix);
    await action();
    const res = await saved;
    assert.equal(res.status(), status, slug + ": saving " + suffix);
    if (suffix) await page.locator('[data-save-state="saved"]').waitFor({ state: "attached" });
    return res;
  }
  const go = () => page.getByRole("button", { name: "Опубликовать приглашение", exact: true }).click();
  await tab("publish");
  const blocked = await patch(go, 422, "");
  assert.equal((await blocked.json()).code, "PHOTO_REQUIRED");
  await page.getByTestId("publish-add-photo").click();
  assert.equal(await page.getByTestId("cover-photo-preview").count(), 0, slug + ": stock image in fresh draft");
  const sources = {};
  for (const mobile of [false, true]) {
    const key = mobile ? "mobile" : "cover";
    const file = await photo(page, mobile);
    await patch(() => page.getByTestId(key + "-photo-input").setInputFiles(file));
    await page.locator('[data-testid="studio-media"][aria-busy="false"]').waitFor();
    const src = await page.getByTestId(key + "-photo-preview").locator("img").getAttribute("src");
    const surface = page.getByTestId("cover-focus-surface");
    await surface.locator("img").evaluate(img => img.decode());
    const saved = await patch(() => surface.press(mobile ? "ArrowUp" : "ArrowRight"));
    const field = mobile ? "coverFocusMobile" : "coverFocusDesktop";
    const focus = saved.request().postDataJSON()[field];
    assert.ok(focus?.width > .5, "missing " + field);
    sources[key] = { src, focus };
  }
  await design("templates");
  await page.setViewportSize(screens[0]);
  await page.locator('[data-photo-filter="folk"]').click();
  const options = page.locator("[data-editor-theme]");
  assert.deepEqual((await options.evaluateAll(nodes => nodes.map(el => el.dataset.editorTheme))).sort(),
    ["red-window", ...editions.map(e => e.slug)].sort());
  const filters = page.getByRole("group", { name: "Фильтры шаблонов" });
  assert.ok(await filters.evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
    [...el.querySelectorAll("button")].every(button => button.getBoundingClientRect().right <= innerWidth + 1)),
  "editor filters overflow 320px");
  if (shots && code === "FOLK_BLOOM") {
    await filters.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(shots, "folk-studio-320.jpg") });
  }
  await page.setViewportSize(screens[1]);
  for (const [k, value] of Object.entries(mix)) {
    await design(k.startsWith("cover") ? "cover" : "date");
    const picker = page.locator('details[data-mixer="' + k + '"]');
    if (!await picker.evaluate(node => node.open)) await picker.locator("summary").click();
    const choice = picker.locator('label[data-option="' + value + '"]');
    if (!await choice.locator("input").isChecked()) await patch(() => choice.click());
  }
  await design("templates");
  for (const theme of ["red-window", slug]) {
    await patch(() => page.locator('[data-editor-theme="' + theme + '"]').click());
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('[data-editor-theme="' + slug + '"][aria-pressed="true"]').waitFor();
  for (const [k, value] of Object.entries(mix)) {
    await design(k.startsWith("cover") ? "cover" : "date");
    assert.ok(await page.locator('details[data-mixer="' + k + '"] input[value="' + value + '"]').isChecked(), k + " lost");
  }
  await tab("publish");
  const published = await patch(go, 200, "");
  const result = await published.json();
  assert.equal(result.status, "PUBLISHED");
  assert.match(result.slug, /^[a-z\d_-]+$/i);
  // Next normalizes the host of request.url to localhost in development.
  // Open the link actually shown to the couple, without changing its host.
  const url = await page.locator(".publish-result > a").first().getAttribute("href");
  assert.equal(url, target.origin + "/wedding/" + result.slug);
  await page.close();

  for (const viewport of screens) {
    const guest = await freshPage(viewport);
    await guest.goto(url);
    await checkCover(guest, edition, names, sources);
    const root = article(guest, code);
    await checkDate(root, date, mix.calendarStyle, mix.timerStyle);
    await guest.close();
  }
}

try {
  for (const viewport of screens) {
    const page = await freshPage(viewport);
    const visuals = [];
    for (const edition of editions) visuals.push(await demo(page, edition));
    for (const key of Object.keys(visuals[0])) {
      assert.equal(new Set(visuals.map(v => v[key])).size, editions.length, "Duplicate " + key);
    }
    await page.close();
    console.log("PASS folk demos", viewport.width, "unique portraits, independent covers and ornaments, schedule, map controls, RSVP");
  }
  for (const edition of editions) {
    await publish(edition);
    console.log("PASS", edition.slug, "anonymous draft, required photo, mixed styles, template change, reload, guest at 320/390/1440");
  }
  assert.deepEqual(errors, [], "runtime or network errors");
} finally {
  await browser.close();
}
