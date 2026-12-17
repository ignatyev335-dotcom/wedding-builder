import assert from "node:assert/strict";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname));
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  for (const width of [320, 390, 1440]) {
    const height = width === 320 ? 680 : 844;
    const page = await browser.newPage({ viewport: {width,height}, locale:"ru-RU", reducedMotion:"reduce" });
    page.setDefaultTimeout(7500);
    await page.goto(new URL("/create", origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    const names = page.locator('input[name="partnerOneName"]');
    const field = await names.boundingBox();
    assert.ok(field && field.y + field.height <= height, "the first mobile field is visible without scrolling");
    const fitting = page.locator("[data-current-fitting]");
    await fitting.waitFor();
    assert.equal(await fitting.getAttribute("data-current-fitting"), "in-frame");
    assert.equal(await fitting.locator("[data-photo-composer]").count(), 1);
    assert.ok(await fitting.locator('button[aria-label="Увеличить пример"]').evaluate((button) => {
      const zoom = button.querySelector('span[aria-hidden="true"]:has(svg)').getBoundingClientRect();
      const names = button.querySelector("[data-photo-names]").getBoundingClientRect();
      return zoom.bottom <= names.top || zoom.top >= names.bottom || zoom.left >= names.right || zoom.right <= names.left;
    }), "the zoom icon should not cover the names in a compact preview");
    assert.equal(await page.locator('[data-create-style-picker]').getAttribute("open"), null);
    await names.fill("Лада");
    await page.locator('input[name="partnerTwoName"]').fill("Глеб");
    await page.locator('input[name="weddingDate"]').fill("2031-07-14");
    assert.match(await fitting.textContent(), /Лада/);
    await page.getByRole("button", {name:"Сменить шаблон",exact:true}).click();
    const choices = page.locator('[data-create-style-picker] input[name="theme"]');
    const catalog = ["in-frame", "red-window", "minimal-whisper", "villa-toscana"];
    assert.deepEqual(await choices.evaluateAll(items => items.map(el => el.value)), catalog);
    assert.ok(await choices.first().evaluate(input => input.closest("label").getBoundingClientRect().top ===
      input.closest("label").nextElementSibling.getBoundingClientRect().top), "both choices fit on one row");
    await page.locator('label:has(input[name="theme"][value="red-window"])').click();
    assert.equal(await fitting.getAttribute("data-current-fitting"), "red-window");
    assert.equal(await fitting.locator('[data-invitation-cover="red-window"]').count(), 1);
    assert.equal(await names.inputValue(), "Лада");
    await page.getByRole("button", {name:"К именам и дате",exact:true}).click();
    assert.equal(await page.locator('[data-create-style-picker]').getAttribute("open"), null);
    await page.getByRole("button", {name:"Увеличить пример",exact:true}).click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.match(await dialog.textContent(), /Лада/);
    await page.keyboard.press("Escape");
    assert.equal(await dialog.count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    await page.goto(new URL("/create?theme=vowly-midnight", origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    assert.equal(await fitting.getAttribute("data-current-fitting"), "midnight");
    assert.equal(await choices.count(), catalog.length + 1, "a legacy link adds only the requested style");
    assert.equal(await choices.last().inputValue(), "midnight");
    assert.equal(await choices.last().isChecked(), true);
    await page.getByRole("button", {name:"Сменить шаблон",exact:true}).click();
    await page.locator('label:has(input[name="theme"][value="in-frame"])').click();
    assert.equal(await fitting.locator("[data-photo-composer]").count(), 1);
    await page.locator('label:has(input[name="theme"][value="midnight"])').click();
    assert.equal(await fitting.getAttribute("data-current-fitting"), "midnight");
    await page.close();
  }
} finally { await browser.close(); }
console.log("PASS first-screen form, live fitting, catalog styles, legacy links, focus return and larger preview");
