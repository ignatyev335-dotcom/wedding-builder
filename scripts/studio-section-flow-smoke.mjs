import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" && process.env.VOWLY_DISPOSABLE_DB === "1");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args:["--no-sandbox"] });
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});
try {
  for (const width of [320, 390, 1024, 1440]) {
    const page = await browser.newPage({ viewport:{width,height:width < 400 ? 844 : 900}, hasTouch:width < 400, isMobile:width < 400, locale:"ru-RU", reducedMotion:"reduce" });
    await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent","accepted"));
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*",route => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/geocode") return route.fulfill({ json:{suggestions:[]} });
      return url.origin === origin.origin ? route.continue() : route.abort();
    });
    await page.goto(new URL("/create?theme=in-frame",origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    await page.getByLabel("Имя жениха", {exact:true}).fill("Глеб");
    await page.getByLabel("Имя невесты", {exact:true}).fill("Лада");
    assert.equal(await page.getByText("Дополнительно", {exact:true}).count(), 0);
    await page.locator('input[name="weddingDate"]').fill("2031-07-14");
    await page.locator('input[name="acceptedTerms"]').check();
    await page.getByTestId("create-invitation").click();
    await page.waitForURL(/\/builder\//);
    const editor = page.locator('[data-studio-page="content"]');
    await editor.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const geometry = await editor.evaluate(panel => {
      const field = panel.querySelector('input[name="partnerOneName"]');
      const list = panel.querySelector("[data-section-list]");
      const rows = [...list.querySelectorAll("button[aria-expanded]")];
      return {
        readableField: parseFloat(getComputedStyle(field).fontSize) >= 16,
        listHasNoClipping: panel.scrollWidth <= panel.clientWidth + 1,
        rowsAlign: rows.every(row => Math.abs(row.getBoundingClientRect().left - rows[0].getBoundingClientRect().left) < 1),
        closedRowsUseRulesNotCards: rows.every(row => parseFloat(getComputedStyle(row.closest("[data-studio-block]")).borderRadius) === 0),
        textAndTargets: rows.every(row => {
          const label = row.querySelector("span");
          const hint = row.querySelector("small");
          return [14,15,16].includes(parseFloat(getComputedStyle(label).fontSize)) &&
            parseFloat(getComputedStyle(hint).fontSize) >= 13 && row.getBoundingClientRect().height >= 44 &&
            label.scrollWidth <= label.clientWidth + 1 && getComputedStyle(hint).whiteSpace === "normal";
        }),
      };
    });
    assert.deepEqual(geometry, {readableField:true, listHasNoClipping:true, rowsAlign:true, closedRowsUseRulesNotCards:true, textAndTargets:true});
    if (shots) await page.screenshot({path:shots+"/index-"+width+".png"});
    const inputs = await editor.locator("input").evaluateAll(nodes => nodes.map(n=>n.name));
    assert.deepEqual(inputs, ["partnerOneName","partnerTwoName","weddingDate"], "only basic fields above sections");
    assert.equal(await editor.getByLabel("Имя жениха", {exact:true}).inputValue(), "Глеб");
    assert.equal(await editor.getByLabel("Имя невесты", {exact:true}).inputValue(), "Лада");
    assert.equal(await editor.locator("[data-block-jump], [data-cover-action]").count(), 0);
    const row = code => editor.locator('[data-studio-block="'+code+'"] button[aria-expanded]');
    const map = row("MAP");
    const welcome = row("WELCOME");
    await welcome.click();
    assert.equal(await welcome.getAttribute("aria-expanded"), "true");
    await map.evaluate(el => el.scrollIntoView({block:"center"}));
    const top = (await map.boundingBox()).y;
    await map.click();
    await page.getByLabel("Добавить фото площадки", {exact:true}).waitFor({state:"attached"});
    assert.equal(await page.getByLabel("Время церемонии", {exact:true}).count(),0);
    assert.ok(Math.abs((await map.boundingBox()).y - top) <= 3, "switching sections must not reposition the clicked row");
    assert.equal(await welcome.getAttribute("aria-expanded"), "false");
    assert.equal(await map.getAttribute("aria-expanded"), "true");
    const markerSurface = await map.evaluate(el => {
      const section = el.closest("[data-studio-block]");
      const other = section.parentElement.querySelector('[data-studio-block="WELCOME"]');
      return { open: getComputedStyle(section).backgroundColor, closed: getComputedStyle(other).backgroundColor };
    });
    assert.notEqual(markerSurface.open, markerSurface.closed, "expanded section has an explicit visual marker");
    const marker = await map.evaluate(el => {
      const css = getComputedStyle(el.parentElement, "::before");
      return { width: css.width, radius: css.borderTopLeftRadius, color: css.backgroundColor };
    });
    assert.equal(marker.width, "2px");
    assert.equal(marker.radius, "0px");
    assert.notEqual(marker.color, "rgba(0, 0, 0, 0)", "straight colored rail");
    await page.getByLabel("Название площадки",{exact:true}).fill("Тестовая усадьба");
    await page.getByLabel("Адрес",{exact:true}).fill("Тестовая, 12");
    await row("TIMELINE").click();
    const save = page.waitForResponse(r => r.url().endsWith("/content") && r.request().method()==="PATCH" && r.request().postDataJSON().ceremonyTime === "17:45");
    await page.locator('[data-studio-block="TIMELINE"] input[name="ceremonyTime"]').fill("17:45");
    assert.ok((await save).ok());
    if (shots) await page.screenshot({path:shots+"/sections-"+width+".png"});
    await page.locator('[data-studio-tab="design"]').click();
    await page.locator('[data-design-tab="cover"]').click();
    await page.getByTestId("cover-photo-input").waitFor({state:"attached"});
    assert.equal(await page.getByTestId("gallery-photo-input").count(), 0);
    if (shots) await page.screenshot({path:shots+"/design-"+width+".png"});
    await page.locator('[data-studio-tab="content"]').click();
    if (await row("MAP").getAttribute("aria-expanded") !== "true") await row("MAP").click();
    assert.equal(await page.getByLabel("Название площадки",{exact:true}).inputValue(),"Тестовая усадьба");
    assert.equal(await page.getByLabel("Адрес",{exact:true}).inputValue(),"Тестовая, 12");
    await row("TIMELINE").click();
    assert.equal(await page.locator('[data-studio-block="TIMELINE"] input[name="ceremonyTime"]').inputValue(),"17:45");
    await row("GALLERY").click();
    assert.equal(await row("GALLERY").getAttribute("aria-label"), "Love Story");
    const galleryBox = await editor.locator('[data-studio-block="GALLERY"]').boundingBox();
    const welcomeBox = await editor.locator('[data-studio-block="WELCOME"]').boundingBox();
    assert.ok(galleryBox.y - welcomeBox.y - welcomeBox.height >= 8, "section cards have breathing room");
    await row("COUNTDOWN").click();
    await editor.getByLabel("Заголовок", {exact:true}).waitFor();
    assert.equal(await editor.getByRole("button", {name:"Оформление таймера"}).count(), 0, "timer design lives in Design");
    assert.equal(await editor.locator('[data-block-preview="COUNTDOWN"]').isVisible(), width < 880);
    if (width < 880) {
      await editor.locator('[data-block-preview="COUNTDOWN"]').click();
      await page.getByRole("button", {name:"К правкам",exact:true}).click();
      assert.equal(await row("COUNTDOWN").getAttribute("aria-expanded"), "true");
    }
    await row("WISHLIST").click();
    await editor.getByRole("switch", {name:"Попросить прийти без цветов"}).waitFor();
    await editor.getByRole("switch", {name:"Попросить прийти без цветов"}).click();
    assert.match(await editor.getByLabel("Текст о цветах").inputValue(),/придёте без цветов/);
    await editor.getByLabel("Текст о цветах").fill("Будем рады только вашим улыбкам.");
    await editor.getByRole("switch", {name:"Попросить прийти без цветов"}).click();
    await editor.getByRole("switch", {name:"Попросить прийти без цветов"}).click();
    assert.equal(await editor.getByLabel("Текст о цветах").inputValue(),"Будем рады только вашим улыбкам.");

    await row("DRESS_CODE").click();
    await editor.getByText("Палитры и примеры образов", {exact:true}).click();
    const dress = editor.locator('[data-studio-block="DRESS_CODE"]');
    assert.equal(await dress.locator("button[aria-pressed]:not([data-block-drag])").count(), 8);
    const addShade = dress.getByText("Добавить оттенок");
    for (let n=0; n<3; n++) await addShade.click();
    assert.equal(await dress.locator('input[type="color"]').count(), 8);
    assert.equal(await addShade.count(), 0);
    await row("FAQ").click();
    const addQuestions = editor.getByText("Добавить 3 готовых вопроса");
    await addQuestions.click();
    assert.equal(await addQuestions.count(), 0);
    const faq = editor.locator('[data-studio-block="FAQ"]');
    assert.equal(await faq.locator('textarea[rows="2"]').count(), 3);
    assert.equal(await faq.locator('textarea[rows="4"]').count(), 3);
    await editor.getByText("Добавить свой вопрос").click();
    await faq.locator("textarea:focus").waitFor();
    assert.equal(await editor.getByLabel("Вопрос 4", {exact:true}).evaluate(el => el === document.activeElement), true);
    assert.equal(await editor.getByLabel("Вопрос 4", {exact:true}).inputValue(), "");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS",width,"basic fields, no duplicate quick links, stable active row, venue persists and photo belongs to design");
  }
} finally { await browser.close(); }
