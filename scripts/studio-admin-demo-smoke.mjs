// Password-free demo only: no production credentials, real records or writes.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { checkAdminOverview } from "./studio-admin-overview-checks.mjs";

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
  visitor.setDefaultTimeout(7500);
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
  for (const resource of ["/admin/dashboard?section=projects", "/admin/visual-editor"]) {
    const response = await page.request.get(resource, { maxRedirects: 0 });
    assert.equal(response.status(), 307, resource);
    assert.equal(response.headers().location, "/admin");
  }
}

async function enter(page) {
  await page.goto("/admin");
  const entry = page.getByRole("link", { name: "Войти без пароля", exact: true })
    .or(page.getByRole("button", { name: "Войти без пароля", exact: true }));
  assert.equal(await entry.count(), 1, "The admin entry needs one password-free demo action");
  assert.equal(await page.locator('input[type="password"]').count(), 0);
  await fits(page, "entry");
  await entry.click();
  await page.waitForURL(url => url.pathname === "/admin/demo");
  await page.locator('[data-admin-section="overview"]').waitFor();
  await page.getByText(/Тестовый режим/).first().waitFor();
  await stillAnonymous(page);
}

const labels = {
  overview: "Обзор", projects: "Приглашения", users: "Клиенты", analytics: "Аналитика",
  catalog: "Каталог", product: "Продукт", monetization: "Тарифы и промокоды", email: "Письма",
  settings: "Интеграции", logs: "Журнал действий", editor: "Редактор приглашений",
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
  const nav = page.getByRole("navigation", { name: "Разделы админки" });
  if (!await nav.isVisible()) await page.getByText("Разделы", { exact: true }).click();
  const link = nav.getByRole("link", { name: labels[id], exact: true });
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
const headline = "Летняя веранда";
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
  const firstName = editor.getByLabel("Первое имя", { exact: true });
  assert.equal(await firstName.inputValue(), "Варвара");
  await firstName.fill("Александра");
  await button(editor, "Сохранить черновик").click();
  await saved(page, "Александра");
  await page.reload();
  const preview = editor.locator("#demo-preview");
  await preview.getByRole("heading", { name: "Александра и Степан" }).waitFor();
  await button(editor, "Сравнить с публикацией").click();
  await preview.getByRole("heading", { name: "Варвара и Степан" }).waitFor();
  await editor.getByRole("link", { name: "К приглашениям" }).click();
  await search.fill("Александра");
  assert.equal(await rows.count(), 1);
  await button(rows, "Обновить публикацию").click();
  await rows.getByRole("link", { name: "Редактор", exact: true }).click();
  await button(editor, "Сравнить с публикацией").click();
  await preview.getByRole("heading", { name: "Александра и Степан" }).waitFor();

  await visit(page, "projects");
  await button(rows.filter({ hasText: "Таисия и Михаил" }), "Опубликовать в демо").click();
  const totals = await visit(page, "analytics");
  await totals.getByText("2 опубликовано из 3 созданных.", { exact: true }).waitFor();
  await checkAdminOverview(page, "demo", { analytics: true });
  await totals.getByText("2 опубликовано из 3 созданных.", { exact: true }).waitFor();
  const clients = await visit(page, "users");
  const plan = clients.getByRole("combobox", { name: "Тариф: Варвара" });
  assert.equal(await plan.inputValue(), "PREMIUM");
  await plan.selectOption("FREE");
  await visit(page, "overview");
  await visit(page, "users");
  assert.equal(await plan.inputValue(), "FREE");
}

