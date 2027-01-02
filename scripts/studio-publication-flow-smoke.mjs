import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

// Only run against a throwaway, migrated PostgreSQL instance and a local Next server.
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Use a disposable loopback database, never a live site");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [];
const privateTask = "Приём реквизита у служебного входа";
const newText = "Давайте вместе встретим закат у озера! Приходите к шести.";
const tab = (page, name) => page.locator('[data-studio-tab="' + name + '"]');
const pane = page => page.locator('[data-studio-page="publish"]');
const submit = page => pane(page).getByTestId("publication-submit");
const link = page => pane(page).locator(".publish-result > a");
const welcome = page => page.locator('[data-vowly-block="WELCOME"] > div:first-child > p');
const get = (page, path) => page.request.get(path, { maxRedirects: 0 });

// Use Chromium's session: the standalone HTTP client omits Secure cookies on loopback.
async function ownerJson(page, path) {
  const result = await page.evaluate(async url => {
    const response = await fetch(url, { cache: "no-store", redirect: "error" });
    return { status:response.status, cache:response.headers.get("cache-control"), data:await response.json() };
  }, path);
  assert.equal(result.status, 200);
  return result;
}

async function pageAt(width) {
  const context = await browser.newContext({ baseURL: origin.origin, locale: "ru-RU", reducedMotion: "reduce",
    viewport: { width, height: 844 }, hasTouch: width < 880, serviceWorkers: "block" });
  context.setDefaultTimeout(15000);
  context.on("weberror", error => errors.push(error.error().message));
  await context.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    ? route.continue() : route.abort());
  await context.addInitScript(expectedOrigin => {
    if (location.origin !== expectedOrigin) return;
    localStorage.setItem("parazovet-analytics-v2", "no");
    // Intercept native OS handoffs only. Never alter the user's clipboard or send a message.
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async text => { window.qaCopied = text; },
    } });
    Object.defineProperty(navigator, "share", { value: sessionStorage.getItem("qa-no-share") ? undefined
      : async data => { window.qaShared = data.url; } });
  }, origin.origin);
  return context.newPage();
}

async function create(page, theme = "in-frame", upload = true) {
  await page.goto("/create?theme=" + theme);
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.getByLabel("Имя жениха", { exact: true }).fill("Глеб");
  await page.getByLabel("Имя невесты", { exact: true }).fill("Мила");
  await page.locator('[name="weddingDate"]').fill((new Date().getFullYear() + 2) + "-07-15");
  await page.locator('[name="acceptedTerms"]').check();
  const creation = page.waitForResponse(r => r.url().endsWith("/api/wedding-sites") && r.request().method() === "POST");
  await page.getByTestId("create-invitation").click();
  const response = await creation;
  assert.equal(response.status(), 201);
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  const id = new URL(page.url()).pathname.split("/").at(-1);
  if (upload) {
    await tab(page, "design").click();
    await page.locator("[data-design-tab=cover]").click();
    await page.getByTestId("cover-photo-input").setInputFiles("public/vowly/landing/cover-2027.webp");
    await page.getByText("Обложка сохранена.",{exact:true}).waitFor();
    await page.locator("[data-save-state=saved]").waitFor();
  }
  const api = "/api/wedding-sites/" + id;
  const { data:{slug} } = await ownerJson(page, api);
  assert.ok(slug);
  const path = "/wedding/" + encodeURIComponent(slug);
  return { id, api, path, href: new URL(path, origin).href };
}

