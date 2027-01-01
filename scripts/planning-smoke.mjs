import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";

const origin = new URL(process.argv[2]);
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && process.env.VOWLY_DISPOSABLE_DB === "1", "Use an isolated local database");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH });
const account = { identity: randomUUID() + "@example.test", password: randomUUID() };
async function open(width) {
  const page = await browser.newPage({ baseURL: origin.origin, viewport: { width, height: 840 } });
  page.setDefaultTimeout(90000);
  await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v1", "no"));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  return page;
}
const button = (page, name) => page.getByRole("button", { name, exact: true }).first();
async function save(page) {
  await button(page, "Сохранить").click();
  await page.getByText("Сохранено в кабинете", { exact: true }).waitFor();
}
async function auth(page, mode) {
  const res = await page.request.post("/api/auth/password", { data: { ...account, mode, acceptedTerms: true } });
  assert.equal(res.status(), mode === "login" ? 200 : 201);
}
async function fit(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
}

try {
  const phone = await open(360);
  await phone.goto("/tools/budget");
  await phone.getByLabel("Гостей за столом").fill("40");
  await phone.getByLabel("Меню на гостя").fill("3000");
  await phone.getByLabel("Обслуживание").fill("10");
  await phone.getByLabel("Новая статья расходов").fill("Торт");
  await button(phone, "Добавить расход").click();
  await phone.getByLabel("Торт, ₽").fill("8000");
  await phone.getByLabel("Резерв сметы").fill("10");
  assert.match(await phone.locator("#plan-result").innerText(), /154\s*000 ₽/);
  assert.match(await phone.locator("#plan-result").innerText(), /К оплате: 140\s*000 ₽/);
  await phone.getByLabel("Резерв сметы").clear();
  await phone.reload();
  assert.equal(await phone.getByLabel("Торт, ₽").inputValue(), "8000");
  await phone.getByText("Войти и сохранить").click();
  await phone.waitForURL(/login\?next=/);
  // Follow the same registration route as a visitor instead of navigating back by hand.
  const register = phone.getByRole("link", { name: "Регистрация", exact: true });
  assert.equal(new URL(await register.getAttribute("href"), origin).searchParams.get("next"), "/tools/budget");
  await register.click();
  await phone.waitForURL(/mode=register/);
  await phone.locator('[name="acceptedTerms"]').waitFor();
  await phone.locator("#identity").fill(account.identity);
  await phone.locator("#password").fill(account.password);
  await phone.locator('[name="acceptedTerms"]').check();
  await button(phone, "Создать аккаунт").click();
  await phone.waitForURL(origin.origin + "/tools/budget");
  await button(phone, "Открыть черновик").click();
  await save(phone);
  await fit(phone);
  await phone.goto("/tools/drinks");
  await button(phone, "Вода и сок для всех из сметы (40)").click();
  await phone.getByLabel("Только безалкогольные напитки").check();
  await phone.getByLabel("Цена за бутылку").first().fill("100");
  await phone.getByText(/По указанным ценам: 2\s000/).first().waitFor();
  await save(phone);
  await fit(phone);
  await phone.goto("/tools/checklist");
  await phone.getByLabel("Задать сроки для отдельных дел").check();
  await phone.getByLabel("Срок: Выбрать дату").fill("2028-03-10");
  await phone.getByLabel("Новое дело").fill("Выбрать торт");
  await button(phone, "Добавить дело").click();
  await phone.getByLabel("Срок: Выбрать торт").fill("2028-03-16");
  await phone.getByText("Выбрать торт", { exact: true }).click();
  await save(phone);
  await fit(phone);
  await phone.goto("/tools/palette");
  await button(phone, "Закрепить оттенок 1").click();
  await button(phone, "Вишня").click();
  await phone.getByText("Ввести коды цветов").click();
  await phone.getByLabel("Цвет 5", { exact: true }).fill("Ab4310");
  await save(phone);
  await fit(phone);
  const download = phone.waitForEvent("download");
  await button(phone, "Скачать палитру PNG").click();
  assert.equal((await download).suggestedFilename(), "palitra.png");

  const cases = {
    venues: ["Меню на человека", "2000", /80\s*000 ₽/],
    payments: ["Сумма, ₽", "3500", /3\s*500 ₽/],
    seating: ["Мест за столом", "10", /Стол 4/],
    transfer: ["Пассажирских мест", "20", /рейсов: 2/],
    menu: ["На человека, г", "200", /Закуски: 18/],
    cake: ["Порция, г", "200", /8 кг/],
    timeline: ["Начало дня", "23:55", /00:25/],
    photos: ["Сюжет 1", "На качелях", /На качелях/],
  };
  for (const [tool, [field, value, result]] of Object.entries(cases)) {
    await phone.goto("/tools/" + tool);
    await phone.locator("fieldset:enabled").waitFor();
    if (["venues", "seating", "transfer", "menu", "cake"].includes(tool)) {
      await button(phone, "Взять число гостей из сметы (40)").click();
    }
    await phone.getByLabel(field, { exact: tool === "photos" }).first().fill(value);
    if (tool === "timeline") {
      await button(phone, "Ниже: Сбор гостей").click();
      assert.equal(await phone.getByLabel("Событие 1").inputValue(), "Церемония");
    }
    if (tool === "seating") {
      await button(phone, "Добавить компанию").click();
      await phone.getByLabel("Компания 1", { exact: true }).fill("Друзья");
    }
    assert.match(await phone.locator("#plan-result").innerText(), result);
    await save(phone);
    await fit(phone);
  }
  await phone.goto("/tools");
  await button(phone, "Банкет").click();
  assert.equal(await phone.locator('main a[href^="/tools/"]').count(), 4);
  await button(phone, "Начатые (12)").click();
  assert.equal(await phone.locator('main a[href^="/tools/"]').count(), 12);
  await fit(phone);

  const desktop = await open(1366);
  await auth(desktop, "login");
  await desktop.goto("/dashboard");
  await desktop.locator("#planning").getByText(/140\s000/).waitFor();
  assert.equal(await desktop.locator("#planning a small").count(), 12);
  for (const [tool, [field, value, result]] of Object.entries(cases)) {
    await desktop.goto("/tools/" + tool);
    await desktop.locator("fieldset:enabled").waitFor();
    assert.equal(await desktop.getByLabel(field).first().inputValue(), value, tool);
    assert.match(await desktop.locator("#plan-result").innerText(), result);
    await fit(desktop);
  }
  await desktop.goto("/tools/checklist");
  await desktop.locator("fieldset:enabled").waitFor();
  assert.equal(await desktop.getByLabel("Срок: Выбрать дату").inputValue(), "2028-03-10");
  assert.equal(await desktop.getByLabel("Срок: Выбрать торт").inputValue(), "2028-03-16");
  assert.equal(await desktop.getByRole("checkbox", { name: "Выбрать торт" }).isChecked(), true);
  await desktop.goto("/tools/palette");
  await desktop.locator("fieldset:enabled").waitFor();
  assert.equal(await desktop.getByLabel("Оттенок 1", { exact: true }).inputValue(), "#eee6d4");
  assert.equal(await desktop.getByLabel("Оттенок 2", { exact: true }).inputValue(), "#d2a4a2");
  assert.equal(await desktop.getByLabel("Оттенок 5", { exact: true }).inputValue(), "#ab4310");
  await desktop.goto("/tools/drinks");
  await desktop.locator("fieldset:enabled").waitFor();
  assert.equal(await desktop.getByLabel("Только безалкогольные напитки").isChecked(), true);
  assert.equal(await desktop.getByLabel("Человек").first().inputValue(), "40");
  await desktop.goto("/tools/budget");
  await desktop.locator("fieldset:enabled").waitFor();
  assert.equal(await desktop.getByLabel("Торт, ₽").inputValue(), "8000");
  await phone.goto("/tools/budget");
  await phone.getByLabel("Торт, ₽").fill("9000");
  await desktop.getByLabel("Торт, ₽").fill("10000");
  await save(desktop);
  await button(phone, "Сохранить").click();
  await button(phone, "Открыть из кабинета").click();
  assert.equal(await phone.getByLabel("Торт, ₽").inputValue(), "10000");
  console.log("PASS: browser draft, twelve saved tools, PNG, second device and collision");
} finally {
  await browser.close();
}
