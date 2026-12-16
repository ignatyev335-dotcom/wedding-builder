import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createRequire } from "node:module";
import { checkAdminOverview } from "./studio-admin-overview-checks.mjs";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" && process.env.VOWLY_DISPOSABLE_DB === "1");
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
assert.ok(email?.endsWith("@example.test") && password);
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args: ["--disable-gpu", "--disable-dev-shm-usage"] });
try {
  const page = await browser.newPage({ baseURL: origin.origin, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const errors = [];
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  page.on("pageerror", e => errors.push(e.message));
  for (const resource of ["/admin/dashboard?section=projects", "/admin/visual-editor"]) {
    const response = await page.request.get(resource, { maxRedirects: 0 });
    assert.equal(response.status(), 307);
    assert.equal(response.headers().location, "/admin");
  }
  const reportPath = "/api/admin/metrika/summary";
  assert.equal((await page.request.get(reportPath)).status(), 403, "Traffic reports require an admin session");
  const owner = await browser.newPage({ baseURL: origin.origin });
  await owner.goto("/create?theme=red-window");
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
      theme: "FOLK", templateStyle: "red-window", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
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
  await page.goto("/admin?mode=protected");
  await page.getByLabel("Почта администратора").fill(email);
  await page.getByLabel("Пароль").fill("incorrect-password");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await page.getByRole("alert").waitFor();
  await page.getByLabel("Пароль").fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await page.waitForURL("**/admin/dashboard");
  const shell = page.locator("[data-admin-workspace]");
  await shell.waitFor();
  const recent = shell.getByRole("link", { name: /Леонид & Анна/ });
  assert.equal(await recent.getAttribute("href"), "/admin/visual-editor?siteId=" + fixture.id);
  const nav = shell.getByRole("navigation", { name: "Разделы админки" });
  const shots = process.env.VOWLY_SCREEN_DIR;
  if (shots) { await mkdir(shots, { recursive: true }); await page.screenshot({path: join(shots,"admin-desktop.png")}); }
  const writes = [];
  const recordWrite = request => {
    if (!["GET", "HEAD"].includes(request.method())) writes.push([request.method(), new URL(request.url()).pathname]);
  };
  page.on("request", recordWrite);
  await checkAdminOverview(page, "live");
  assert.deepEqual(writes, [], "Reading reports must not mutate projects or guest records");
  page.off("request", recordWrite);
  // Fail one local request, then retry against the disposable database with no counter configured.
  await page.route("**" + reportPath, route => route.fulfill({ status: 503, json: { error: "fixture-private-error" } }), { times: 1 });
  for (const [label, section] of [["Приглашения","projects"],["Клиенты","users"],["Каталог","catalog"],["Продукт","product"],["Тарифы и промокоды","monetization"],["Письма","email"],["Аналитика","analytics"],["Интеграции","settings"],["Журнал действий","logs"]]) {
    const link = nav.getByRole("link", { name: label, exact: true });
    await link.click();
    await page.waitForURL("**/admin/dashboard?section=" + section);
    await link.waitFor();
    assert.equal(await link.getAttribute("aria-current"), "page");
    assert.equal(await page.locator("[data-admin-section]").getAttribute("data-admin-section"), section);
    assert.equal(await page.locator('.admin-tab-input').count(), 0);
    if (section === "projects") await page.getByRole("searchbox").fill("不存在");
    if (section === "catalog") await page.getByRole("button", { name: /Музыка/ }).click();
    if (section === "analytics") {
      const traffic = shell.getByRole("region", { name: "Посещаемость" });
      await traffic.getByText(/Не удалось получить отчёт/u).waitFor();
      assert.doesNotMatch(await traffic.innerText(), /fixture-private-error/u);
      await traffic.getByRole("button", { name: "Повторить" }).click();
      await traffic.getByText(/Отчёт не подключён/u).waitFor();
      assert.equal(await traffic.getByText("Посетители", { exact: true }).count(), 0, "No invented visitor counts");
      assert.equal(await traffic.getByRole("link", { name: "Интеграции" }).getAttribute("href"), "/admin/dashboard?section=settings");
    }
  }
  await page.reload();
  await page.locator('[data-admin-section="logs"]').waitFor();
  await page.setViewportSize({ width: 320, height: 820 });
  for (const [label, section] of [["Обзор","overview"],["Приглашения","projects"],["Каталог","catalog"],["Продукт","product"],["Интеграции","settings"]]) {
    await page.getByText("Разделы", { exact: true }).click();
    await nav.getByRole("link", { name: label, exact: true }).click();
    await page.locator('[data-admin-section="'+section+'"]').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "horizontal overflow: "+section);
    if (shots && section === "overview") await page.screenshot({path: join(shots,"admin-phone.png"), fullPage:true});
    if (section === "overview") {
      await checkAdminOverview(page, "live");
      await page.setViewportSize({ width: 390, height: 844 });
      await checkAdminOverview(page, "live");
      await page.setViewportSize({ width: 320, height: 820 });
    }
  }
  await page.getByText("Разделы", { exact: true }).click();
  await nav.getByRole("link",{name:"Редактор приглашений",exact:true}).click();
  await page.waitForURL("**/admin/visual-editor");
  await page.getByRole("heading",{name:"Редактор приглашений"}).waitFor();
  await page.getByLabel("Жених", {exact:true}).fill("Илья");
  await page.getByRole("button", {name:"Сохранить черновик",exact:true}).click();
  await page.getByText("Черновик сохранён.", {exact:false}).waitFor();
  await page.reload();
  await page.getByLabel("Жених", {exact:true}).waitFor();
  assert.equal(await page.getByLabel("Жених", {exact:true}).inputValue(), "Илья");
  const guest = await browser.newPage({ baseURL: origin.origin });
  await guest.goto("/wedding/" + fixture.slug);
  await guest.locator('[data-invitation-ready="true"]').waitFor();
  const cover = await guest.locator("[data-invitation-cover]").innerText();
  assert.match(cover, /Леонид/iu);
  assert.doesNotMatch(cover, /Илья/iu);
  await guest.close();
  await owner.close();

  await page.getByRole("button",{name:"Выйти",exact:true}).click();
  await page.waitForURL("**/admin");
  assert.deepEqual(errors, []);
  console.log("Admin login, live 7/30/90-day graphs, unavailable traffic, deep links, catalog, project search, 320/390px layout, visual editor and logout passed");
} finally { await browser.close(); }