async function stage(page, site, expected, coverRequired = false) {
  await pane(page).locator('[data-publication-stage="' + expected + '"]').waitFor();
  const { cache, data:state } = await ownerJson(page, site.api + "/publication-state");
  assert.match(cache, /no-store/);
  const live = ["clean", "dirty"].includes(expected);
  assert.equal(state.status, live ? "PUBLISHED" : expected.toUpperCase());
  assert.equal(state.publicPath, live ? site.path : null);
  assert.equal(state.hasUnpublishedChanges, expected === "dirty");
  assert.equal(state.coverRequired, coverRequired);
  assert.equal(Boolean(state.publishedAt), live);
  assert.equal(await pane(page).getByRole("switch", { name: /подпись/i, includeHidden: true }).count(), 0);
  assert.equal(await pane(page).getByText(/подпись Пара зовёт/i).count(), 0);
  const reviews = pane(page).locator("details");
  assert.equal(await reviews.count(), live ? 1 : 0, "only the optional review can fold");
  if (live) assert.equal(await reviews.locator("summary").innerText(), "Проверить детали приглашения");
  else {
    const row = pane(page).locator("[data-review=HERO]");
    assert.ok(await row.isVisible());
    assert.ok((await submit(page).boundingBox()).y < (await row.boundingBox()).y);
  }
  assert.ok(await pane(page).getByRole("switch",{name:"Закрытая свадьба",exact:true}).isVisible());
  if (live) {
    await link(page).waitFor();
    assert.equal(await link(page).getAttribute("href"), site.href);
    assert.ok(await pane(page).getByTestId("publication-qr").locator("canvas").isVisible(), "QR is visible immediately");
  } else {
    assert.equal(await link(page).count(), 0);
    assert.equal(await pane(page).getByTestId("publication-qr").count(), 0);
    assert.equal(await pane(page).getByTestId("publication-share").count(), 0);
    assert.equal(await pane(page).getByTestId("publication-print").count(), 0);
  }
  if (live) assert.equal(await submit(page).count(), 0, "A live link never asks the owner to publish again");
  else if (coverRequired) assert.ok(!await submit(page).count() || await submit(page).isDisabled());
  else assert.ok(await submit(page).isEnabled(), "Optional details must not block publication");
  return state;
}

async function layout(page, name) {
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await pane(page).evaluate(el => el.scrollWidth <= el.clientWidth + 1
    && document.documentElement.scrollWidth <= innerWidth + 1), name + " overflows horizontally");
  if (shots) await page.screenshot({ path: shots + "/" + name + ".png" });
}

async function preview(owner, site, text) {
  const target = pane(owner).getByTestId("publication-preview");
  const url = new URL(await target.getAttribute("href"), origin);
  assert.equal(url.href, site.href + "?preview=1");
  const popup = owner.context().waitForEvent("page");
  await target.click();
  const draft = await popup;
  try {
    await draft.waitForURL(url.href);
    await draft.locator('main[data-invitation-ready="true"]').waitFor();
    assert.equal(await welcome(draft).textContent(), text);
  } finally { await draft.close(); }
}

async function publish(owner, site) {
  const save = owner.waitForResponse(r => r.url().endsWith(site.api) && r.request().method() === "PATCH");
  await submit(owner).click();
  const response = await save;
  assert.equal(response.status(), 200);
  assert.equal(response.request().postDataJSON().status, "PUBLISHED");
  assert.ok(response.request().postDataJSON().draftVersion, "publish checks the saved draft revision");
  return stage(owner, site, "clean");
}

async function checkGuest(guest, site, text) {
  const response = await guest.goto(site.href);
  assert.equal(response.status(), 200);
  await guest.locator('main[data-invitation-ready="true"]').waitFor();
  assert.equal(await welcome(guest).textContent(), text);
  assert.match(await guest.locator("article[data-edition=duet] footer a").innerText(), /Пара зовёт/);
  assert.ok(!(await response.text()).includes(privateTask), "crew task must not reach guest HTML or hydration data");
}

async function answer(guest) {
  const section = guest.locator('[data-vowly-block="RSVP"]');
  await section.locator(":scope > div > button").click();
  const form = section.locator(".rsvp-questionnaire");
  await form.getByRole("textbox", { name: "Ваше имя" }).fill("Тестовая гостья Олеся");
  await form.getByRole("button", { name: "Не смогу", exact: true }).click();
  const saved = guest.waitForResponse(r => r.request().method() === "POST" && r.url().endsWith("/rsvp"));
  await form.getByRole("button", { name: "Отправить ответ", exact: true }).click();
  assert.equal((await saved).status(), 201);
}

