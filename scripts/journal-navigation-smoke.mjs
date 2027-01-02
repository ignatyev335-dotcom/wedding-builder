import assert from "node:assert/strict";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(["localhost", "127.0.0.1", "parazovet.ru"].includes(origin.hostname));
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined });

try {
  const page = await browser.newPage({ baseURL: origin.origin, locale: "ru-RU", reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2", "no"));
  await page.route("**/*", route => ["GET", "HEAD", "OPTIONS"].includes(route.request().method())
    && new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const menu = page.getByRole("search").locator("details");
  const trigger = menu.locator("summary");
  const field = page.getByRole("searchbox");
  const active = () => menu.evaluate(el => el.querySelector("button:focus")?.value);
  const topic = "История и обычаи";

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width < 375 ? 568 : 900 });
    await page.goto("/articles");
    await trigger.click();
    await menu.getByRole("button", { name: topic }).click();
    await page.waitForURL(u => u.searchParams.get("topic") === topic);
    await page.evaluate(() => document.fonts.ready);
    const label = trigger.locator("span:visible");
    assert.ok(await label.evaluate(el => el.scrollWidth <= el.clientWidth + 1), "full topic label");
    assert.equal(await label.innerText(), width > 1220 ? "Все темы" : topic);
    if (width > 1220) assert.equal(await page.getByRole("button", { name: topic, pressed: true }).count(), 1);
    assert.ok(await field.evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 16));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await trigger.press("ArrowDown");
    assert.equal(await active(), topic);
    await page.keyboard.press("End");
    assert.ok(await menu.evaluate(el => el.querySelector("button:focus") === el.querySelector("button:last-child")));
    if (width === 320) {
      await page.keyboard.press("Enter");
      await page.waitForURL(u => u.searchParams.get("topic") !== topic);
      await trigger.click();
      await page.waitForFunction(() => {
        const chosen = document.querySelector("form details[open] button[aria-pressed=true]");
        return chosen && chosen.getBoundingClientRect().bottom <= chosen.parentElement.getBoundingClientRect().bottom;
      });
      await menu.getByRole("button", { name: topic }).click();
      await page.waitForURL(u => u.searchParams.get("topic") === topic);
      await trigger.press("ArrowDown");
    }
    await page.keyboard.press("Home");
    assert.equal(await active(), "");
    await page.keyboard.press("Escape");
    assert.ok(await menu.evaluate(el => !el.open && el.querySelector("summary") === document.activeElement));

    await field.fill("свадьба");
    await field.press("Enter");
    await page.waitForURL(u => u.searchParams.get("q") === "свадьба");
    assert.equal(new URL(page.url()).searchParams.get("topic"), topic);
    await page.getByRole("status").filter({ hasText: /Найдено:/ }).waitFor();
    await page.getByRole("link", { name: "Сбросить фильтры" }).click();
    await page.waitForURL(u => !u.search);
    await page.locator("main a[rel=next]").click();
    await page.waitForURL(u => u.searchParams.get("page") === "2");
    await page.getByText("Перейти к странице", { exact: true }).click();
    await page.getByRole("link", { name: "Страница 3", exact: true }).click();
    await page.waitForURL(u => u.searchParams.get("page") === "3");

    for (const slug of ["svadba-vdvoem", "avgust-sumerki", "dinner-guest-count"]) {
      await page.goto("/articles/" + slug);
      await page.evaluate(() => document.fonts.ready);
      const aligned = await page.locator("article").evaluate(article => {
        const text = article.querySelector("header ~ div > p").getBoundingClientRect();
        const figures = [...article.querySelectorAll("figure")];
        return document.documentElement.scrollWidth <= innerWidth && figures.length > 0 && figures.every(el => {
          const bounds = el.getBoundingClientRect();
          return Math.abs(bounds.left - text.left) <= 1 && Math.abs(bounds.right - text.right) <= 1;
        });
      });
      assert.ok(aligned, slug + " figures and prose must align at " + width);
    }
  }
  assert.deepEqual(errors, []);
  console.log("PASS journal: direct topic selection, keyboard, search, reset, pages and photo widths.");
} finally {
  await browser.close();
}
