// Password-free demo only: no production credentials, real records or writes.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { assertActiveCatalog, assertAdminNavigation, assertNoClientPlans, assertRetiredAdminRoutes, checkAdminOverview } from "./studio-admin-overview-checks.mjs";

const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.origin + "/" === origin.href && origin.protocol === "http:"
  && origin.hostname === "127.0.0.1" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Only run against a disposable loopback database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--disable-gpu", "--disable-dev-shm-usage"] });
const violations = [];
const errors = [];

async function newVisitor(width) {
  const visitor = await browser.newContext({
    baseURL: origin.origin,
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  visitor.setDefaultTimeout(30000);
  await visitor.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin.origin || req.method() !== "GET" || url.pathname.startsWith("/api/")
      || ["/admin/dashboard", "/admin/visual-editor"].includes(url.pathname)) {
      violations.push(req.method() + " " + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const page = await visitor.newPage();
  page.on("pageerror", e => errors.push(e.message));
  return page;
}

async function stillAnonymous(page) {
  assert.equal((await page.context().cookies()).some(c => c.name === "vowly-admin-session"), false);
  for (const resource of ["/admin/dashboard?section=insights", "/admin/dashboard?section=projects", "/admin/visual-editor"]) {
    const response = await page.request.get(resource, { maxRedirects: 0 });
    assert.equal(response.status(), 307, resource);
    assert.equal(response.headers().location, "/admin");
  }
}

async function checkEntry(page, path) {
  await page.goto(path);
  await page.getByRole("heading", { name: "Вход администратора", exact: true }).waitFor();
  await page.getByLabel("Почта администратора", { exact: true }).waitFor();
  const password = page.getByLabel("Пароль", { exact: true });
  assert.equal(await password.getAttribute("type"), "password");
  await button(page, "Войти").waitFor();
  await fits(page, path);
}

async function enter(page) {
  await checkEntry(page, "/admin");
  await page.goto("/admin/demo");
  await page.waitForURL(url => url.pathname === "/admin/demo");
  await page.locator('[data-admin-section="overview"]').waitFor();
  await page.getByText(/Тестовый режим/).first().waitFor();
  await stillAnonymous(page);
}

const labels = {
  overview: "Обзор", insights: "Аналитика", projects: "Приглашения", users: "Клиенты",
  logs: "Журнал действий",
};

function button(scope, name) {
  return scope.getByRole("button", { name, exact: true });
}

async function fits(page, name) {
  const size = await page.evaluate(async () => {
    await document.fonts.ready;
    return [document.documentElement.scrollWidth, innerWidth];
  });
  assert.ok(size[0] <= size[1], name + " overflows: " + size.join(" > "));
}

async function visit(page, id) {
  if (id === "catalog") {
    await page.goto("/admin/demo?section=catalog");
    await fits(page, id);
    return page.locator('[data-admin-section="catalog"]');
  }
  const link = page.getByRole("link", { name: labels[id], exact: true }).filter({ visible:true }).first();
  if (!await link.isVisible()) await page.getByText("Ещё", { exact: true }).click();
  assert.equal(new URL(await link.getAttribute("href"), origin).pathname, "/admin/demo");
  await link.click();
  await page.waitForURL(url => url.pathname === "/admin/demo" && (url.searchParams.get("section") ?? "overview") === id);
  const section = page.locator('[data-admin-section="' + id + '"]');
  await section.waitFor();
  await fits(page, id);
  return section;
}

const prefix = "vowly-admin-demo:v1:";
const externalKey = "vowly-demo-smoke:unrelated";
const headline = "Свадьба у озера";
async function saved(page, text) {
  await page.waitForFunction(({ prefix, text }) =>
    Object.keys(localStorage).some(k => k.startsWith(prefix) && k !== prefix + "actions"
      && localStorage.getItem(k)?.includes(text)), { prefix, text });
}

async function invitationAndClients(page) {
  const projects = await visit(page, "projects");
  const search = projects.getByRole("searchbox", { name: "Поиск по приглашениям" });
  await search.fill("Варвара");
  const rows = projects.locator("[data-demo-projects] article");
  assert.equal(await rows.count(), 1);
  await rows.getByRole("link", { name: "Редактор", exact: true }).click();
  await page.waitForURL(url => url.pathname === "/admin/demo" && url.searchParams.get("project") === "p1");
  const editor = page.locator("[data-demo-editor]");
  const groom = editor.getByLabel("Имя жениха", { exact: true });
  const bride = editor.getByLabel("Имя невесты", { exact: true });
  assert.equal(await groom.inputValue(), "Степан");
  assert.equal(await bride.inputValue(), "Варвара");
  await groom.fill("Кирилл");
  await bride.fill("Александра");
  await button(editor, "Сохранить черновик").click();
  await saved(page, "Александра");
  await page.reload();
  const preview = editor.locator("#demo-preview");
  await preview.getByRole("heading", { name: "Кирилл и Александра" }).waitFor();
  await button(editor, "Сравнить с публикацией").click();
  await preview.getByRole("heading", { name: "Степан и Варвара" }).waitFor();
  await editor.getByRole("link", { name: "К приглашениям" }).click();
  await search.fill("Александра");
  assert.equal(await rows.count(), 1);
  await button(rows, "Обновить публикацию").click();
  await rows.getByRole("link", { name: "Редактор", exact: true }).click();
  await button(editor, "Сравнить с публикацией").click();
  await preview.getByRole("heading", { name: "Кирилл и Александра" }).waitFor();

  await visit(page, "projects");
  await button(rows.filter({ hasText: "Михаил и Таисия" }), "Опубликовать в демо").click();
  const totals = await visit(page, "overview");
  await totals.getByText("2 опубликовано из 3 созданных.", { exact: true }).waitFor();
  const clients = await visit(page, "users");
  await assertNoClientPlans(clients);
  assert.equal(await clients.getByRole("button", { name: /Удалить/iu }).count(), 0, "Demo Clients must not delete");
  const searchClients = clients.getByRole("searchbox", { name: "Поиск клиентов", exact: true });
  await searchClients.fill("varvara@example.test");
  await clients.getByText("varvara@example.test", { exact: true }).waitFor();
  assert.equal(await clients.getByText("mikhail@example.test", { exact: true }).count(), 0);
  await clients.getByRole("link", { name: "К приглашениям", exact: true }).click();
  await page.waitForURL(url => url.pathname === "/admin/demo" && url.searchParams.get("section") === "projects"
    && url.searchParams.get("owner") === "c1");
  await rows.filter({ hasText: "Кирилл и Александра" }).waitFor();
  assert.equal(await rows.count(), 1, "Filtered demo must not show other clients' projects");
  await rows.getByRole("link", { name: "Редактор", exact: true }).click();
  await page.waitForURL(url => url.pathname === "/admin/demo" && url.searchParams.get("project") === "p1");
  assert.equal(await bride.inputValue(), "Александра");
  await visit(page, "users");
  const clientLinks = clients.getByRole("link", { name: "К приглашениям", exact: true });
  assert.equal(await clientLinks.count(), 3);
  await clientLinks.last().click();
  await page.waitForURL(url => url.pathname === "/admin/demo" && url.searchParams.has("owner"));
  await page.getByRole("link", { name: "Все приглашения", exact: true }).click();
  await page.waitForURL(url => url.pathname === "/admin/demo" && url.searchParams.get("section") === "projects"
    && !url.searchParams.has("owner"));
  await rows.filter({ hasText: "Кирилл и Александра" }).waitFor();
  await rows.filter({ hasText: "Михаил и Таисия" }).waitFor();
  assert.equal(await rows.count(), 3, "Resetting demo client filter restores all synthetic projects");
}

async function editCatalog(page) {
  const catalog = await visit(page, "catalog");
  await assertActiveCatalog(catalog, "demo");
  const text = headline;
  await catalog.getByLabel("Название", { exact: true }).fill(text);
  await catalog.getByLabel("Текст приглашения", { exact: true }).fill("Соберёмся все у озера.");
  await button(catalog, "Добавить материал").click();
  await saved(page, text);
  const row = catalog.locator("article").filter({ hasText: text });
  await button(row, "Отключить").click();
  for (const tab of ["Дизайны", "Тексты"]) {
    await button(catalog, tab).click();
    await fits(page, tab);
  }
  await button(row, "Включить").waitFor();
}

async function resetAndExit(page) {
  const log = await visit(page, "logs");
  const last = await page.evaluate(key => JSON.parse(localStorage.getItem(key) || "[]")[0], prefix + "actions");
  assert.ok(last?.description, "The local actions journal should reflect edited records");
  await log.getByText(last.description, { exact: true }).first().waitFor();
  const unrelated = await page.evaluate(prefix => Object.keys(localStorage).filter(key => !key.startsWith(prefix)), prefix);
  assert.deepEqual(unrelated, [externalKey], "Do not touch non-demo storage");
  page.once("dialog", dialog => dialog.dismiss());
  await button(page, "Сбросить демо").click();
  await saved(page, headline);
  page.once("dialog", dialog => dialog.accept());
  await button(page, "Сбросить демо").click();
  await page.waitForFunction(prefix => !Object.keys(localStorage).some(key => key.startsWith(prefix)), prefix);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), externalKey), "preserve");
  const exit = button(page, "Выйти").or(page.getByRole("link", { name: "Выйти", exact: true }));
  await exit.click();
  await page.waitForURL(url => url.pathname === "/admin" && !url.search);
  await stillAnonymous(page);
}

