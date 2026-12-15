import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost","127.0.0.1"].includes(origin.hostname)
  && process.env.VOWLY_DISPOSABLE_DB === "1");
const shots=process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH || undefined,
  args:["--no-sandbox","--disable-gpu","--renderer-process-limit=3"]});
const calendars = ["MONTH","DATE","STRIP","FILM","CARVED","TICKET","ORBIT"];
const timers = ["MINIMAL","TILES","FLIP","CRYSTAL","FILM","CARVED","DIAL"];
const options = (page, name) => page.locator(`[data-mixer="${name}"]`);
const chrono = (page, name, block) => page.locator(`#studio-preview [data-vowly-block="${block}"] [data-${name}-style]`).first();
const set = async (page,name,code) => {
  const box=options(page,name);
  await box.waitFor();
  if (!await box.evaluate(el=>el.open)) await box.locator("summary").click();
  assert.equal(await box.locator("input[type=radio]").count(), 8);
  const cell=box.locator(`label[data-option="${code}"]`);
  if (await cell.locator("input").isChecked()) return;
  const previous=page.waitForResponse(r=>r.request().method()==="PATCH" && r.url().endsWith("/content"));
  await cell.click();
  const response=await previous;
  assert.ok(response.ok(), (await response.json()).error);
  assert.ok(await cell.locator("input").isChecked());
};
const fit = async (el, style, attribute) => {
  await el.waitFor({state:"attached"});
  assert.equal(await el.getAttribute(attribute),style);
  const layout=await el.evaluate(node => ({width:node.clientWidth,scroll:node.scrollWidth}));
  assert.ok(layout.width>=175 && layout.scroll<=layout.width+1, style + ": "+JSON.stringify(layout));
};
try {
  const page=await browser.newPage({viewport:{width:320,height:844},reducedMotion:"reduce"});
  await page.goto(new URL("/create?theme=red-window",origin).href);
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.locator('[name="partnerOneName"]').fill("Лада");
  await page.locator('[name="partnerTwoName"]').fill("Глеб");
  await page.locator('[name="weddingDate"]').fill("2032-02-29");
  await page.locator('[name="acceptedTerms"]').check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  await page.locator('[data-studio-tab="design"]').click();
  await page.locator('[data-design-tab="date"]').click();
  const builder=new URL(page.url()).pathname;
  const cal=chrono(page,"calendar","WELCOME");
  const timer=chrono(page,"countdown","COUNTDOWN");
  for (const [index,calendar] of calendars.entries()) {
    const clock=timers[index];
    await set(page,"calendarStyle",calendar);
    await set(page,"timerStyle",clock);
    if (shots && index === 0) await options(page,"timerStyle").screenshot({path:shots + "/picker-timer.png"});
    await page.locator("[data-preview-toggle]").click();
    await page.locator('[data-vowly-studio][data-full="true"]').waitFor();
    await fit(cal,calendar,"data-calendar-style");
    await fit(timer,clock,"data-countdown-style");
    assert.equal(await cal.locator('[data-selected-day="2032-02-29"]').count(),1);
    assert.equal(await timer.locator("strong").count(),4);
    if (shots) {
      await cal.screenshot({path:shots + "/calendar-" + calendar + ".png"});
      await timer.screenshot({path:shots + "/timer-" + clock + ".png"});
    }
    await page.locator("[data-preview-toggle]").click();
  }

  await page.locator('[data-design-tab="templates"]').click();
  const themeSaved=page.waitForResponse(r=>r.request().method()==="PATCH" && r.url().endsWith("/content"));
  await page.locator('[data-editor-theme="garden-plan"]').click();
  assert.ok((await themeSaved).ok());
  await page.reload({waitUntil:"domcontentloaded"});
  await page.locator('[data-editor-theme="garden-plan"][aria-pressed=true]').waitFor();
  await page.locator('[data-design-tab="date"]').click();
  assert.ok(await options(page,"calendarStyle").locator('[value="ORBIT"]').isChecked());
  assert.ok(await options(page,"timerStyle").locator('[value="DIAL"]').isChecked());

  await page.locator('[data-studio-tab="publish"]').click();
  await page.getByRole("button",{name:"Опубликовать приглашение",exact:true}).click();
  const guestUrl=await page.locator(".publish-result > a").getAttribute("href");
  assert.ok(guestUrl?.startsWith(origin.origin));
  for (const width of [320,390,1440]) {
    const guest=await browser.newPage({viewport:{width,height:844},locale:"en-US",timezoneId:"America/Los_Angeles",reducedMotion:"reduce"});
    await guest.goto(guestUrl);
    await guest.locator('[data-invitation-ready="true"]').waitFor();
    const guestTimer=guest.locator('[data-countdown-style="DIAL"]').first();
    const guestCalendar=guest.locator('[data-calendar-style="ORBIT"]').first();
    await fit(guestTimer,"DIAL","data-countdown-style");
    await fit(guestCalendar,"ORBIT","data-calendar-style");
    assert.equal(await guestCalendar.locator('[data-selected-day="2032-02-29"]').count(),1);
    const before=await guestTimer.locator("strong").last().innerText();
    await guest.waitForFunction(previous=>{
      const text=document.querySelector('[data-countdown-style="DIAL"] strong:last-of-type');
      const nodes=document.querySelectorAll('[data-countdown-style="DIAL"] strong');
      return Boolean(text && nodes.item(nodes.length-1)?.textContent?.trim()!==previous);
    },before,{timeout:3500});
    assert.ok(await guest.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    await guest.close();
  }
  assert.equal(new URL(page.url()).pathname,builder);
  console.log("PASS all 7 timers and 7 calendars: independent selection, active seconds, leap day, widths and public persistence");
} finally { await browser.close(); }