async function editSettings(page) {
  const product = await visit(page, "product");
  const title = product.getByLabel("Главный заголовок", { exact: true });
  const seed = await title.inputValue();
  assert.ok(seed && seed !== headline);
  await title.fill(headline);
  await button(product, "Сохранить экран").click();
  await saved(page, headline);
  await page.reload();
  await title.waitFor();
  await page.waitForFunction(value => [...document.querySelectorAll("input,textarea")].some(el => el.value === value), headline);
  assert.equal(await title.inputValue(), headline);

  const mail = await visit(page, "email");
  const subject = "Ждём вас в июне";
  await mail.getByLabel("Тема письма", { exact: true }).fill(subject);
  await mail.getByLabel("Текст письма", { exact: true }).fill("Начало в 18:00. Встретимся в саду.");
  await button(mail, "Сохранить шаблон").click();
  await saved(page, subject);
  const settings = await visit(page, "settings");
  assert.equal(await settings.locator('input[type="password"]').count(), 0);
  const telegram = settings.getByRole("checkbox", { name: /Telegram/ });
  await telegram.check();
  await button(settings, "Показать пример").click();
  await settings.getByText(/В чате организатора/).waitFor();
  await visit(page, "email");
  assert.equal(await mail.getByLabel("Тема письма", { exact: true }).inputValue(), subject);
  await visit(page, "settings");
  assert.ok(await telegram.isChecked());
  return seed;
}

async function catalogAndPromos(page) {
  const catalog = await visit(page, "catalog");
  const text = "Свадьба у озера";
  await catalog.getByLabel("Название", { exact: true }).fill(text);
  await catalog.getByLabel("Текст приглашения", { exact: true }).fill("Соберёмся все у озера.");
  await button(catalog, "Добавить материал").click();
  await saved(page, text);
  const row = catalog.locator("article").filter({ hasText: text });
  await button(row, "Отключить").click();
  for (const tab of ["Музыка", "Шрифты", "Темы", "Медиа", "Тексты"]) {
    await button(catalog, tab).click();
    await fits(page, tab);
  }
  await button(row, "Включить").waitFor();
  const commerce = await visit(page, "monetization");
  const code = "JUNE25";
  await commerce.getByLabel("Промокод", { exact: true }).fill(code);
  await commerce.getByLabel("Скидка, %", { exact: true }).fill("25");
  await button(commerce, "Создать промокод").click();
  await saved(page, code);
  const promo = commerce.locator("article").filter({ hasText: code });
  await commerce.getByLabel("Код для проверки", { exact: true }).fill(code);
  await commerce.getByLabel("Сумма, ₽", { exact: true }).fill("2000");
  await button(commerce, "Проверить скидку").click();
  await commerce.getByText(/Скидка 25%: 500\s*₽. Итог: 1\s?500\s*₽/u).waitFor();
  await button(promo, "Отключить").click();
  await button(commerce, "Проверить скидку").click();
  await commerce.getByText("Промокод отключён.", { exact: true }).waitFor();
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
  await enter(page);
  await checkAdminOverview(page, "demo");
  assert.deepEqual(violations, [], "Demo graphs must not contact the protected dashboard or external counters");
  await page.evaluate(key => localStorage.setItem(key, "preserve"), externalKey);
  await invitationAndClients(page);
  const original = await editSettings(page);
  await catalogAndPromos(page);
  const phone = await newVisitor(390);
  await enter(phone);
  await checkAdminOverview(phone, "demo");
  await phone.setViewportSize({ width: 320, height: 844 });
  await checkAdminOverview(phone, "demo");
  await fits(phone, "overview");
  for (const id of Object.keys(labels).filter(id => id !== "overview")) {
    const section = await visit(phone, id);
    if (id === "product") assert.equal(await section.getByLabel("Главный заголовок", { exact: true }).inputValue(), original);
    if (id === "users") assert.equal(await section.getByRole("combobox", { name: "Тариф: Варвара" }).inputValue(), "PREMIUM");
    if (id === "editor") assert.equal(await section.getByLabel("Первое имя", { exact: true }).inputValue(), "Варвара");
  }
  await phone.context().close();
  await saved(page, headline);
  await resetAndExit(page);
  await enter(page);
  const fresh = await visit(page, "product");
  assert.equal(await fresh.getByLabel("Главный заголовок", { exact: true }).inputValue(), original);
  assert.deepEqual(violations, [], "The demo must not send data or call real services");
  assert.deepEqual(errors, []);
  console.log("PASS password-free entry, protected admin, 7/30/90-day demo graphs, browser-local workflows, isolation, 320/390px navigation, reset and exit");
} finally {
  await browser.close();
}
