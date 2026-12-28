import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createRequire } from "node:module";
import { assertAdminNavigation, assertNoClientPlans, assertRetiredAdminRoutes, checkAdminOverview, retiredSections } from "./studio-admin-overview-checks.mjs";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" && process.env.VOWLY_DISPOSABLE_DB === "1");
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
assert.ok(email?.endsWith("@example.test") && password);
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args: ["--disable-gpu", "--disable-dev-shm-usage"] });
const legacyApis = [
  /\/api\/admin\/(?:settings(?:\/test)?|cms|email-templates|monetization|promocodes|metrika\/summary)\/?$/u,
  /\/api\/admin\/users\/[^/]+\/plan\/?$/u,
];
try {
  const adminContext = await browser.newContext({ baseURL: origin.origin, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await adminContext.newPage();
  page.setDefaultTimeout(45000);
  const errors = [];
  const unexpectedRequests = [];
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin.origin || legacyApis.some(pattern => pattern.test(url.pathname))) {
      unexpectedRequests.push(route.request().method() + " " + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  page.on("pageerror", e => errors.push(e.message));
  for (const resource of ["/admin/dashboard?section=projects", "/admin/templates/eshche-kadr",
    ...retiredSections.map(section => "/admin/dashboard?section=" + section)]) {
    const response = await page.request.get(resource, { maxRedirects: 0 });
    assert.equal(response.status(), 307);
    assert.equal(response.headers().location, "/admin");
  }
  const owner = await browser.newPage({ baseURL: origin.origin });
  await owner.goto("/create?theme=more-na-dvoih");
  const fixture = await owner.evaluate(async () => {
    const headers = { "Content-Type": "application/json" };
    async function api(path, method, data) {
      const response = await fetch(path, { method, headers, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(method + " " + path + ": " + response.status + " " + JSON.stringify(result));
      return result;
    }
    const created = await api("/api/wedding-sites", "POST", {
      partnerOneName: "Леонид", partnerTwoName: "Анна", ceremonyTime: "16:00",
      weddingDate: (new Date().getFullYear() + 2) + "-07-14",
      theme: "EDITORIAL", templateStyle: "more-na-dvoih", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
    });
    const path = "/api/wedding-sites/" + created.id;
    const content = await api(path, "GET");
    const { draftVersion } = await api(path + "/content", "PATCH", {
      ...content, designThemeId: null, decorativeAssetId: null,
      heroImageDesktop: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jC1sAAAAASUVORK5CYII=",
    });
    await api(path, "PATCH", { status: "PUBLISHED", draftVersion });
    return { id: created.id, slug: created.slug, path };
  });
  assert.ok(fixture.id && fixture.slug);
  const secondOwner = await browser.newContext({ baseURL: origin.origin });
  const second = await secondOwner.request.post("/api/wedding-sites", {
    data: {
      partnerOneName: "Григорий", partnerTwoName: "Полина", ceremonyTime: "16:00",
      weddingDate: (new Date().getFullYear() + 2) + "-07-15",
      theme: "EDITORIAL", templateStyle: "more-na-dvoih", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
    },
  });
  assert.ok(second.ok(), "Second anonymous owner fixture: " + second.status());
  await secondOwner.close();
  await page.goto("/admin?mode=protected");
  await page.getByLabel("Почта администратора").fill(email);
  await page.getByLabel("Пароль").fill("incorrect-password");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await page.locator("form").getByRole("alert").filter({ hasText: /почту и пароль/u }).waitFor();
  await page.getByLabel("Пароль").fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await page.waitForURL("**/admin/dashboard");
  const shell = page.locator("[data-admin-workspace]");
  await shell.waitFor();
  const recent = shell.getByRole("link", { name: /Леонид и Анна/ });
  assert.equal(await recent.getAttribute("href"), "/wedding/" + fixture.slug + "?preview=1");
  assert.equal((await page.request.get("/api/admin/metrika/summary", { maxRedirects: 0 })).status(), 404,
    "Retired traffic reports must no longer be reachable even while logged in");
  for (const api of ["catalog/templates", "catalog/templates/demo", "catalog/tracks", "catalog/tracks/demo", "fonts", "design-themes", "media-assets", "product-visual-config", "settings", "settings/test", "cms", "email-templates", "monetization", "promocodes", "users/retired-fixture/plan"]) {
    assert.ok([404, 405].includes((await page.request.get("/api/admin/" + api, { maxRedirects: 0 })).status()), api);
  }
  await assertRetiredAdminRoutes(page, "/admin/dashboard");
  await assertAdminNavigation(page, "/admin/dashboard");
  const nav = shell.getByRole("navigation", { name: "Разделы админки" });
  await page.goto("/admin/dashboard");
  await page.locator("[data-admin-workspace][data-display]").waitFor();
  await page.keyboard.press("Control+k");
  const dialog=page.getByRole("dialog",{name:"Быстрый поиск"});
  await dialog.getByRole("textbox").fill("Леонид");
  await dialog.getByRole("link",{name:/Леонид и Анна/}).waitFor();
  await page.keyboard.press("Escape");
  const shots = process.env.VOWLY_SCREEN_DIR;
  if (shots) {
    await mkdir(shots, { recursive: true });
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(shots, "admin-desktop.png") });
  }
  const writes = [];
  const recordWrite = request => {
    if (!["GET", "HEAD"].includes(request.method())) writes.push([request.method(), new URL(request.url()).pathname]);
  };
  page.on("request", recordWrite);
  await checkAdminOverview(page, "live");
  assert.deepEqual(writes, [], "Reading reports must not mutate projects or guest records");
  page.off("request", recordWrite);
  for (const [label, section] of [["Приглашения","projects"],["Клиенты","users"],["Telegram","telegram"],["Журнал действий","logs"]]) {
    const link = nav.getByRole("link", { name: label, exact: true });
    await link.click();
    await page.waitForURL("**/admin/dashboard?section=" + section);
    await link.waitFor();
    assert.equal(await link.getAttribute("aria-current"), "page");
    assert.equal(await page.locator("[data-admin-section]").getAttribute("data-admin-section"), section);
    assert.equal(await page.locator('.admin-tab-input').count(), 0);
    const content = page.locator('[data-admin-section="' + section + '"]');
    if (section === "projects") {
      await content.getByText("Другие выборки", { exact: true }).click();
      await content.getByRole("button", { name: "Без загруженной обложки" }).click();
      await content.getByText("Григорий и Полина", { exact: true }).waitFor();
      assert.equal(await content.getByText("Леонид и Анна", { exact: true }).count(), 0);
      await content.getByRole("searchbox").fill("Григорий и Полина");
      await content.getByText("Григорий и Полина", { exact: true }).waitFor();
      await content.getByRole("searchbox").fill("不存在");
      await content.getByText(/Ничего не найдено/u).waitFor();
    }
    if (section === "users") {
      await assertNoClientPlans(content);
      await content.getByRole("searchbox", { name: "Поиск клиентов", exact: true }).waitFor();
      const ownerLinks = content.getByRole("link", { name: "К приглашениям", exact: true });
      await content.getByRole("button", { name: "С аккаунтом", exact: true }).click();
      await content.getByText("Ничего не найдено.", { exact: true }).waitFor();
      assert.equal(await ownerLinks.count(), 0, "Orders or registrations aren't created by anonymous drafts");
      await content.getByRole("button", { name: "Без аккаунта", exact: true }).click();
      await ownerLinks.nth(1).waitFor();
      assert.equal(await ownerLinks.count(), 2, "Two anonymous owners are present in the client directory");
      await ownerLinks.first().click();
      await page.waitForURL(url => url.searchParams.get("section") === "projects" && url.searchParams.has("owner"));
      const projects = page.locator('[data-admin-section="projects"]');
      await projects.getByText(/Леонид и Анна|Григорий и Полина/u).waitFor();
      assert.equal(await projects.getByText(/Леонид и Анна|Григорий и Полина/u).count(), 1, "Filtered list excludes the other owner's project");
      await projects.locator("li summary").first().click();
      assert.match(await projects.getByRole("link", { name: /^Посмотреть: /u }).getAttribute("href"), /^\/wedding\//u);
      await projects.getByRole("button",{name:"Проверить публикацию"}).click();
      await projects.getByRole("status").filter({hasText:/обложки|совпадают|правки|препятствий/}).waitFor();
      await projects.getByRole("link", { name:"К клиентам" }).click();
      await content.getByRole("button", { name:"Без аккаунта", pressed:true }).waitFor();
      await ownerLinks.first().click();
      const all = page.getByRole("link", { name: "Все приглашения", exact: true });
      await all.click();
      await page.waitForURL(url => url.searchParams.get("section") === "projects" && !url.searchParams.has("owner"));
      await projects.getByText("Леонид и Анна", { exact: true }).waitFor();
      await projects.getByText("Григорий и Полина", { exact: true }).waitFor();
    }

    if (section === "telegram") await content.getByRole("heading", { name: "Состояние бота" }).waitFor();
  }
  await page.reload();
  await page.locator('[data-admin-section="logs"]').waitFor();
  await page.setViewportSize({ width: 320, height: 820 });
  await assertAdminNavigation(page, "/admin/dashboard");
  for (const [label, section] of [["Обзор","overview"],["Приглашения","projects"],["Клиенты","users"],["Telegram","telegram"]]) {
    if (section === "telegram") await page.getByText("Ещё", { exact:true }).click();
    await page.getByRole("link", { name:label, exact:true }).filter({ visible:true }).first().click();
    await page.locator('[data-admin-section="'+section+'"]').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "horizontal overflow: "+section);
    if (shots && section === "overview") await page.screenshot({path: join(shots,"admin-phone.png"), fullPage:true});
    if (section === "overview") {
      await checkAdminOverview(page, "live");
      await page.setViewportSize({ width: 390, height: 844 });
      await assertAdminNavigation(page, "/admin/dashboard");
      await checkAdminOverview(page, "live");
      await page.goto("/admin/dashboard");
      await page.setViewportSize({ width: 320, height: 820 });
    }

  }
  await page.goto("/admin/dashboard?section=telegram");
  await page.getByRole("heading",{name:"Telegram",exact:true}).waitFor();
  await page.getByText("Ещё", { exact:true }).click();
  await shell.getByRole("link", { name: "Шаблоны", exact: true }).filter({ visible:true }).first().click();
  await page.waitForURL("**/admin/dashboard?section=templates");
  await page.locator('a[href="/admin/templates/eshche-kadr"]').click();
  await page.waitForURL("**/admin/templates/eshche-kadr");
  await page.getByRole("heading", { name: "Ещё кадр", exact: true }).waitFor();
  const workshop = page.locator("main");
  const coverNames = page.locator("[data-layer=names]");
  await coverNames.waitFor();
  const layerSize = page.getByRole("spinbutton", { name: "Размер", exact:true });
  const start = await layerSize.inputValue();
  const next = start === "95" ? "97" : "95";
  await layerSize.fill(next);
  await layerSize.press("Enter");
  const block = workshop.getByLabel("Блок приглашения", {exact:true});
  const expectedBlocks = ["HERO", "WELCOME", "CALENDAR", "GALLERY", "MAP", "TIMELINE", "DRESS_CODE", "WISHLIST",
    "COORDINATOR", "TRANSFER", "RSVP", "FAQ", "COUNTDOWN", "FOOTER", "POST_WEDDING"];
  assert.deepEqual(await block.locator("option").evaluateAll(options => options.map(o => o.value)), expectedBlocks);
  await page.setViewportSize({width:1366,height:900});
  const blockNav = workshop.getByRole("complementary",{name:"Блоки приглашения"});
  assert.deepEqual(await blockNav.getByRole("button").evaluateAll(items => items.map(b => b.dataset.block)), expectedBlocks);
  await blockNav.getByRole("button",{name:"Наша история",exact:true}).click();
  const writing = workshop.getByLabel("Текст слоя",{exact:true});
  await writing.fill("Как всё началось");
  await workshop.getByRole("button",{name:"По центру",exact:true}).click();
  await workshop.getByRole("button",{name:"+ Текст",exact:true}).click();
  await writing.fill("Снимок на память");
  const grip = workshop.locator("[data-grip=e]");
  await grip.scrollIntoViewIfNeeded();
  const rect = await grip.boundingBox();
  const x = rect.x+rect.width/2, y = rect.y+rect.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+18,y,{steps:5});
  await page.mouse.up();
  const stretch = workshop.getByRole("spinbutton",{name:"Ширина",exact:true});
  await page.waitForFunction(()=>Number(document.querySelector('input[aria-label="Ширина"]').value)>100);
  const resized = await stretch.inputValue();
  await workshop.getByRole("button",{name:"Отменить",exact:true}).click();
  assert.equal(await stretch.inputValue(),"100");
  await workshop.getByRole("button",{name:"Повторить",exact:true}).click();
  assert.equal(await stretch.inputValue(),resized);
  await page.setViewportSize({width:320,height:820});
  await block.selectOption("POST_WEDDING");
  await workshop.locator("[data-vowly-block=POST_WEDDING] [data-layer=title]").waitFor();
  await block.selectOption("TIMELINE");
  await workshop.getByLabel("Слой", {exact:true}).selectOption("dinner");
  await workshop.getByRole("button",{name:"Сменить рисунок"}).click();
  const library = page.getByRole("dialog",{name:"Библиотека рисунков"});
  await library.getByRole("button",{name:"Иконки",exact:true}).click();
  await library.getByRole("button",{name:"Торт",exact:true}).click();
  await workshop.getByLabel("Фон блока",{exact:true}).fill("#ebeeff");
  await block.selectOption("GALLERY");
  await workshop.getByLabel("Шрифт",{exact:true}).selectOption("Marck");
  await workshop.getByRole("button",{name:"+ Декор",exact:true}).click();
  await library.getByRole("button",{name:"Мыльница",exact:true}).click();
  const viewWidth = workshop.getByLabel("Ширина макета",{exact:true});
  const chosenLayer = workshop.getByLabel("Слой",{exact:true});
  const turn = workshop.getByRole("spinbutton",{name:"Поворот",exact:true});
  await turn.fill("13");
  await turn.press("Enter");
  await viewWidth.selectOption("759");
  assert.equal(await chosenLayer.inputValue(),"decal1");
  await viewWidth.selectOption("760");
  assert.equal(await chosenLayer.inputValue(),"decal1");
  await turn.fill("-18");
  await turn.press("Enter");
  await viewWidth.selectOption("390");
  assert.equal(await turn.inputValue(),"13");
  await page.setViewportSize({width:1366,height:900});
  const twins=workshop.getByRole("button",{name:"Рядом",exact:true});
  await twins.click();
  const pin=workshop.getByLabel("Привязать к",{exact:true});
  await pin.selectOption("title");
  const phone=workshop.locator("[data-screen=phone] [data-vowly-block=GALLERY] [data-layer=decal1]");
  const wide=workshop.locator("[data-screen=desktop] [data-vowly-block=GALLERY] [data-layer=decal1]");
  await workshop.getByRole("button",{name:"Слева сверху",exact:true}).click();
  await phone.and(page.locator("[data-pin=ready]")).waitFor();
  await wide.and(page.locator("[data-pin=off]")).waitFor();
  const offset=workshop.getByRole("spinbutton",{name:"Сдвиг X",exact:true});
  await offset.fill("-250");
  await offset.press("Enter");
  await phone.and(page.locator("[data-warning]")).waitFor();
  await workshop.getByRole("button",{name:"Проверка вёрстки",exact:true}).click();
  await page.getByRole("dialog").getByRole("button",{name:/Телефон.*Декор 1.*край блока/}).click();
  await workshop.getByRole("button",{name:"Отменить",exact:true}).click();
  assert.equal(await offset.inputValue(),"0");
  await wide.click();
  assert.equal(await turn.inputValue(),"-18");
  assert.equal(await pin.inputValue(),"");
  await workshop.getByRole("button",{name:"Телефон",exact:true}).click();
  assert.equal(await pin.inputValue(),"title");
  await twins.click();
  await page.setViewportSize({width:320,height:820});
  await block.selectOption("HERO");
  await workshop.getByRole("button", {name:"Сохранить черновик"}).click();
  await page.getByText("Черновик сохранён", {exact:true}).waitFor();
  await page.reload();
  await coverNames.waitFor();
  assert.equal(await layerSize.inputValue(),next);
  const album = workshop.locator("[data-vowly-block=GALLERY]");
  const plan = workshop.locator("[data-vowly-block=TIMELINE]");
  const caption = album.locator("[data-layer=free1]");
  assert.equal(await caption.innerText(),"Снимок на память");
  assert.ok(await caption.evaluate(el=>parseFloat(getComputedStyle(el).scale)>1));
  assert.equal(await album.locator("[data-layer=title]").evaluate(el=>getComputedStyle(el).textAlign),"center");
  const decal = album.locator("[data-layer=decal1]");
  assert.match(await decal.evaluate(el=>getComputedStyle(el).backgroundImage),/objects\.webp/);
  assert.match(await album.locator("[data-layer=title]").evaluate(el=>getComputedStyle(el).fontFamily),/KadrMarck/);
  assert.equal(await plan.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(235, 238, 255)");
  assert.match(await plan.locator("[data-layer=dinner]").evaluate(el=>getComputedStyle(el).maskImage),/doodles\.webp/);
  await workshop.getByRole("button", {name:"Компьютер"}).click();
  assert.equal(await coverNames.evaluate(node => getComputedStyle(node).scale),"none");
  assert.equal(await caption.isVisible(),false);
  assert.equal(await decal.isVisible(),true);
  assert.match(await decal.evaluate(el=>getComputedStyle(el).backgroundImage),/objects\.webp/);
  assert.equal(await decal.evaluate(el=>getComputedStyle(el).rotate),"-18deg");
  assert.notEqual(await plan.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(235, 238, 255)");
  await workshop.getByRole("button", {name:"Телефон"}).click();
  assert.equal(await coverNames.evaluate(node => getComputedStyle(node).scale),String(Number(next)/100));
  assert.equal(await decal.evaluate(el=>getComputedStyle(el).rotate),"13deg");
  assert.equal(await decal.getAttribute("data-pin"),"ready");
  await block.selectOption("GALLERY");
  await workshop.getByRole("button",{name:"Посмотреть",exact:true}).click();
  await album.getByRole("button",{name:/Открыть кадр 1/}).click();
  const viewer = page.getByRole("dialog",{name:"Фотографии пары"});
  await viewer.waitFor();
  await page.keyboard.press("Escape");
  await viewer.waitFor({state:"hidden"});
  await workshop.getByRole("button",{name:"К правкам",exact:true}).waitFor();
  await block.selectOption("FAQ");
  const questions = workshop.locator("[data-vowly-block=FAQ] details");
  await questions.nth(1).locator("summary").click();
  await questions.nth(1).locator("p").waitFor();
  await page.getByRole("link", { name: "В админку" }).click();
  await shell.waitFor();
  await page.goto("/admin/dashboard?section=logs");
  await page.getByText("Сохранение макета «Ещё кадр»", {exact:true}).first().waitFor();
  const guest = await browser.newPage({ baseURL: origin.origin });
  await guest.goto("/wedding/" + fixture.slug);
  await guest.getByText(/Леонид/iu).first().waitFor();
  const cover = await guest.locator("body").innerText();
  assert.match(cover, /Леонид/iu);
  assert.match(cover, /Анна/iu);
  assert.doesNotMatch(cover, /Илья|Марина/iu);
  await guest.close();
  await owner.close();

  const signedInDemo = await adminContext.newPage();
  await signedInDemo.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin.origin || route.request().method() !== "GET" || url.pathname.startsWith("/api/")
      || url.pathname === "/admin/dashboard" || url.pathname === "/admin/templates/eshche-kadr") {
      unexpectedRequests.push("Demo attempted " + route.request().method() + " " + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  await signedInDemo.goto("/admin/demo");
  await signedInDemo.locator('[data-admin-overview="demo"]').waitFor({ timeout: 7500 });
  const sample = signedInDemo.getByRole("link", { name: /Степан и Варвара/u });
  await sample.waitFor({ timeout: 7500 });
  assert.equal(await signedInDemo.getByText(/Леонид|Илья|Марина|Григорий|Полина/u).count(), 0,
    "Demo should not load protected wedding projects even for signed-in administrators");
  await signedInDemo.close();

  await page.waitForLoadState("load");
  await page.locator("[data-admin-workspace][data-display]").waitFor();
  await shell.locator('aside[aria-label="Панель управления"]').waitFor({ state: "hidden" });
  const exit = page.getByRole("button", { name:"Выйти", exact:true });
  await page.getByRole("banner").getByRole("button", { name:"Выйти", exact:true }).waitFor();
  assert.equal(await exit.count(), 1, "Only the mobile logout should be visible");
  await exit.click();
  await page.waitForURL("**/admin");
  assert.deepEqual(unexpectedRequests, [], "Admin must not contact retired or external services");
  assert.deepEqual(errors, []);
  console.log("PASS protected admin, legacy redirects, live graphs, active navigation at 320/390/1440, client projects, isolated template drafts and logout");
} finally { await browser.close(); }
