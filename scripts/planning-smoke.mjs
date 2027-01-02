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
  await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2", "no"));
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

async function feedback(page) {
  await page.waitForFunction(() => {
    const el = document.activeElement;
    if (!el?.hasAttribute("data-save-feedback")) return false;
    const rect = el.getBoundingClientRect();
    return rect.top >= 0 && rect.top < innerHeight;
  }, undefined, { timeout: 5000 });
  return page.locator("[data-save-feedback]").innerText();
}

async function projectConflict(phone, desktop) {
  // Create from the signed-in page, including its secure loopback session.
  const id = await desktop.evaluate(async data => {
    const response = await fetch("/api/wedding-sites", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
    });
    if (response.status !== 201) throw new Error("Cannot create test project: " + response.status);
    return (await response.json()).id;
  }, {
    theme: "EDITORIAL", templateStyle: "svet", partnerOneName: "Андрей", partnerTwoName: "Варвара",
    weddingDate: new Date().getUTCFullYear() + 2 + "-07-14", ceremonyTime: "16:00",
    modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
  });
  await desktop.goto("/dashboard?project=" + encodeURIComponent(id));
  const links = desktop.locator('#planning a[href^="/dashboard/plan?"]');
  await links.first().waitFor();
  assert.equal(await links.count(), 5);
  await desktop.locator('#planning a[href$="tool=budget"]').click();
  const guests = page => page.getByLabel("Гостей за столом", { exact: true });
  await guests(desktop).fill("41");
  await button(desktop, "Сохранить план").click();
  await desktop.getByText("План сохранён в аккаунте", { exact: true }).waitFor({ timeout: 8000 });
  await phone.goto(desktop.url());
  await guests(phone).waitFor();
  assert.equal(await guests(phone).inputValue(), "41");
  await guests(phone).fill("46");
  await guests(desktop).fill("47");
  await button(desktop, "Сохранить план").click();
  await desktop.getByText("План сохранён в аккаунте", { exact: true }).waitFor();
  const menu = phone.locator('nav a[href$="tool=menu"]');
  await menu.click();
  await button(phone, "Сохранить и выйти").click();
  assert.match(await feedback(phone), /Гостей за столом\s+Сейчас\s+46\s+Сохранено\s+47/);
  assert.ok(await guests(phone).isDisabled());
  await button(phone, "Оставить мою и проверить").click();
  assert.equal(await guests(phone).inputValue(), "46");
  await menu.click();
  await button(phone, "Сохранить и выйти").click();
  await phone.waitForURL(/tool=menu$/);
  await desktop.reload();
  await guests(desktop).waitFor();
  assert.equal(await guests(desktop).inputValue(), "46");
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
  const exit = phone.getByRole("link", { name: "Все инструменты", exact: true });
  const leave = phone.getByRole("dialog", { name: "Изменения не сохранены" });
  await exit.click();
  await leave.getByRole("button", { name: "Сохранить и выйти" }).click();
  await button(phone, "Открыть из кабинета").waitFor();
  assert.match(await feedback(phone), /Торт\s+Сейчас\s+9\s*000 ₽\s+Сохранено\s+10\s*000 ₽/);
  assert.equal(await phone.getByLabel("Торт, ₽").inputValue(), "9000");
  assert.equal(await phone.getByLabel("Торт, ₽").isDisabled(), true);
  await button(phone, "Открыть из кабинета").click();
  assert.equal(await phone.getByLabel("Торт, ₽").inputValue(), "10000");
  await phone.getByLabel("Торт, ₽").fill("11000");
  await phone.route("**/api/planning", route => route.abort(), { times: 1 });
  await exit.click();
  await leave.getByRole("button", { name: "Сохранить и выйти" }).click();
  assert.match(await feedback(phone), /Не удалось сохранить/);
  await phone.route("**/api/planning", route => route.abort(), { times: 1 });
  await button(phone, "Сохранить в кабинете").click();
  assert.match(await feedback(phone), /Не удалось сохранить/);
  assert.equal(await phone.getByLabel("Торт, ₽").inputValue(), "11000");
  await exit.click();
  await leave.getByRole("button", { name: "Сохранить и выйти" }).click();
  await phone.waitForURL(origin.origin + "/tools");
  await phone.locator('main a[href="/tools/budget"]').click();
  await phone.locator("fieldset:enabled").waitFor();
  assert.equal(await phone.getByLabel("Торт, ₽").inputValue(), "11000");
  await phone.getByLabel("Торт, ₽").fill("12000");
  const warnings = [];
  phone.on("dialog", async prompt => {
    warnings.push(prompt.type());
    await prompt.dismiss();
  });
  await phone.goBack({ waitUntil: "commit", timeout: 3000 }).catch(() => {});
  assert.deepEqual(warnings, ["beforeunload"], "browser Back warns before losing changes");
  assert.equal(await phone.getByLabel("Торт, ₽").inputValue(), "12000");
  await button(phone, "Сохранить в кабинете").click();
  await phone.getByText("Сохранено в кабинете", { exact: true }).waitFor();
  await projectConflict(phone, desktop);
  assert.deepEqual(warnings, ["beforeunload"], "saved plans do not ask twice");
  console.log("PASS: browser draft, 12 tools, PNG, project and account conflicts, retry, save and exit, Back");
} finally {
  await browser.close();
}