async function checkSharing(owner, site) {
  const panel = pane(owner);
  const qr = panel.getByTestId("publication-qr");
  await qr.locator("canvas").waitFor();
  await panel.getByRole("button", { name: /скопировать ссылку/i }).click();
  assert.equal(await owner.evaluate(() => window.qaCopied), site.href);
  await panel.getByTestId("publication-share").click();
  assert.equal(await owner.evaluate(() => window.qaShared), site.href);
  assert.ok(await qr.locator("canvas").evaluate(el => el.width >= 512 && el.width === el.height));
  const downloading = owner.waitForEvent("download");
  await qr.getByRole("button", { name: /скачать QR/i }).click();
  const download = await downloading;
  assert.match(download.suggestedFilename(), /\.png$/i);
  assert.equal(await download.failure(), null);
  await layout(owner, "qr-390");
  await panel.getByTestId("publication-print").click();
  const card = owner.getByTestId("print-card");
  assert.equal(await card.locator("a").getAttribute("href"), site.href);
  assert.equal(await card.locator("a svg").count(), 1);
  assert.ok(await card.locator("time").last().innerText().then(text => text.includes("15 июля")));
  // Printing must keep the same typesetting, including names fitted in JS.
  const layoutSize = () => card.evaluate(el => [el.offsetWidth, el.offsetHeight]);
  await owner.setViewportSize({ width: 320, height: 568 });
  const printButton = owner.getByRole("button", { name: "Печать или PDF", exact: true });
  await owner.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.ok(await printButton.evaluate(el => el.getBoundingClientRect().bottom <= window.innerHeight),
    "No blank scroll area between the card and the print button");
  const previewSize = await layoutSize();
  const art = card.locator("[data-print]");
  assert.ok(await art.evaluate(el => el.offsetHeight > 320), "The illustration occupies the top of the card");
  assert.ok(await card.evaluate(el => el.getBoundingClientRect().width <= window.innerWidth));
  await owner.emulateMedia({media:"print"});
  assert.ok(await card.isVisible());
  assert.deepEqual(await layoutSize(), previewSize);
  assert.ok(await art.evaluate(el => el.offsetHeight > 320));
  assert.ok(Math.abs(previewSize[0] / previewSize[1] - 148 / 210) < .002);
  assert.equal(await panel.isVisible(), false);
  await owner.emulateMedia({media:"screen"});
  await owner.setViewportSize({ width: 390, height: 844 });
  await owner.keyboard.press("Escape");
  await card.waitFor({state:"detached"});
  await owner.evaluate(() => sessionStorage.setItem("qa-no-share", "1"));
  await owner.setViewportSize({ width: 1440, height: 940 });
  await owner.reload();
  await stage(owner, site, "clean");
  assert.equal(await panel.getByTestId("publication-share").count(), 0);
  assert.ok(await panel.getByRole("button", { name: /скопировать ссылку/i }).isVisible());
  assert.ok(await qr.locator("canvas").isVisible());
  await layout(owner, "clean-1440");
}

