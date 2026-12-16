import assert from "node:assert/strict";

const series = ["Приглашения", "Аккаунты", "Ответы гостей"];
const count = text => Number(text.replace(/\s/gu, ""));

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

export async function checkAdminOverview(page, mode, { analytics = false } = {}) {
  const dashboard = page.locator('[data-admin-overview="' + mode + '"]');
  await dashboard.waitFor({ timeout: 7500 });
  const area = name => dashboard.getByRole("region", { name, exact: true });
  const base = mode === "demo" ? "/admin/demo" : "/admin/dashboard";
  const heading = analytics ? /^Аналитика/u : /^Обзор Vowly/u;
  await dashboard.getByRole("heading", { name: heading, level: 1 }).waitFor();
  const health = area("Состояние сервиса");
  if (mode === "demo") {
    await health.getByText("В демо измерения отключены").waitFor();
    assert.equal(await health.getByRole("link").count(), 0, "Demo must not expose operational tools");
  } else {
    await health.getByText("Доступна", { exact: true }).waitFor();
    assert.match(await health.innerText(), /\d\s*мс/u);
  }
  if (!analytics) {
    const links = await area("Быстрые действия").getByRole("link").evaluateAll(links => links.map(link => link.href));
    const targets = links.map(href => {
      const url = new URL(href);
      assert.equal(url.origin, new URL(page.url()).origin);
      if (mode === "live" && url.pathname === "/admin/visual-editor") return "editor";
      assert.equal(url.pathname, base);
      return url.searchParams.get("section");
    });
    for (const id of ["projects", "users", "analytics", "editor", "settings", "logs"]) assert.ok(targets.includes(id), id);
  }

  const chart = area("Динамика");
  const periods = chart.getByRole("navigation", { name: "Период графика" });
  const current = periods.locator('[aria-current="page"]');
  assert.equal(await current.innerText(), "30 дней");
  const allTime = await area("Сводка по платформе").innerText();
  const controls = chart.getByRole("group", { name: "Показатель графика" });
  for (const days of [7, 90, 30]) {
    const name = days + " дней";
    await periods.getByRole("link", { name, exact: true }).click();
    await page.waitForURL(url => url.pathname === base && url.searchParams.get("period") === String(days)
      && (url.searchParams.get("section") ?? "overview") === (analytics ? "analytics" : "overview"));
    await current.filter({ hasText: name }).waitFor();
    assert.equal(await area("Сводка по платформе").innerText(), allTime, "Period must not change lifetime totals");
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
