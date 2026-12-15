import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH,args:["--no-sandbox"]});
const shots=process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});
const shared=["ARCH","BOTANICAL","LETTER","RIBBON","SEAL","PETALS","VOWS"];
const calendarCodes=[...shared,"ALMANAC","PLATE","MONTH","STRIP","ORBIT","PORCELAIN","VELLUM","GARLAND"];
const timerCodes=["MINIMAL",...shared,"PEARL","TILES","CRYSTAL","DIAL"];
async function pageAt(width,height=900){
  const page=await browser.newPage({viewport:{width,height},locale:"ru-RU",reducedMotion:width>=880 ? "no-preference" : "reduce",hasTouch:width<880});
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
  await page.addInitScript(()=>localStorage.setItem("vowly-cookie-consent","accepted"));
  return page;
}
try{
  for(const width of process.env.VOWLY_SCROLL_DESKTOP_ONLY === "1" ? [1440] : [320,390,1440]){
    const page=await pageAt(width,width===1440 ? 690 : 900);
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(new URL("/create?theme=in-frame",origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    await page.getByLabel("Имя жениха",{exact:true}).fill("Илья");
    await page.getByLabel("Имя невесты",{exact:true}).fill("Мила");
    await page.locator('[name="weddingDate"]').fill("2032-02-29");
    await page.locator('[name="acceptedTerms"]').check();
    await page.getByTestId("create-invitation").click();
    await page.waitForURL(/\/builder\//);
    const main=code=>page.locator('[data-studio-tab="'+code+'"]');
    const design=code=>page.locator('[data-design-tab="'+code+'"]');
    await main("design").click();
    await design("date").click();
    const picker=page.locator("[data-chronology-collection]");
    await picker.waitFor({timeout:3000});
    assert.equal(await picker.getAttribute("data-chronology-finish"),"relief");
    const calendar=picker.locator('[data-mixer="calendarStyle"]');
    const timer=picker.locator('[data-mixer="timerStyle"]');
    const canvas=page.locator("#studio-preview");
    const options = loc => loc.locator("input").evaluateAll(nodes=>nodes.map(el=>el.value));
    const findInspector=root=>root.locator('[data-clock-inspect]');
    const rig=canvas.locator('[data-clock-object]');
    const changeView=findInspector(canvas).getByRole("button",{name:"Другой ракурс",exact:true,includeHidden:true});
    await changeView.waitFor({state:"attached",timeout:3500});
    assert.equal(await changeView.getAttribute("aria-pressed"),"false");
    assert.deepEqual(await options(calendar),calendarCodes);
    assert.deepEqual(await options(timer),timerCodes);
    assert.equal(await picker.locator("details, summary").count(),0,"both collections are visible without separate sub-tabs or disclosures");
    assert.equal(await picker.getByText("Кинолента",{exact:true}).count(),0);
    if(width===1440){
      for(const row of [calendar,timer]){
        assert.equal(await row.getByRole("button",{name:/^(Предыдущие|Следующие)/}).count(),0,
          "desktop rails have no visible paging arrows");
      }
      const rail=calendar.getByRole("radiogroup");
      const editor=page.locator('[data-studio-page="design"]');
      const left=()=>rail.evaluate(el=>el.scrollLeft);
      const top=()=>editor.evaluate(el=>el.scrollTop);
      const before=await top();
      await rail.hover();
      await page.mouse.wheel(0,360);
      await page.waitForFunction(()=>document.querySelector('[data-mixer="calendarStyle"] [role=radiogroup]').scrollLeft>80,
        null,{timeout:2500});
      assert.equal(await top(),before,"wheel over the rail scrolls sideways first, not the outer page");
      const fromTrackpad=await left();
      await page.mouse.wheel(-105,0);
      await page.waitForFunction(previous=>document.querySelector('[data-mixer="calendarStyle"] [role=radiogroup]').scrollLeft<previous-10,
        fromTrackpad,{timeout:2500});
      assert.equal(await top(),before,"native horizontal scrolling still works");
      await rail.evaluate(el=>{el.scrollLeft=0;});
      // Subpixel deltas from a high-resolution wheel must accumulate.
      await rail.evaluate(el=>{
        for(let i=0;i<60;i++) el.dispatchEvent(new WheelEvent("wheel",{deltaY:.4,cancelable:true,bubbles:true}));
      });
      await page.waitForFunction(()=>document.querySelector('[data-mixer="calendarStyle"] [role=radiogroup]').scrollLeft>=20,
        null,{timeout:2500});
      await rail.evaluate(el=>{el.scrollLeft=0;});
      const box=await rail.boundingBox();
      const selected=await rail.locator("input:checked").inputValue();
      const dragY=box.y+55;
      await page.mouse.move(box.x+box.width*.7,dragY);
      await page.mouse.down();
      await page.mouse.move(box.x+box.width*.3,dragY,{steps:10});
      await page.mouse.up();
      assert.ok(await left() > 70,"dragging the rail scrolls options");
      assert.equal(await rail.locator("input:checked").inputValue(),selected,"drag does not select a style");
      await rail.evaluate(el=>{el.scrollLeft=el.scrollWidth-el.clientWidth-4;});
      await rail.hover();
      const atEnd=await top();
      assert.ok(await editor.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop>8),
        "test viewport must leave room for the editor to scroll");
      await page.mouse.wheel(0,360);
      await page.waitForFunction(previous=>document.querySelector('[data-studio-page="design"]').scrollTop>previous+1,
        atEnd,{timeout:2500});
      // A repeated physical wheel burst over timer cards should work too.
      const timers=timer.getByRole("radiogroup");
      await timers.hover();
      await timers.evaluate(el=>{el.scrollLeft=0;});
      for(let i=0;i<8;i++) await page.mouse.wheel(0,42);
      await page.waitForFunction(()=>document.querySelector('[data-mixer="timerStyle"] [role=radiogroup]').scrollLeft>=300,
        null,{timeout:2500});
      await page.setViewportSize({width,height:900});
      await editor.evaluate(el=>el.scrollTop=0);
      await rail.evaluate(el=>el.scrollLeft=0);
    }
    if(shots) {
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:shots+"/chronology-"+width+".png"});
    }
    const option=(loc,code)=>loc.locator('[data-option="'+code+'"]');
    const preview=(which,code)=>canvas.locator('[data-'+which+'-style="'+code+'"]');
    const moreCalendars=["PORCELAIN","VELLUM","GARLAND"];
    const sequence=width<880 ? ["ARCH","BOTANICAL","SEAL","PETALS",...moreCalendars] : [...shared,"ALMANAC","PLATE",...moreCalendars];
    if(width<880){
      await calendar.getByRole("button",{name:"Следующие календари"}).click();
      assert.ok(await calendar.getByRole("radiogroup").evaluate(el=>el.scrollLeft>0),"touch helper can reveal more samples");
    } else {
      await option(calendar,"ARCH").getByRole("radio").focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await option(calendar,"BOTANICAL").getByRole("radio").isChecked(),true,"keyboard navigation still selects");
    }
    for(const code of sequence){
      await option(calendar,code).click();
      await preview("calendar",code).waitFor({state:"attached"});
      assert.equal(await option(calendar,code).getByRole("radio").isChecked(),true);
    }
    for(const code of (width<880?["LETTER","RIBBON","DIAL"]:timerCodes)){
      await option(timer,code).click();
      await preview("countdown",code).waitFor({state:"attached"});
      assert.equal(await preview("countdown",code).getAttribute("data-countdown-edition"),"atelier");
      assert.equal(await option(timer,code).locator('[data-countdown-edition="atelier"]').count(),1);
      assert.ok(await option(timer,code).locator('[data-clock-facet]').count()>0,code+" has a dimensional static proof");
      assert.ok(await preview("countdown",code).locator('[data-clock-volume]').count()>0,code+" has an extruded body");
      assert.equal(await option(timer,code).getByRole("radio").isChecked(),true);
    }
    const countdownScene=findInspector(canvas);
    if(width>=880){
      assert.ok(await rig.evaluate(el=>{
        const properties = node=>getComputedStyle(node);
        const z = name=>new DOMMatrix(properties(el.querySelector('[data-clock-plane="'+name+'"]')).transform).m43;
        const plane = el.querySelector('[data-clock-plane="base"]');
        return z("bezel")-z("base")>5 && properties(el).transformStyle==="preserve-3d" &&
          properties(plane.parentElement).transformStyle==="preserve-3d" &&
          properties(plane.parentElement).isolation==="auto";
      }),"actual separated depth planes, not a rotated flat picture");
      const stage=countdownScene.locator('[data-clock-stage]');
      await stage.scrollIntoViewIfNeeded();
      const bounds=await stage.boundingBox();
      await page.mouse.move(bounds.x + bounds.width*.78, bounds.y + bounds.height*.57);
      await page.waitForFunction(()=>parseFloat(document.querySelector('#studio-preview [data-clock-object]').style.getPropertyValue('--orbit-y')) > 2);
      await page.mouse.move(5,5);
      await page.waitForFunction(()=>document.querySelector('#studio-preview [data-clock-object]').style.getPropertyValue('--orbit-y')==="0deg");
      await changeView.focus();
      await page.keyboard.press("Space");
      assert.equal(await changeView.getAttribute("aria-pressed"),"true");
      assert.equal(await rig.getAttribute("data-clock-angle"),"other");
      await page.keyboard.press("Enter");
      assert.equal(await changeView.getAttribute("aria-pressed"),"false");
    } else {
      await timer.getByRole("button",{name:"Посмотреть отсчёт",exact:true}).tap();
      await changeView.tap();
      assert.equal(await changeView.getAttribute("aria-pressed"),"true");
    }
    if(shots) {
      await page.evaluate(()=>document.fonts.ready);
      await countdownScene.screenshot({path:shots+"/clock-"+width+".png"});
    }
    if(width<880){
      await changeView.tap();
      await page.getByRole("button",{name:"К правкам",exact:true}).tap();
    }
    await option(calendar,"GARLAND").click();
    await preview("calendar","GARLAND").waitFor({state:"attached"});
    await preview("countdown","DIAL").waitFor({state:"attached"});
    await page.locator('[data-save-state="saved"]').waitFor();
    await page.reload();
    await picker.waitFor();
    assert.equal(await option(calendar,"GARLAND").getByRole("radio").isChecked(),true);
    assert.equal(await option(timer,"DIAL").getByRole("radio").isChecked(),true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    if(width===1440){
      await design("cover").click();
      await page.getByTestId("cover-photo-input").setInputFiles({
        name:"calendar-test.png",mimeType:"image/png",
        buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==","base64"),
      });
      await page.getByText("Обложка сохранена.",{exact:true}).waitFor();
      await main("publish").click();
      await page.getByRole("button",{name:"Опубликовать приглашение",exact:true}).click();
      const link=page.locator(".publish-result > a");
      await link.waitFor();
      const guest=await pageAt(390,844);
      await guest.goto(await link.getAttribute("href"));
      await guest.locator('[data-calendar-style="GARLAND"]').waitFor({state:"attached"});
      await guest.locator('[data-countdown-style="DIAL"][data-countdown-edition="atelier"]').waitFor({state:"attached"});
      const guestCard = findInspector(guest);
      const guestButton = guestCard.getByRole("button",{name:"Другой ракурс",exact:true});
      await guestButton.tap();
      assert.equal(await guestButton.getAttribute("aria-pressed"),"true");
      assert.equal(await guestCard.locator("[data-clock-object]").getAttribute("data-clock-angle"),"other");
      assert.equal(await guestCard.locator("[data-clock-object]").evaluate(el=>getComputedStyle(el).transitionDuration),"0s");
      if(shots) {
        await guest.evaluate(()=>document.fonts.ready);
        await guestCard.screenshot({path:shots+"/guest-clock-turned-390.png"});
      }
      await guestButton.tap();
      assert.equal(await guestButton.getAttribute("aria-pressed"),"false");
      const second = '[data-countdown-style="DIAL"] [data-countdown-value="seconds"]';
      const previousSecond = await guest.locator(second).textContent();
      await guest.waitForFunction(({second, previousSecond})=>{
        const current = document.querySelector(second)?.textContent;
        return Boolean(current) && current !== previousSecond;
      },{second, previousSecond},{timeout:3500});
      assert.equal(await guest.locator(".wedding-site-preview").getAttribute("data-chronology-finish"),"relief");
      assert.ok(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await guest.close();
      await main("design").click();
      await design("templates").click();
      await page.locator('[data-editor-theme="red-window"]').click();
      assert.equal(await design("date").count(),0);
      await preview("calendar","CARVED").waitFor({state:"attached"});
      await preview("countdown","CARVED").waitFor({state:"attached"});
      assert.equal(await preview("countdown","CARVED").getAttribute("data-countdown-edition"),null);
      assert.equal(await findInspector(canvas).count(),0);
      assert.equal(await canvas.locator(".wedding-site-preview").getAttribute("data-chronology-finish"),null);
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS",width,"two unified collections, 15+12 non-film styles, desktop hover + guest touch & keyboard orbit, live preview, persistence","and protected author preset");
  }
} finally { await browser.close(); }