async function checkAccess(owner, guest, site, text) {
  await owner.evaluate(() => sessionStorage.removeItem("qa-no-share"));
  await owner.reload();
  await stage(owner, site, "clean");
  const panel = pane(owner);
  const toggle = panel.getByRole("switch", { name: "Закрытая свадьба" });
  const pin = panel.getByLabel("PIN-код для гостей");
  const apply = panel.getByRole("button", { name: "Сохранить PIN", exact: true });
  const copy = panel.getByRole("button", { name: /скопировать ссылку/i });
  const share = panel.getByTestId("publication-share");
  const isWrite = request => request.method() === "PATCH" && request.url().endsWith(site.api + "/content");
  let writes = 0;
  const count = request => { if (isWrite(request)) writes++; };
  const stillLocal = async expected => {
    // Observe beyond the editor's 650 ms debounce. An incomplete PIN used to trigger a 400.
    await owner.waitForTimeout(1000);
    assert.equal(writes, expected, "typing or blurring a PIN never writes to the site");
    assert.ok(await copy.isDisabled() && await share.isDisabled(), "confirm the new access before sharing");
    assert.equal(await owner.locator('[data-save-state="error"]').count(), 0);
    await stage(owner, site, "clean");
  };
  const commit = async (control, expected) => {
    const saved = owner.waitForResponse(r => isWrite(r.request()));
    await control.click();
    assert.equal((await saved).status(), 200);
    assert.equal(writes, expected, "each access change is one atomic save");
    await panel.getByText(control === toggle ? "Вход по ссылке снова открыт без PIN." : "PIN сохранён.", { exact: true }).waitFor();
    assert.ok(await copy.isEnabled() && await share.isEnabled());
    await stage(owner, site, "clean");
  };
  const meta = guest.locator('meta[property="og:image"][content*="/api/wedding-card/"]');
  const gate = async () => {
    await guest.goto(site.href);
    await guest.locator(".private-wedding-gate").waitFor();
    assert.equal(await welcome(guest).count(), 0);
    assert.equal(await meta.count(), 0);
  };

  owner.on("request", count);
  try {
    await toggle.click();
    for (const value of ["", "20", "2098"]) {
      await pin.fill(value);
      await pin.blur();
      await stillLocal(0);
      assert.equal(await apply.isDisabled(), value.length < 4);
      assert.match(await panel.locator("#access-hint").innerText(), /PIN не нужен/);
      assert.doesNotMatch(await panel.locator(".publish-result").innerText(), /PIN передайте/i);
      await checkGuest(guest, site, text);
    }
    await apply.scrollIntoViewIfNeeded();
    await layout(owner, "pin-pending-320");
    const imagePath = new URL(await meta.first().getAttribute("content")).pathname;
    const card = await get(guest, imagePath);
    assert.equal(card.status(), 200);
    assert.equal(card.headers()["content-type"], "image/jpeg");
    await commit(apply, 1);
    assert.equal((await get(guest, imagePath)).status(), 404, "PIN revokes the old preview image");
    await gate();
    const input = guest.getByLabel("PIN-код");
    const open = guest.getByRole("button", { name: "Открыть приглашение", exact: true });
    const error = guest.locator('.private-wedding-gate [role="alert"]');
    await guest.setViewportSize({ width: 320, height: 568 });
    await input.fill("20");
    assert.ok(await open.isDisabled());
    await input.fill("2098");
    for (const [status, message] of [
      [502, /проверить код/], [429, /позже/], [401, /не подошёл/], [0, /соединение/],
    ]) {
      await guest.route("**/unlock", route => status
        ? route.fulfill({ status, contentType: "text/html", body: "<p>Not a JSON response</p>" })
        : route.abort(), { times: 1 });
      await open.click();
      await error.waitFor();
      assert.match(await error.innerText(), message);
      assert.equal(await welcome(guest).count(), 0);
      assert.equal(await input.inputValue(), "2098");
      if (status === 401) {
        assert.equal(await input.getAttribute("aria-invalid"), "true");
        assert.ok(await input.evaluate(el => el.selectionStart === 0 && el.selectionEnd === 4));
      }
      await input.fill("20");
      await error.waitFor({ state: "detached" });
      await input.fill("2098");
    }
    await open.click();
    await guest.locator('main[data-invitation-ready="true"]').waitFor();
    assert.equal(await welcome(guest).textContent(), text);

    // A changed PIN invalidates the first guest session immediately, not on republish.
    await pin.fill("1948");
    await pin.blur();
    await stillLocal(1);
    await checkGuest(guest, site, text);
    await commit(apply, 2);
    await gate();
    await commit(toggle, 3);
    await checkGuest(guest, site, text);
  } finally { owner.off("request", count); }
}

async function editGreeting(owner, site, text, revert = false) {
  await tab(owner, "details").click();
  const toggle = owner.locator('[data-studio-block="WELCOME"] button[aria-expanded]');
  if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
  const field = owner.locator("textarea").and(owner.getByLabel("Общий текст приглашения"));
  const save = owner.waitForResponse(r => r.url().endsWith(site.api + "/content")
    && r.request().method() === "PATCH" && r.request().postDataJSON().invitationText === text);
  if (revert) await field.fill(text + "!");
  await field.fill(text);
  await field.blur();
  assert.equal((await save).status(), 200);
  await tab(owner, "publish").click();
}

