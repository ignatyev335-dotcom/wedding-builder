import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]});
const shots=process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});
const calendarCodes=["VERANDA","HERBARIUM","DUET","KNOT","CAMEO","PLEDGE"];
const timerCodes=["SONATA","CLOISTER","DEW","CADENCE","SILHOUETTE","VINTAGE"];
async function pageAt(width,height=900){
  const page=await browser.newPage({viewport:{width,height},locale:"ru-RU",reducedMotion:width>=880 ? "no-preference" : "reduce",hasTouch:width<880});
  page.setDefaultTimeout(45000);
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
    await picker.waitFor();
    const calendar=picker.locator('[data-mixer="calendarStyle"]');
    const timer=picker.locator('[data-mixer="timerStyle"]');
    const canvas=page.locator("#studio-preview");
    const options = loc => loc.locator("input").evaluateAll(nodes=>nodes.map(el=>el.value));
    const preview=(which,code)=>canvas.locator('[data-'+which+'-style="'+code+'"]');
    const radio=(group,code)=>group.locator('input[value="'+code+'"]');
    const fits = el => el.scrollWidth <= el.clientWidth + 1;
    assert.deepEqual(await options(calendar),calendarCodes);
    assert.deepEqual(await options(timer),timerCodes);
    assert.equal(await calendar.locator('[data-sample-day="2032-02-29"]').count(),6);
    assert.equal(await timer.locator("[data-countdown-sample]").count(),6);
    for(const [group,kind,codes] of [[calendar,"calendar",calendarCodes],[timer,"countdown",timerCodes]]) {
      const grid=group.getByRole("radiogroup");
      assert.ok(await grid.evaluate(fits),kind+" grid must fit without horizontal scrolling");
      assert.ok(await radio(group,codes[0]).isChecked());
      await radio(group,codes[0]).focus();
      await page.keyboard.press("ArrowRight");
      assert.ok(await radio(group,codes[1]).isChecked());
      for (const code of codes) {
        const input=radio(group,code);
        if(width<880) await input.tap();
        else await input.click();
        const art=preview(kind,code);
        await art.waitFor({state:"attached"});
        if(kind==="calendar") assert.equal(await art.locator('[data-selected-day="2032-02-29"]').count(),1);
        else assert.equal(await art.locator("[data-countdown-value]").count(),4);
      }
    }
    await page.locator('[data-save-state="saved"]').waitFor();
    await page.reload();
    await picker.waitFor();
    assert.ok(await radio(calendar,"PLEDGE").isChecked());
    assert.ok(await radio(timer,"VINTAGE").isChecked());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    if(width<880) {
      await timer.getByRole("button",{name:"Посмотреть отсчёт",exact:true}).tap();
      await preview("countdown","VINTAGE").waitFor();
      assert.ok(await preview("countdown","VINTAGE").evaluate(fits));
      await page.getByRole("button",{name:"К правкам",exact:true}).tap();
      await picker.waitFor();
    }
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
      await guest.locator('[data-calendar-style="PLEDGE"]').waitFor({state:"attached"});
      await guest.locator('[data-countdown-style="VINTAGE"]').waitFor({state:"attached"});
      const guestCard = guest.locator('[data-countdown-style="VINTAGE"]');
      assert.ok(await guestCard.evaluate(fits));
      assert.equal(await guest.locator("[data-clock-inspect]").count(),0);
      if(shots) {
        await guest.evaluate(()=>document.fonts.ready);
        await guestCard.screenshot({path:shots+"/guest-clock-390.png"});
      }
      const second = '[data-countdown-style="VINTAGE"] [data-countdown-value="seconds"]';
      const previousSecond = await guest.locator(second).textContent();
      await guest.waitForFunction(({second, previousSecond})=>{
        const current = document.querySelector(second)?.textContent;
        return Boolean(current) && current !== previousSecond;
      },{second, previousSecond},{timeout:3500});
      assert.ok(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await guest.close();
      await main("design").click();
      await design("templates").click();
      await page.locator('[data-editor-theme="red-window"]').click();
      assert.equal(await design("date").count(),0);
      await preview("calendar","CARVED").waitFor({state:"attached"});
      await preview("countdown","CARVED").waitFor({state:"attached"});
      assert.equal(await preview("countdown","CARVED").getAttribute("data-countdown-edition"),null);
      assert.equal(await canvas.locator("[data-clock-inspect]").count(),0);
      assert.equal(await canvas.locator(".wedding-site-preview").getAttribute("data-chronology-finish"),null);
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS",width,"six calendars and six clocks, no horizontal overflow, live preview, persistence","and protected author preset");
  }
} finally { await browser.close(); }
