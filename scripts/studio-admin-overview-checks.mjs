import assert from "node:assert/strict";

const series = ["Приглашения", "Аккаунты", "Ответы гостей"];
const count = text => Number(text.replace(/\s/gu, ""));
const activeSections = ["overview", "insights", "projects", "users", "logs"];
export const retiredSections = ["analytics", "monetization", "settings", "email", "product"];

export async function assertRetiredAdminRoutes(page, base) {
  for (const id of retiredSections) {
    // Use browser navigation so the protected loopback build keeps its Secure session.
    const path = base + "?section=" + id;
    const [response] = await Promise.all([
      page.waitForResponse(res => res.request().isNavigationRequest() && res.url() === new URL(path,page.url()).href),
      page.goto(path),
    ]);
    assert.ok(response.status() === 307 || response.status() === 308, id + " must redirect to the dashboard");
    const location = new URL(response.headers().location, response.url());
    assert.equal(location.pathname, base, "Legacy URL must stay in the same admin mode");
    assert.equal(location.search, "", "Legacy URL must not keep obsolete section");
    assert.equal(location.hash, id === "analytics" ? "#admin-dynamics" : "");
    assert.equal(location.origin, new URL(response.url()).origin);
  }
  await page.goto(base + "?section=analytics");
  await page.waitForURL(url => url.pathname === base && !url.search);
  await page.getByRole("region", { name: "Динамика", exact: true }).waitFor();
}

function workspaceTarget(href, base) {
  const url = new URL(href);
  if (base === "/admin/dashboard" && url.pathname === "/admin/templates/eshche-kadr") return "templates";
  assert.equal(url.pathname, base);
  return url.searchParams.get("section") ?? "overview";
}

export async function assertAdminNavigation(page, base) {
  const nav = page.getByRole("navigation", { name: "Разделы админки" });
  let mobileMenu;
  if (!(await nav.isVisible())) {
    mobileMenu = page.getByText("Ещё", { exact: true });
    await mobileMenu.click();
  }
  const hrefs = await nav.getByRole("link").evaluateAll(links => links.map(link => link.href));
  if (mobileMenu) hrefs.push(...await page.locator("header > div:has(> details) > a").evaluateAll(
    links => links.map(link => link.href)));
  const expected = base === "/admin/dashboard" ? [...activeSections, "telegram", "templates"] : [...activeSections];
  assert.deepEqual(hrefs.map(href => workspaceTarget(href, base)).sort(), expected.sort(),
    "Show only active admin sections in the navigation");
  if (mobileMenu) await mobileMenu.click();
}

export async function assertNoClientPlans(section) {
  assert.equal(await section.getByRole("combobox").count(), 0, "No subscription plan controls in Clients");
  assert.equal(await section.getByRole("button", { name: /тариф|подписк|промокод|скидк/iu }).count(), 0,
    "Clients should not offer billing actions");
}

const designs = [
  ["Вдвоём", "in-frame"],
  ["Море на двоих", "more-na-dvoih"], ["Оранжерея", "oranzhereya"],
  ["Вспышка", "vspyshka"], ["Свет", "svet"], ["Ещё кадр", "eshche-kadr"], ["На повторе", "na-povtore"], ["Сладко!", "sladko"], ["Бархатный сезон", "barhatny-sezon"], ["Синий час", "siniy-chas"], ["Голубая гортензия", "golubaya-gortenziya"], ["Майская сирень", "mayskaya-siren"], ["Свадебная вечеринка", "svadebnaya-vecherinka"], ["Белое тиснение", "beloe-tisnenie"], ["Резной терем", "reznoy-terem"],
  ["Алый платок", "alyy-platok"],
];
export async function assertActiveCatalog(section, mode) {
  for (const label of ["Музыка", "Шрифты", "Темы", "Палитры", "Медиа"]) {
    assert.equal(await section.getByRole("button", { name: label, exact: true }).count(), 0, "Retired catalog tab: " + label);
  }
  const designTab = section.getByRole("button", { name: "Дизайны", exact: true });
  await designTab.click();
  const collection = section.getByRole("region", { name: "Дизайны приглашений" });
  await collection.waitFor();
  const designNames = await collection.getByRole("heading", { level: 3 }).allTextContents();
  assert.deepEqual(designNames, designs.map(([name]) => name), "Only designs available to couples should be listed");
  for (const [title, slug] of designs) {
    await section.getByRole("heading", { name: title, exact: true }).waitFor();
    const example = section.getByRole("link", { name: "Открыть пример: " + title, exact: true });
    if (mode === "live") assert.equal(await example.getAttribute("href"), "/demo/" + slug);
    else assert.equal(await example.count(), 0, "Do not leave the isolated demo");
  }
  assert.ok(await section.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth <= innerWidth;
  }), "Design cards must fit without page-level horizontal overflow");
  await section.getByRole("button", { name: "Тексты", exact: true }).click();
  await section.getByLabel("Текст приглашения", { exact: true }).waitFor();
}

