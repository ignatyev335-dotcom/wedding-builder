import assert from "node:assert/strict";
import { chromium } from "playwright";

const { origin, hostname } = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(["127.0.0.1", "localhost"].includes(hostname) || origin === "https://parazovet.ru");
const labels = {
  venues: "Площадка 1",
  payments: "Срок оплаты",
  timeline: "Начало дня",
  transfer: "Пассажирских мест",
  menu: "Заказ для ресторана",
  cake: "Условия кондитера",
  seating: "Кого посадить вместе",
  photos: "До церемонии",
  budget: "Гостей за столом",
  drinks: "Запас на все напитки, %",
  checklist: "Выбрать дату",
  palette: "Сочетания оттенков",
};
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined });
try {
  for (const width of [320, 1440]) {
    const viewport = { width, height: 840 };
    const html = await browser.newPage({ viewport, javaScriptEnabled: false });
    const page = await browser.newPage({ viewport, locale: "ru-RU" });
    const writes = [];
    const dialog = page.getByRole("dialog", { name: "Изменения не сохранены" });
    const exit = page.getByRole("link", { name: "Все инструменты", exact: true });
    const cancelExit = async () => {
      await exit.click();
      await dialog.waitFor({ timeout: 5000 });
      assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth));
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.ok(await exit.evaluate(el => document.activeElement === el));
    };
    let mode = "blocked";
    await page.route("**/*", route => {
      const request = route.request();
      if (request.method() !== "GET") {
        if (new URL(request.url()).pathname === "/api/planning") writes.push(request.method());
        return route.abort();
      }
      if (request.url() === origin + "/api/planning") {
        if (mode === "guest") return route.fulfill({ status: 401 });
        if (mode === "account") return route.fulfill({ json: {
          owner: "test", plans: { budget: { revision: 1, values: { 1: "33" } } },
        } });
        return route.abort();
      }
      return new URL(request.url()).origin === origin ? route.continue() : route.abort();
    });
    const key = "parazovet:planning:v1:budget";
    await page.addInitScript(k => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ 1: "17" }));
    }, key);
    for (const [tool, label] of Object.entries(labels)) {
      const url = origin + "/tools/" + tool;
      await html.goto(url, { waitUntil: "domcontentloaded" });
      assert.ok((await html.locator("main").innerText()).includes(label), tool + " missing from initial HTML");
      await page.goto(url, { waitUntil: "domcontentloaded" });
      const form = page.locator("main [data-tool]");
      await form.getByText(/без сохранения/i).first().waitFor();
      assert.ok((await form.innerText()).includes(label));
      assert.equal(await form.locator("fieldset input").first().isEnabled(), true);
      assert.equal(await form.getByText("Сохранить", { exact: true }).count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      if (tool === "budget") {
        const guests = page.getByLabel(label);
        assert.equal(await guests.inputValue(), "");
        await guests.fill("12");
        await page.getByLabel("Меню на гостя, ₽").fill("2500");
        assert.match(await page.locator("#plan-result").innerText(), /30\s*000 ₽/);
        await cancelExit();
        assert.equal(await guests.inputValue(), "12");
        assert.equal(await page.evaluate(k => localStorage.getItem(k), key), JSON.stringify({ 1: "17" }));
        await exit.click();
        assert.equal(await dialog.getByText("Сохранить и выйти").count(), 0);
        await dialog.getByRole("button", { name: "Выйти без сохранения" }).click();
        await page.waitForURL(origin + "/tools");
      }
    }
    for (mode of ["guest", "account"]) {
      await page.goto(origin + "/tools/budget", { waitUntil: "domcontentloaded" });
      const guests = page.getByLabel(labels.budget);
      await page.locator("main fieldset:not([disabled])").waitFor();
      assert.equal(await guests.inputValue(), mode === "guest" ? "17" : "33");
    }
    const guests = page.getByLabel(labels.budget);
    await guests.fill("41");
    if (width < 860) {
      await page.locator('a[href="#plan-result"]').click();
      assert.equal(await dialog.isVisible(), false, "local anchors keep the plan open");
    }
    await cancelExit();
    assert.equal(await guests.inputValue(), "41");
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    assert.ok(await page.locator("body > div > footer a").evaluateAll(links => links.length > 0 && links.every(link => {
      const r = link.getBoundingClientRect();
      return link.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    })), "footer links remain reachable without answering the cookie prompt");
    await page.locator('footer a[href="/articles"]').click();
    await dialog.getByRole("button", { name: "Вернуться к расчёту" }).click();
    assert.ok(await page.locator('footer a[href="/articles"]').evaluate(el => document.activeElement === el));
    assert.equal(await guests.inputValue(), "41");
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), JSON.stringify({ 1: "17" }));
    await exit.click();
    await dialog.getByRole("button", { name: "Выйти без сохранения" }).click();
    await page.waitForURL(origin + "/tools");
    mode = "guest";
    await page.locator('main a[href="/tools/budget"]').click();
    await page.locator("main fieldset:not([disabled])").waitFor();
    await guests.fill("42");
    await exit.click();
    await page.waitForURL(origin + "/tools");
    assert.equal(await page.evaluate(k => JSON.parse(localStorage.getItem(k))[1], key), "42");
    assert.deepEqual(writes, []);
    await html.close();
    await page.close();
    console.log("Public tools OK at", width);
  }
} finally {
  await browser.close();
}
