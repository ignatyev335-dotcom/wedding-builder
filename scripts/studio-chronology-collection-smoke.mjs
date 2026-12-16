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
const shared=["ARCH","BOTANICAL","LETTER","RIBBON","SEAL","PETALS","VOWS"];
const calendarCodes=[...shared,"ALMANAC","PLATE","MONTH","STRIP","ORBIT","PORCELAIN","VELLUM","GARLAND","FOLIO","GATE","POSTCARD","SIGNATURE","TAPESTRY"];
const timerCodes=["MINIMAL",...shared,"PEARL","TILES","CRYSTAL","DIAL","HOURGLASS","CONSTELLATION","LACE","PENDANTS","LEDGER","PAVILION","TOAST","MONOGRAM"];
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
    assert.equal(await picker.getAttribute("data-chronology-finish"),"relief");
    const calendar=picker.locator('[data-mixer="calendarStyle"]');
    const timer=picker.locator('[data-mixer="timerStyle"]');
    const canvas=page.locator("#studio-preview");
    const options = loc => loc.locator("input").evaluateAll(nodes=>nodes.map(el=>el.value));
    const inspect = row => row.evaluate(el=>{
      const numbers=[...el.querySelectorAll("[data-countdown-value]")];
      const labels=[...el.querySelectorAll("[data-countdown-label]")];
      const cells=[...el.querySelectorAll("[data-countdown-unit]")];
      const diff = a => Math.max(...a)-Math.min(...a);
      const bounds = n => n.getBoundingClientRect();
      return {
        readings:numbers.length,
        numberRow: diff(numbers.map(n=>bounds(n).top)),
        labelRow: diff(labels.map(n=>bounds(n).top)),
        width: diff(cells.map(n=>bounds(n).width)),
        center: Math.max(...numbers.map((n,i)=>Math.abs(bounds(n).left+bounds(n).width/2-bounds(labels[i]).left-bounds(labels[i]).width/2))),
        tabular:numbers.every(n=>getComputedStyle(n).fontVariantNumeric.includes("tabular-nums")),
        still: getComputedStyle(el).transform==="none" && !el.querySelector("button, [data-clock-volume]"),
        grid: getComputedStyle(el.querySelector("[data-countdown-grid]")).display==="grid",
      };
    });
    function aligned(metrics, description) {
      assert.equal(metrics.readings,4,description);
      assert.ok(metrics.grid && metrics.tabular && metrics.still,description+JSON.stringify(metrics));
      for(const field of ["numberRow","labelRow","width","center"])
        assert.ok(metrics[field]<=1,description+" "+field+":"+metrics[field]);
    }
    assert.equal(await canvas.locator("[data-clock-inspect]").count(),0);
    assert.deepEqual(await options(calendar),calendarCodes);
    assert.deepEqual(await options(timer),timerCodes);
    // Every choice must remain addressable even though the detailed artwork is
    // created only as the two-row strip approaches it.
    const allVisibleSamples = group => page.waitForFunction(field => {
      const rail = document.querySelector('[data-mixer="' + field + '"] [role=radiogroup]');
      const bounds = rail.getBoundingClientRect();
      return [...rail.querySelectorAll("[data-option]")].every(card=>{
        const rect=card.getBoundingClientRect();
        return rect.left >= bounds.right || rect.right <= bounds.left ||
          card.querySelector("[data-calendar-sample],[data-countdown-sample]");
      });
    },group===calendar ? "calendarStyle" : "timerStyle");
    for (const [group, count] of [[calendar,20], [timer,20]]) {
      await allVisibleSamples(group);
      assert.equal(await group.getByRole("radio").count(),count,"all named options stay keyboard-accessible");
      assert.ok(await group.locator("[data-calendar-sample],[data-countdown-sample]").count()<count,
        "opening the panel must not mount every off-screen illustration");
      const tiles = await group.getByRole("radiogroup").evaluate(el=>{
        const cards = [...el.querySelectorAll("[data-option]")];
        const boxes = cards.map(card => card.getBoundingClientRect());
        const samples = cards.map(card=>card.querySelector("[data-calendar-sample],[data-countdown-sample]")?.getBoundingClientRect());
        return {
          rows: new Set(boxes.map(box=>Math.round(box.top))).size,
          columns: new Set(boxes.map(box=>Math.round(box.left))).size,
          tileWidth: Math.min(...boxes.map(box=>box.width)),
          sampleWidth: Math.min(...samples.filter(Boolean).map(box=>box.width)),
          noVerticalOverflow: el.scrollHeight <= el.clientHeight + 1,
          contained: samples.every((sample,i)=>!sample || sample.left>=boxes[i].left && sample.right<=boxes[i].right &&
            sample.top>=boxes[i].top && sample.bottom<=boxes[i].bottom),
        };
      });
      assert.equal(tiles.rows,2,"both collections have two rows at "+width);
      assert.equal(tiles.columns,Math.ceil(count/2),"rows use the same column boundaries");
      assert.ok(tiles.tileWidth >= (width>=880 ? 175 : 130),JSON.stringify(tiles));
      assert.ok(tiles.sampleWidth >= (group===calendar ? 109 : 118),JSON.stringify(tiles));
      assert.ok(tiles.noVerticalOverflow && tiles.contained,JSON.stringify(tiles));
    }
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
      await rail.hover();
      const before=await top();
      const entryLeft=await left();
      await page.mouse.wheel(0,120);
      await page.waitForFunction(previous=>document.querySelector('[data-studio-page="design"]').scrollTop>previous+1,
        before,{timeout:3500});
      assert.equal(await left(),entryLeft,"the vertical wheel moves the editor without drifting across calendars");
      await rail.hover();
      const trackpadTop=await top();
      await page.mouse.wheel(105,0);
      await page.waitForFunction(previous=>document.querySelector('[data-mixer="calendarStyle"] [role=radiogroup]').scrollLeft>previous+10,
        entryLeft,{timeout:3500});
      assert.equal(await top(),trackpadTop,"a native horizontal gesture still moves just the rail");
      await rail.evaluate(el=>{el.scrollLeft=0;});
      // Neither subpixel wheel events nor line/page increments should ever be consumed.
      assert.ok(await rail.evaluate(el=>[0,1,2].every(deltaMode=>el.dispatchEvent(
        new WheelEvent("wheel",{deltaY:.4,deltaMode,cancelable:true,bubbles:true})))),"vertical wheel input stays native");
      await editor.evaluate(el=>el.scrollTop=0);
      await rail.hover();
      const box=await rail.boundingBox();
      const selected=await rail.locator("input:checked").inputValue();
      const dragY=box.y+55;
      await page.mouse.move(box.x+box.width*.7,dragY);
      await page.mouse.down();
      await page.mouse.move(box.x+box.width*.3,dragY,{steps:10});
      await page.mouse.up();
      assert.ok(await left() > 70,"dragging the rail scrolls options");
      await allVisibleSamples(calendar);
      assert.equal(await rail.locator("input:checked").inputValue(),selected,"drag does not select a style");
      await rail.hover();
      const draggedLeft=await left();
      const draggedTop=await top();
      await page.mouse.wheel(0,90);
      await page.waitForFunction(previous=>document.querySelector('[data-studio-page="design"]').scrollTop>previous+1,
        draggedTop,{timeout:3500});
      assert.equal(await left(),draggedLeft,"ordinary wheel must leave the dragged position alone");
      // A repeated physical wheel burst over timers must also scroll the editor back up.
      const timers=timer.getByRole("radiogroup");
      await timers.hover();
      const timerTop=await top();
      const timerLeft=await timers.evaluate(el=>el.scrollLeft);
      assert.ok(timerTop>0,"test viewport must leave room for the editor to scroll up");
      for(let i=0;i<5;i++) await page.mouse.wheel(0,-42);
      await page.waitForFunction(previous=>document.querySelector('[data-studio-page="design"]').scrollTop<previous-1,
        timerTop,{timeout:3500});
      assert.equal(await timers.evaluate(el=>el.scrollLeft),timerLeft,"vertical burst does not slide timers");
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
    const moreCalendars=["PORCELAIN","VELLUM","GARLAND","FOLIO","GATE","POSTCARD","SIGNATURE","TAPESTRY"];
    const sequence=width<880 ? ["BOTANICAL","SEAL","POSTCARD","TAPESTRY"] : [...shared,"ALMANAC","PLATE",...moreCalendars];
    if(width<880){
      await calendar.getByRole("button",{name:"Следующие календари"}).tap();
      await allVisibleSamples(calendar);
      const offset=await calendar.getByRole("radiogroup").evaluate(el=>{
        const cells=el.querySelectorAll("[data-option]");
        return cells[2].getBoundingClientRect().left-el.getBoundingClientRect().left;
      });
      assert.ok(Math.abs(offset-5)<=1,"touch helper reveals the next two complete columns");
    } else {
      await option(calendar,"ARCH").getByRole("radio").focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await option(calendar,"BOTANICAL").getByRole("radio").isChecked(),true,"keyboard navigation still selects");
      await page.keyboard.press("ArrowDown");
      assert.equal(await option(calendar,"ORBIT").getByRole("radio").isChecked(),true,"down selects the tile directly below");
      await page.keyboard.press("ArrowUp");
      assert.equal(await option(calendar,"BOTANICAL").getByRole("radio").isChecked(),true,"up returns to the same column");
    }
    for(const code of sequence){
      await option(calendar,code).click();
      await preview("calendar",code).waitFor({state:"attached"});
      await option(calendar,code).locator("[data-calendar-sample]").waitFor({state:"attached"});
      assert.equal(await option(calendar,code).getByRole("radio").isChecked(),true);
    }
    for(const code of (width<880?["RIBBON","HOURGLASS","TOAST","MONOGRAM"]:timerCodes)){
      await option(timer,code).click();
      await preview("countdown",code).waitFor({state:"attached"});
      assert.equal(await preview("countdown",code).getAttribute("data-countdown-edition"),"atelier");
      assert.equal(await option(timer,code).locator('[data-countdown-edition="atelier"]').count(),1);
      assert.equal(await option(timer,code).locator('[data-countdown-grid="aligned"]').count(),1);
      assert.equal(await option(timer,code).getByRole("radio").isChecked(),true);
      if(width>=880) aligned(await inspect(preview("countdown",code)),code);
    }
    const countdownScene=preview("countdown","MONOGRAM");
    const railPositions = () => picker.getByRole("radiogroup").evaluateAll(els=>els.map(el=>el.scrollLeft));
    const previousPosition = await railPositions();
    if(width<880) await timer.getByRole("button",{name:"Посмотреть отсчёт",exact:true}).tap();
    aligned(await inspect(countdownScene),"mobile/desktop preview");
    if(shots) {
      await page.evaluate(()=>document.fonts.ready);
      await countdownScene.screenshot({path:shots+"/clock-"+width+".png"});
    }
    if(width<880) {
      await page.getByRole("button",{name:"К правкам",exact:true}).tap();
      await picker.waitFor();
      assert.deepEqual(await railPositions(),previousPosition,"returning keeps the user's place in both grids");
    }
    await option(calendar,"TAPESTRY").click();
    await preview("calendar","TAPESTRY").waitFor({state:"attached"});
    await preview("countdown","MONOGRAM").waitFor({state:"attached"});
    await page.locator('[data-save-state="saved"]').waitFor();
    await page.reload();
    await picker.waitFor();
    assert.equal(await option(calendar,"TAPESTRY").getByRole("radio").isChecked(),true);
    assert.equal(await option(timer,"MONOGRAM").getByRole("radio").isChecked(),true);
    for (const group of [calendar,timer]){
      await allVisibleSamples(group);
      assert.ok(await group.getByRole("radiogroup").evaluate(el=>{
        const card=el.querySelector("input:checked").closest("[data-option]");
        const bounds=el.getBoundingClientRect(), selected=card.getBoundingClientRect();
        return selected.left>=bounds.left-1 && selected.right<=bounds.right+1 &&
          !!card.querySelector("[data-calendar-sample],[data-countdown-sample]");
      }),"reopening reveals the saved choice and its artwork");
    }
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
      await guest.locator('[data-calendar-style="TAPESTRY"]').waitFor({state:"attached"});
      await guest.locator('[data-countdown-style="MONOGRAM"][data-countdown-edition="atelier"]').waitFor({state:"attached"});
      const guestCard = guest.locator('[data-countdown-style="MONOGRAM"][data-countdown-edition="atelier"]');
      aligned(await inspect(guestCard),"published phone layout");
      assert.equal(await guest.locator("[data-clock-inspect]").count(),0);
      if(shots) {
        await guest.evaluate(()=>document.fonts.ready);
        await guestCard.screenshot({path:shots+"/guest-clock-390.png"});
      }
      const second = '[data-countdown-style="MONOGRAM"] [data-countdown-value="seconds"]';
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
      assert.equal(await canvas.locator("[data-clock-inspect]").count(),0);
      assert.equal(await canvas.locator(".wedding-site-preview").getAttribute("data-chronology-finish"),null);
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS",width,"two two-row collections, 20+20 non-film styles, four aligned tabular columns without 3D, live preview, persistence","and protected author preset");
  }
} finally { await browser.close(); }