async function checkDayTable(chart, days) {
  const disclosure = chart.locator("summary").filter({ hasText: "По дням" });
  await disclosure.click();
  const table = chart.getByRole("table", { name: "Динамика по дням" });
  await table.waitFor();
  const rows = await table.locator("tbody tr").evaluateAll(rows => rows.map(row => ({
    date: row.querySelector("time").dateTime,
    counts: [...row.querySelectorAll("td")].map(cell => cell.textContent),
  })));
  assert.equal(rows.length, days, "Every day must be available even when chart bars are grouped");
  const totals = [0, 0, 0];
  for (const [i, row] of rows.entries()) {
    if (i) assert.equal(Date.parse(rows[i - 1].date) - Date.parse(row.date), 86_400_000, "Missing or duplicate day");
    assert.equal(row.counts.length, series.length);
    row.counts.forEach((value, index) => {
      assert.match(value, /^\d[\s\d]*$/u);
      totals[index] += count(value);
    });
  }
  await disclosure.click();
  return totals;
}

export async function checkAdminOverview(page, mode) {
  const dashboard = page.locator('[data-admin-overview="' + mode + '"]');
  await dashboard.waitFor({ timeout: 7500 });
  const area = name => dashboard.getByRole("region", { name, exact: true });
  const base = mode === "demo" ? "/admin/demo" : "/admin/dashboard";
  await dashboard.getByRole("heading", { name: /^Обзор(?: Пара зовёт)?/u, level: 1 }).waitFor();
  const health = area("Состояние сервиса");
  if (mode === "demo") {
    await health.getByText("В демо измерения отключены").waitFor();
    assert.equal(await health.getByRole("link").count(), 0, "Demo must not expose operational tools");
  } else {
    await health.getByText("Доступна", { exact: true }).waitFor();
    assert.match(await health.innerText(), /\d\s*мс/u);
  }
  assert.equal(await area("Быстрые действия").count(), 0);
  assert.equal(await area("Шаблоны").getByRole("link", {name:"Аналитика"}).getAttribute("href"), base + "?section=insights");

  const chart = area("Динамика");
  const periods = chart.getByRole("navigation", { name: "Период графика" });
  const current = periods.locator('[aria-current="page"]');
  assert.equal(await current.innerText(), "30 дней");
  const summary = dashboard.locator('[aria-label="Сводка по платформе"]');
  if (!await summary.isVisible()) await dashboard.getByText("Итоги за всё время", { exact:true }).click();
  await summary.waitFor();
  const allTime = await summary.textContent();
  const controls = chart.getByRole("group", { name: "Показатель графика" });
  for (const days of [7, 90, 30]) {
    const name = days + " дней";
    await periods.getByRole("link", { name, exact: true }).click();
    await page.waitForURL(url => url.pathname === base && url.searchParams.get("period") === String(days)
      && !url.searchParams.has("section"));
    await current.filter({ hasText: name }).waitFor();
    assert.equal(await summary.textContent(), allTime, "Period must not change lifetime totals");
    const totals = await checkDayTable(chart, days);
    assert.ok(totals[0] > 0, "The recently created invitation is missing");
    for (const [index, label] of series.entries()) {
      const option = controls.locator("label").filter({ hasText: label });
      assert.equal(count(await option.locator("strong").innerText()), totals[index], label + " total vs. daily breakdown");
      await option.click();
      assert.ok(await controls.getByRole("radio", { name: label, exact: true }).isChecked());
      if (totals[index]) await controls.getByRole("img", { name: new RegExp("^" + label + ":") }).waitFor();
      else await controls.getByText("Нет событий за этот период").filter({ visible: true }).waitFor();
    }
    assert.ok(await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth <= innerWidth;
    }), mode + " " + days + " days overflows at " + page.viewportSize().width + "px");
  }
}