try {
  const page = await newVisitor(1440);
  await stillAnonymous(page);
  await checkEntry(page, "/admin?mode=protected");
  await enter(page);
  await assertAdminNavigation(page, "/admin/demo");
  await assertRetiredAdminRoutes(page, "/admin/demo");
  await checkAdminOverview(page, "demo");
  assert.deepEqual(violations, [], "Demo graphs must not contact the protected dashboard or external counters");
  await page.evaluate(key => localStorage.setItem(key, "preserve"), externalKey);
  const insights = await visit(page, "insights");
  await insights.getByRole("heading", { name: "Доля публикаций" }).waitFor();
  await page.evaluate(() => window.scrollTo(0, 650));
  await page.waitForFunction(() => window.scrollY > 300);
  const rail = page.getByRole("complementary", { name:"Панель управления" });
  assert.equal((await rail.boundingBox()).y, 0, "Admin rail stays visible while scrolling");
  await insights.getByRole("button", { name: "7 дней" }).click();
  await insights.getByRole("article").nth(2).waitFor({ state:"detached" });
  assert.equal(await insights.getByRole("article").count(), 2);
  const design = insights.getByRole("combobox", { name:"Шаблон", exact:true });
  await design.selectOption({ index:1 });
  await insights.getByRole("article").nth(1).waitFor({ state:"detached" });
  assert.equal(await insights.getByRole("article").count(), 1);
  await design.selectOption("");
  await insights.getByRole("article").nth(1).waitFor();
  const csv = page.waitForEvent("download");
  await insights.getByRole("button", { name: "Скачать CSV" }).click();
  assert.match((await csv).suggestedFilename(), /^vowly-demo-templates-.+\.csv$/);
  await visit(page, "overview");
  await invitationAndClients(page);
  await editCatalog(page);
  const phone = await newVisitor(390);
  await enter(phone);
  await assertAdminNavigation(phone, "/admin/demo");
  await checkAdminOverview(phone, "demo");
  await assertActiveCatalog(await visit(phone, "catalog"), "demo");
  await visit(phone, "overview");
  await phone.setViewportSize({ width: 320, height: 844 });
  await assertAdminNavigation(phone, "/admin/demo");
  await checkAdminOverview(phone, "demo");
  await fits(phone, "overview");
  for (const id of Object.keys(labels).filter(id => id !== "overview")) {
    const section = await visit(phone, id);
    if (id === "users") await assertNoClientPlans(section);

    if (id === "projects") {
      await section.getByRole("link", { name:"Редактор", exact:true }).first().click();
      await phone.locator("[data-demo-editor]").waitFor();
      assert.equal(await phone.getByLabel("Имя невесты", { exact:true }).inputValue(), "Варвара");
    }
  }
  await assertActiveCatalog(await visit(phone, "catalog"), "demo");
  await phone.context().close();
  await saved(page, headline);
  await resetAndExit(page);
  await enter(page);
  const fresh = await visit(page, "catalog");
  assert.equal(await fresh.getByText(headline, { exact:true }).count(), 0);
  assert.deepEqual(violations, [], "The demo must not send data or call real services");
  assert.deepEqual(errors, []);
  console.log("PASS demo legacy redirects, active admin navigation/catalog at 320/390/1440, local draft vs. published snapshot, clients, dashboard, isolation, reset and exit");
} finally {
  await browser.close();
}
