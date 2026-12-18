import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Run against a disposable test database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH,args:["--no-sandbox"]});
const shots=process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});
try {
  for (const width of [320,390,1440]) {
    const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<880,reducedMotion:"reduce",locale:"ru-RU"});
    await page.route("**/*",route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
    await page.addInitScript(()=>localStorage.setItem("vowly-cookie-consent","accepted"));
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(new URL("/create?theme=in-frame",origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    await page.getByLabel("Имя жениха",{exact:true}).fill("Илья");
    await page.getByLabel("Имя невесты",{exact:true}).fill("Мила");
    await page.locator('[name="weddingDate"]').fill("2031-07-14");
    await page.locator('[name="acceptedTerms"]').check();
    await page.getByTestId("create-invitation").click();
    await page.waitForURL(/\/builder\//);
    const project=page.url().split("?")[0];
    const tab=code=>page.locator('[data-design-tab="'+code+'"]');
    const tabs=()=>page.getByRole("tablist",{name:"Разделы дизайна"}).getByRole("tab").evaluateAll(nodes=>nodes.map(el=>el.dataset.designTab));
    const canvas=page.locator("#studio-preview");
    const pageDesign=page.locator('[data-studio-tab="design"]');
    await pageDesign.click();
    await tab("templates").click();
    assert.deepEqual(await tabs(),["templates","cover","date","decor","music"],"Фотоприглашение includes music");
    const cards=page.locator('[data-design-panel="templates"] [data-editor-theme]');
    await selectedTemplate(page,"in-frame");
    assert.deepEqual(await cards.evaluateAll(items=>items.map(item=>[
      item.dataset.editorTheme, item.getAttribute("aria-label"), item.dataset.templateTier,
    ])), [
      ["in-frame", "Фотоприглашение", "free"],
      ["minimal-whisper", "Минимализм", "author"],
      ["firebird", "Русская свадьба", "author"],
    ]);
    const designPanel=page.locator('[data-studio-page="design"]');
    assert.equal(await designPanel.locator("[data-photo-filter]").count(),0);
    const removedActions=designPanel.getByRole("button",{name:/^(Настроить|Фото обложки|К публикации)$/});
    assert.equal(await removedActions.count(),0);
    assert.equal(await page.locator('[data-editor-theme][data-template-tier="free"]').count(),1);
    if(shots) await page.screenshot({path:shots+"/catalog-"+width+".png"});
    await tab("cover").click();
    await page.getByTestId("cover-photo-input").waitFor({state:"attached"});
    assert.equal(await page.locator("[data-photo-composer-editor]").count(),1);
    assert.equal(await page.locator("[data-mixer=coverFont]").count(),0);
    await tab("decor").click();
    await page.locator('[data-composer-palette="OLIVE"]').click();
    assert.equal(await page.locator('[data-decor-group="cards"],[data-decor-group="fonts"]').count(),0);
    await tab("date").click();
    const calendar=page.locator('[data-mixer="calendarStyle"]');
    const timer=page.locator('[data-mixer="timerStyle"]');
    assert.equal(await calendar.locator('[data-option="CARVED"]').count(),0);
    assert.equal(await timer.locator('[data-option="CARVED"]').count(),0);
    assert.ok(await calendar.locator('[data-option]').count()>=6);
    assert.ok(await timer.locator('[data-option]').count()>=6);
    await calendar.locator('[data-option="HERBARIUM"]').click();
    await timer.locator('[data-option="DEW"]').click();
    await canvas.locator('[data-calendar-style="HERBARIUM"]').waitFor({state:"attached"});
    await canvas.locator('[data-countdown-style="DEW"]').waitFor({state:"attached"});
    await tab("templates").click();
    await designPanel.getByRole("button",{name:"Сравнить «Минимализм» с текущим шаблоном"}).click();
    const comparison = page.getByRole("dialog",{name:"Сравнить обложки"});
    await comparison.waitFor();
    for (const candidate of ["Минимализм", "Русская свадьба"]) {
      assert.deepEqual(await comparison.locator("figcaption strong").allTextContents(), ["Фотоприглашение", candidate]);
      await comparison.getByRole("button",{name:"Следующий вариант"}).click();
    }
    await comparison.getByRole("button",{name:"Выбрать «Минимализм»"}).click();
    await selectedTemplate(page,"minimal-whisper");
    assert.deepEqual(await tabs(),["templates","cover"],"Минимализм only exposes content/photo, not global styles");
    assert.equal(await removedActions.count(),0);
    const whisper = canvas.locator('[data-invitation-theme="WHISPER"]');
    await whisper.locator('[data-whisper-cover="stationery"]').waitFor({state:"attached"});
    await whisper.locator('[data-whisper-calendar] [data-selected-day="2031-07-14"]').waitFor({state:"attached"});
    await whisper.locator('[data-countdown-style="MINIMAL"]').waitFor({state:"attached"});
    assert.equal(await canvas.locator('[data-calendar-style="HERBARIUM"],[data-countdown-style="DEW"]').count(),0);
    if(shots) await page.screenshot({path:shots+"/author-"+width+".png"});
    await page.locator('[data-save-state="saved"]').waitFor();
    await page.goto(project+"?tab=design&section=date");
    await page.locator('[data-vowly-studio=ready]').waitFor();
    assert.deepEqual(await tabs(),["templates","cover"],"Old or guessed URLs cannot expose author style controls");
    await selectedTemplate(page,"minimal-whisper");
    const guest = width === 1440 ? await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"}) : null;
    let guestUrl;
    if (guest) {
      await guest.route("**/*",route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
      await tab("cover").click();
      await page.getByTestId("cover-photo-input").setInputFiles({
        name:"edition-test.png",mimeType:"image/png",
        buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==","base64"),
      });
      await page.getByText("Обложка сохранена.",{exact:true}).waitFor();
      await page.locator('[data-studio-tab="publish"]').click();
      await page.getByRole("button",{name:"Опубликовать приглашение",exact:true}).click();
      const publicLink=page.locator(".publish-result > a");
      await publicLink.waitFor();
      guestUrl=await publicLink.getAttribute("href");
      await guest.goto(guestUrl);
      const invitation = guest.locator('[data-invitation-theme="WHISPER"]');
      await invitation.locator('[data-whisper-cover="photo"]').waitFor();
      assert.equal(await invitation.locator('[data-whisper-calendar] [data-selected-day="2031-07-14"]').count(),1);
      assert.equal(await invitation.locator('[data-countdown-style="MINIMAL"]').count(),1);
      assert.equal(await guest.locator(".public-language-switch").count(),0);
      await pageDesign.click();
      await tab("templates").click();
    }
    await page.locator('[data-editor-theme="firebird"]').click();
    await selectedTemplate(page,"firebird");
    assert.deepEqual(await tabs(),["templates","cover"]);
    const firebird = canvas.locator('[data-invitation-theme="RUSSIAN_BOOK"]');
    await firebird.locator('[data-calendar-style="BOOK"]').waitFor({state:"attached"});
    assert.equal(await firebird.locator('[data-countdown-style="BOOK"]').count(),1);
    assert.equal(await firebird.locator(".wedding-module, .wedding-welcome, [data-photo-chapters]").count(),0);
    await page.locator('[data-save-state="saved"]').waitFor();
    if (guest) {
      await guest.goto(guestUrl);
      const book = guest.locator('[data-invitation-theme="RUSSIAN_BOOK"]');
      await book.locator('[data-open=false] [data-invitation-cover=book]').waitFor();
      await book.locator('[data-vowly-block=HERO] button[aria-expanded=false]').click();
      await book.locator('[data-open=true] [data-cover-portrait] img').waitFor();
      assert.equal(await book.locator('[data-selected-day="2031-07-14"]').innerText(),"14");
      assert.equal(await guest.locator("main audio").count(),1);
      assert.match(await guest.locator("main audio").getAttribute("src"),/firebird-dawn\.mp3$/);
      await guest.waitForFunction(()=>document.querySelector("main audio")?.currentTime > 0);
      for(const size of [320,390,1440]) {
        await guest.setViewportSize({width:size,height:844});
        assert.ok(await book.locator("[data-invitation-date]").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        assert.ok(await book.locator("[data-vowly-block=TIMELINE]").evaluate(el=>el.offsetWidth===el.parentElement.offsetWidth));
      }
    }
    await page.locator('[data-editor-theme="in-frame"]').click();
    await selectedTemplate(page,"in-frame");
    await tab("date").click();
    await canvas.locator('[data-calendar-style="HERBARIUM"]').waitFor({state:"attached"});
    await canvas.locator('[data-countdown-style="DEW"]').waitFor({state:"attached"});
    await tab("decor").click();
    await page.locator('[data-composer-palette="OLIVE"][aria-pressed="true"]').waitFor();
    if(shots) await page.screenshot({path:shots+"/palette-"+width+".png"});
    if (guest) {
      await page.locator('[data-save-state="saved"]').waitFor();
      // Published projects share saved content edits without publishing a second time.
      await guest.goto(guestUrl);
      await guest.locator('[data-invitation-theme="EDITORIAL"]').waitFor();
      assert.equal(await guest.locator('[data-whisper-calendar],[data-calendar-style="BOOK"]').count(),0);
      await guest.locator('[data-calendar-style="HERBARIUM"]').waitFor({state:"attached"});
      assert.equal(await guest.locator('[data-countdown-style="DEW"]').count(),1);
      assert.equal(await guest.locator("main audio").count(),0);
      await guest.close();
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS",width,"one free choice, locked author design, disjoint calendar/timer, previous choices survive switching");
  }
} finally { await browser.close(); }

async function selectedTemplate(page,slug){
  await page.locator('[data-editor-theme="'+slug+'"][aria-pressed=true]').waitFor();
}
