import assert from "node:assert/strict";
import { createLegacyFixture } from "./studio-legacy-fixture.mjs";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive:true });
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined,
  args: ["--no-sandbox", "--disable-gpu", "--renderer-process-limit=3"] });
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, locale:"ru-RU", reducedMotion:"reduce" });
    await page.route("**/api/geocode?*", route => route.fulfill({ json:{ suggestions:[
      { address:"Москва, Тестовая улица, 7", latitude:55.751244, longitude:37.618423, provider:"qa" },
    ] } }));
    await page.goto(new URL("/create?theme=garden-plan", origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    await page.locator('input[name="partnerOneName"]').fill("Лада");
    await page.locator('input[name="partnerTwoName"]').fill("Глеб");
    await page.locator('input[name="weddingDate"]').fill("2031-07-14");
    await page.locator('input[name="acceptedTerms"]').check();
    await createLegacyFixture(page, undefined, { classic: true });
    await page.locator('[data-studio-tab="details"]').click();
    const panel = page.locator('[data-studio-page="content"]');
    assert.equal(await panel.getByRole("button",{name:"Тексты и все настройки разделов"}).count(),0,"No second version of the content editor");
    const section = async (code) => {
      const row = panel.locator('[data-studio-block="' + code + '"]');
      const toggle = row.locator("button[aria-expanded]").first();
      if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
      return row;
    };
    await (await section("WELCOME")).getByText("Подобрать текст", {exact:true}).click();
    const invitation = panel.locator("textarea").and(panel.getByLabel("Обращение к гостям"));
    assert.equal(await invitation.count(),1);
    const previousText = await invitation.inputValue();
    const texts = panel.locator("dialog[open]");
    await texts.locator("select").selectOption("funny");
    const option = texts.locator("[data-ready-text]").first();
    const sample = await option.textContent();
    await option.click();
    assert.equal(await invitation.inputValue(),previousText,"browsing samples does not replace the draft");
    await texts.getByRole("button",{name:"Заменить текст",exact:true}).click();
    assert.equal(await invitation.inputValue(),sample);
    await panel.getByRole("button",{name:"Вернуть свой текст",exact:true}).click();
    assert.equal(await invitation.inputValue(),previousText);
    await (await section("WISHLIST")).getByText("Список подарков и ссылки", {exact:true}).click();
    await panel.getByRole("button",{name:"Добавить подарок"}).click();
    await panel.getByLabel("Название подарка").fill("Книга");
    await panel.getByLabel("Ссылка на подарок").fill("https://example.test/gift");
    assert.equal(await panel.locator("label").filter({has:page.getByText("Пожелания",{exact:true})}).locator("textarea").count(),1);
    await (await section("DRESS_CODE")).getByText("Палитры и примеры образов",{exact:true}).click();
    await panel.getByRole("button",{name:"Пыльная роза"}).click();
    assert.equal(await panel.getByLabel("Цвет 1",{exact:true}).count(),1);
    const show = panel.locator('[data-block-switch="COORDINATOR"]');
    if (await show.getAttribute("aria-checked") === "false") await show.click();
    const coordinator = await section("COORDINATOR");
    await coordinator.getByLabel("Имя координатора").fill("Анна");
    await coordinator.getByLabel("Телефон", {exact:true}).fill("8 (999) 123-45-67");
    assert.equal(await coordinator.getByLabel("Должность").count(),1);
    assert.equal(await coordinator.locator("details").count(),0);
    assert.equal(await coordinator.getByLabel(/WhatsApp|Telegram/).count(),0);
    assert.deepEqual(await page.locator('#studio-preview a:is([href^="tel:"],[href^="sms:"])').evaluateAll(links => links.map(a=>a.getAttribute("href"))),
      ["tel:+79991234567", "sms:+79991234567"]);
    const map = await section("MAP");
    assert.equal(await page.locator('input[name="venueName"]').count(),1);
    assert.equal(await page.locator('input[name="venueAddress"]').count(),1);
    assert.equal(await map.getByLabel("Время церемонии", {exact:true}).count(),0);
    assert.equal(await map.getByLabel("Добавить фото площадки", {exact:true}).count(),1);
    await panel.getByLabel("Адрес",{exact:true}).fill("Тестовая");
    await panel.getByRole("button",{name:"Москва, Тестовая улица, 7",exact:true}).click();
    assert.equal(await panel.getByLabel("Адрес",{exact:true}).inputValue(),"Москва, Тестовая улица, 7");
    await panel.getByText("Координаты",{exact:true}).click();
    assert.equal(await panel.getByLabel("Широта").inputValue(),"55.751244");
    await panel.getByLabel("Широта").fill("55.751244");
    await panel.getByLabel("Долгота").fill("37.617000");
    await panel.getByLabel("Долгота").blur();
    const id = new URL(page.url()).pathname.split("/").at(-1);
    await page.waitForFunction(async (siteId) => {
      const response = await fetch("/api/wedding-sites/" + siteId, { cache:"no-store" });
      if (!response.ok) return false;
      const body = await response.text();
      return ["Книга","8 (999) 123-45-67","Москва, Тестовая улица, 7","37.617"].every(value => body.includes(value));
    },id,{ polling:250, timeout:8000 });
    assert.equal(await panel.getByLabel("Название площадки").count(),1);
    if (shots) await page.screenshot({path:shots + "/" + width + "-content.jpg"});
    assert.equal(await (await section("COUNTDOWN")).getByRole("button",{name:"Оформление таймера"}).count(),0);
    await page.locator('[data-studio-tab="design"]').click();
    await page.locator('[data-design-tab="date"]').click();
    const timer = page.locator('details[data-mixer="timerStyle"]');
    if (!await timer.evaluate(el=>el.open)) await timer.locator("summary").click();
    assert.equal(await timer.count(),1,"One style selector, in Design → Дата");
    assert.ok(await page.locator("[data-studio-page]").evaluate(el=>el.scrollWidth <= el.clientWidth + 1));
    if (shots) await page.screenshot({path:shots + "/" + width + "-timer.jpg"});
    await page.locator('[data-design-tab="decor"]').click();
    const advanced = page.locator('[data-studio-decor]');
    await advanced.waitFor();
    assert.equal(await page.locator("[data-editor-theme]").count(),0);
    for (const id of ["palette","fonts","mask","cards"]) {
      await advanced.locator('[data-decor-group="'+id+'"]').waitFor();
      assert.ok(await advanced.evaluate(el=>el.scrollWidth <= el.clientWidth + 1),id);
    }
    if (shots) await page.screenshot({path:shots + "/" + width + "-advanced.jpg"});
    await page.locator('[data-studio-tab="details"]').click();
    await (await section("RSVP")).getByRole("button",{name:"Настроить анкету гостей"}).click();
    const guest = page.locator('[data-studio-page="guests"]');
    await guest.locator('#guest-rsvp').waitFor();
    assert.equal(await guest.getByRole("button",{name:"Анкета",exact:true}).getAttribute("aria-current"),"page");
    if (shots) await page.screenshot({path:shots + "/" + width + "-rsvp.jpg"});

    await page.goto(page.url().split("?")[0]+"?tab=details");
    await panel.waitFor();
    await page.close();
    console.log("PASS",width,"one content editor; ready text/gifts/dress/coordinator/map retained; timer lives in design");
  }
} finally { await browser.close(); }