async function checkFirstPublicationPaint(owner, site) {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let reads = 0;
  const path = "**" + site.api + "/publication-state";
  const delay = async route => { reads++; await gate; await route.continue().catch(() => undefined); };
  await owner.route(path, delay);
  // Until the server's recheck finishes, test the actual initial panel, not the
  // result of a normal fast request that can race the assertion on loopback.
  try {
    await owner.goto("/builder/" + site.id + "?tab=content");
    await owner.locator('[data-vowly-studio="ready"]').waitFor();
    const recheck = owner.waitForResponse(r => r.url().endsWith(site.api + "/publication-state") && r.ok());
    recheck.catch(() => undefined);
    await tab(owner, "publish").tap();
    await pane(owner).getByRole("heading", { name: "Общая ссылка для гостей", exact: true }).waitFor();
    await owner.evaluate(() => document.fonts.ready);
    assert.ok(await link(owner).isVisible(), "A published link must already be visible before the delayed recheck");
    assert.ok(await pane(owner).getByTestId("publication-qr").locator("canvas").isVisible(), "QR must render with the initial publication panel");
    assert.equal(await pane(owner).getByText(/Ответы гостей в Telegram/).count(), 0);
    const access = pane(owner).getByRole("heading", { name: "Доступ по ссылке", exact: true });
    const before = (await access.boundingBox()).y;
    await owner.waitForFunction(() => document.querySelector('[data-publication-stage="clean"]'));
    assert.equal(await pane(owner).getByText("Приглашение открыто гостям").count(), 0);
    release();
    await recheck;
    await stage(owner, site, "clean");
    await owner.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.ok(Math.abs((await access.boundingBox()).y - before) < 1, "The access panel does not move after revalidation");
  } finally {
    release();
    await owner.unroute(path, delay);
  }
  assert.ok(reads > 0, "The editor still verifies the publication after opening the tab");
}


