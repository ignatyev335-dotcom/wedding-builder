import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && process.env.VOWLY_DISPOSABLE_DB === "1");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH || undefined,
  args:["--no-sandbox","--disable-gpu","--renderer-process-limit=3"]});
try {
  for (const width of [320,390,1440]) {
    const page = await browser.newPage({viewport:{width,height:844},reducedMotion:"reduce"});
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(new URL("/demo/red-window",origin).href);
    await page.locator('[data-invitation-ready="true"]').waitFor();
    const hero = page.locator('[data-invitation-cover="red-window"]');
    assert.equal(await hero.getAttribute("data-folk-shutters"),"closed");
    assert.equal(await hero.getByRole("heading",{level:1}).count(),1);
    const frame = hero.locator("[data-folk-carving]");
    await frame.evaluate(async img => { await img.decode(); if (!img.naturalWidth) throw new Error("Missing carved frame"); });
    assert.ok((await frame.getAttribute("src")).endsWith("/vowly/folk/carved-nalichnik.webp"));
    const marks = await page.locator("[data-folk-emblem]").evaluateAll(glyphs => glyphs.map(el => ({
      name:el.getAttribute("data-folk-emblem"), shape:el.querySelector("svg")?.innerHTML,
    })));
    assert.ok(marks.length >= 7 && marks.every(g=>g.shape));
    assert.equal(new Set(marks.map(g=>g.shape)).size,marks.length,"Each illustrated section needs its own carving");
    for (const chapter of ["WELCOME","TIMELINE","DRESS_CODE","MAP","WISHLIST","RSVP"]) {
      assert.ok(marks.some(g=>g.name===chapter),chapter + " needs a hand-drawn emblem");
    }
    const open = hero.getByRole("button",{name:"Открыть ставни"});
    const rect = await open.boundingBox();
    assert.ok(rect && rect.y >= 0 && rect.y + rect.height <= 844 && rect.height >= 44);
    if (shots) await page.screenshot({path:shots + "/" + width + "-closed.jpg"});
    await open.focus();
    await page.keyboard.press("Enter");
    assert.equal(await hero.getAttribute("data-folk-shutters"),"open");
    await hero.locator("picture img").evaluate(img=>img.decode());
    const geometry = await hero.evaluate(element => {
      const frame=element.querySelector('[data-folk-carving]').getBoundingClientRect();
      const pane=element.querySelector('[data-cover-portrait] img').getBoundingClientRect();
      return frame.width > pane.width * 2.15 && pane.left >= frame.left && pane.right <= frame.right;
    });
    assert.ok(geometry,"The photograph fits inside a visibly substantial frame");
    if (shots) await page.screenshot({path:shots + "/" + width + "-open.jpg"});
    assert.equal(await page.locator('audio').evaluateAll(all=>all.every(t=>t.paused)),true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    const programs = page.locator('[data-vowly-block="TIMELINE"]');
    assert.equal(await programs.locator("time").count(),3);
    const contrast = await programs.evaluate(section => {
      const reading = [
        getComputedStyle(section.querySelector("h2")).color,getComputedStyle(section).backgroundColor,
      ].map(rgb=>rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{
        const c=v/255; return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
      }).reduce((sum,value,i)=>sum + [.2126,.7152,.0722][i] * value,0)).sort((a,b)=>a-b);
      return (reading[1]+.05)/(reading[0]+.05);
    });
    assert.ok(contrast >= 4.5, "crimson programme panel must never render pale text on paper");
    if (shots) await programs.screenshot({path:shots + "/" + width + "-program.jpg"});
    const rsvp = page.locator('[data-vowly-block="RSVP"]');
    await rsvp.locator(":scope > button").click();
    await rsvp.locator(".rsvp-questionnaire").waitFor();
    if (shots) await rsvp.screenshot({path:shots + "/" + width + "-rsvp.jpg"});
    assert.equal(await page.locator("[data-selected-day='2027-09-04']").count(),1);
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const owner = await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
  const page = await owner.newPage();
  await page.goto(new URL("/create?theme=red-window",origin).href);
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.locator('input[name="partnerOneName"]').fill("Василиса");
  await page.locator('input[name="partnerTwoName"]').fill("Матвей");
  await page.locator('input[name="weddingDate"]').fill("2031-07-14");
  await page.locator('input[name="acceptedTerms"]').check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  await page.locator('[data-studio-tab="publish"]').click();
  const publish=page.getByRole("button",{name:"Опубликовать приглашение",exact:true});
  const blocked=page.waitForResponse(r=>r.request().method()==="PATCH" && r.status()===422);
  await publish.click();
  assert.equal((await (await blocked).json()).code,"PHOTO_REQUIRED");
  await page.getByTestId("publish-add-photo").click();
  await page.getByTestId("cover-photo-input").setInputFiles("public/vowly/editorial-couple.webp");
  await page.getByTestId("cover-photo-preview").locator("img").waitFor();
  await page.locator('[data-studio-tab="publish"]').click();
  await publish.click();
  const link=page.locator(".publish-result > a");
  await link.waitFor();
  const guest=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
  await guest.goto(await link.getAttribute("href"));
  await guest.locator('[data-invitation-ready="true"]').waitFor();
  const hero=guest.locator('[data-invitation-cover="red-window"]');
  await hero.getByRole("button",{name:"Открыть ставни"}).click();
  assert.ok(await hero.getByRole("heading",{name:/Василиса.*Матвей/}).isVisible());
  assert.ok((await hero.locator("picture img").getAttribute("src")).startsWith("data:image/"));
  await guest.close();
  await owner.close();
  console.log("PASS red window: 320/390/1440, keyboard and reduced motion, date/program/RSVP, real draft photo and publication");
} finally { await browser.close(); }