async function full() {
  const photo = await pageAt(320);

  const photoSite = await create(photo, "in-frame", false);
  await tab(photo, "publish").click();
  await stage(photo, photoSite, "draft", true);
  assert.equal(await pane(photo).getByText(/Ответы гостей в Telegram/).count(), 0);
  await layout(photo, "photo-required-320");
  await photo.getByTestId("publish-add-photo").click();
  await photo.locator('[data-studio-page="design"]').waitFor();
  const photoFile = {
    name: "cover.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==", "base64"),
  };
  const uploadCover = async () => {
    await photo.getByTestId("cover-photo-input").setInputFiles(photoFile);
    await photo.getByText("Обложка сохранена.", { exact: true }).waitFor();
    await tab(photo, "publish").click();
  };
  await uploadCover();
  await stage(photo, photoSite, "draft");
  assert.equal(await photo.getByTestId("publish-add-photo").count(), 0);
  const photoLive = await publish(photo, photoSite);
  await layout(photo, "clean-320");
  const photoGuest = await pageAt(390);
  await photoGuest.goto(photoSite.href);
  await photoGuest.locator('main[data-invitation-ready="true"]').waitFor();
  const oldPhotoGreeting = await welcome(photoGuest).textContent();

  // An incomplete photo template must never replace a valid live invitation.
  await tab(photo, "design").click();
  await photo.getByRole("tab", { name: "Обложка", exact: true }).click();
  const removal = photo.waitForResponse(r => r.url().endsWith(photoSite.api + "/content") && r.request().method() === "PATCH");
  await photo.getByRole("button", { name: "Удалить основное фото", exact: true }).click();
  assert.equal((await removal).status(), 200);
  await editGreeting(photo, photoSite, newText);
  await stage(photo, photoSite, "dirty", true);
  await checkGuest(photoGuest, photoSite, oldPhotoGreeting);
  const portrait = photoGuest.locator("[data-vowly-block=HERO] [data-layer=strip] img");
  await portrait.waitFor();
  await portrait.evaluate(img => img.decode());
  assert.ok(await portrait.evaluate(img => img.complete && img.naturalWidth > 0));
  await photo.getByTestId("publish-add-photo").click();
  await uploadCover();
  const restored = await stage(photo, photoSite, "clean");
  assert.equal(restored.publishedAt, photoLive.publishedAt);
  await checkGuest(photoGuest, photoSite, newText);
  await photoGuest.context().close();
  await photo.context().close();

  const owner = await pageAt(390);
  const guest = await pageAt(390);
  const site = await create(owner);
  const original = await welcome(owner).textContent();
  assert.ok(original.trim());
  await tab(owner, "publish").click();
  await stage(owner, site, "draft");
  await layout(owner, "draft-390");
  await preview(owner, site, original);
  assert.equal((await get(guest, site.path)).status(), 404);
  assert.equal((await get(guest, site.path + "?preview=1")).status(), 404);
  assert.equal((await get(guest, site.api + "/publication-state")).status(), 403);
  const live = await publish(owner, site);
  await layout(owner, "clean-390");
  await checkFirstPublicationPaint(owner, site);
  await checkSharing(owner, site);
  await checkGuest(guest, site, original);
  await answer(guest);
  const responses = async () => (await ownerJson(owner, site.api + "/guests")).data.guests;
  const before = await responses();
  assert.equal(before.length, 1);
  assert.equal(before[0].status, "DECLINED");
  assert.equal(before[0].name, "Тестовая гостья Олеся");

  // A new database revision alone is not a reason to republish.
  await editGreeting(owner, site, original, true);
  const unchanged = await stage(owner, site, "clean");
  assert.notEqual(unchanged.draftVersion, live.draftVersion);
  await tab(owner, "guests").click();
  await owner.locator('[aria-controls="guest-day"]').click();
  const day = owner.locator("#guest-day");
  await day.getByRole("button", { name: "Добавить пункт тайминга" }).click();
  const task = day.getByRole("textbox", { name: "Описание задачи" });
  const crewSave = owner.waitForResponse(r => r.url().endsWith(site.api + "/content") && r.request().method() === "PATCH"
    && r.request().postDataJSON().crewTimings?.some(row => row.description === privateTask));
  await task.fill(privateTask);
  await task.blur();
  assert.equal((await crewSave).status(), 200);
  await tab(owner, "publish").click();
  const privateEdit = await stage(owner, site, "clean");
  assert.notEqual(privateEdit.draftVersion, unchanged.draftVersion);

  const publishCalls = [];
  owner.on("request", r => {
    if (r.method() === "PATCH" && r.url().endsWith(site.api)) publishCalls.push(r);
  });
  await editGreeting(owner, site, newText);
  await stage(owner, site, "clean");
  await layout(owner, "autosave-1440");
  await owner.setViewportSize({ width: 320, height: 844 });
  await owner.reload();
  const updated = await stage(owner, site, "clean");
  assert.equal(updated.publishedAt, live.publishedAt);
  await layout(owner, "autosave-320");
  await checkGuest(guest, site, newText);
  assert.equal(publishCalls.length, 0, "Autosave updates the existing guest link without a publication request");
  assert.deepEqual(await responses(), before, "Live edits preserve the full answer and personal link");

  await checkAccess(owner, guest, site, newText);
  await owner.goto("/dashboard?project=" + site.id);
  await owner.getByText("Настройки приглашения", { exact: true }).click();
  await owner.getByRole("button", { name: "Снять с публикации", exact: true }).click();
  const archived = owner.waitForResponse(r => r.url().endsWith(site.api) && r.request().method() === "PATCH");
  await owner.getByRole("button", { name: "Скрыть от гостей", exact: true }).click();
  assert.equal((await archived).status(), 200);
  await owner.goto("/builder/" + site.id + "?tab=publish");
  await stage(owner, site, "archived");
  await layout(owner, "archived-320");
  await editGreeting(owner, site, newText + " — архивная правка");
  await stage(owner, site, "archived");
  assert.equal((await get(guest, site.path)).status(), 404);
  await publish(owner, site);
  await checkGuest(guest, site, newText + " — архивная правка");
  assert.deepEqual(await responses(), before, "restoring the invitation preserves RSVP data");
  assert.deepEqual(errors, []);
  console.log("PASS publication: photo recovery, draft preview, share, QR, clean edits, explicit PIN access and rotation, live saved edits, stable guest link and RSVP, archive and restore (320/390/1440).");
}

try {
  if (process.env.VOWLY_PUBLICATION_AUTO_ONLY) {
    const owner = await pageAt(390);
    const guest = await pageAt(390);
    const site = await create(owner);
    await tab(owner, "publish").click();
    await stage(owner, site, "draft");
    const initial = await publish(owner, site);
    await editGreeting(owner, site, newText);
    const { data:state } = await ownerJson(owner, site.api + "/publication-state");
    assert.equal(state.hasUnpublishedChanges, false, "Saved content should already be public");
    assert.equal(state.publishedAt, initial.publishedAt);
    await stage(owner, site, "clean");
    await checkGuest(guest, site, newText);
    console.log("PASS: saved edits update the same guest link without republishing.");
  } else if (process.env.VOWLY_PUBLICATION_FIRST_PAINT_ONLY) {
    const owner = await pageAt(390);
    const site = await create(owner);
    await tab(owner, "publish").click();
    await stage(owner, site, "draft");
    await publish(owner, site);
    await checkFirstPublicationPaint(owner, site);
    assert.deepEqual(errors, []);
    console.log("PASS: publication renders the link and QR without Telegram before the delayed recheck.");
  } else { await full(); }
} finally {
  await browser.close();
}
