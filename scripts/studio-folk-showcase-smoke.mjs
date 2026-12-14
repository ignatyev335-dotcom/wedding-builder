import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname) && process.env.VOWLY_DISPOSABLE_DB === "1");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, {recursive:true});
const {chromium} = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH || undefined,
  args:["--no-sandbox","--disable-gpu","--renderer-process-limit=3"]});
const expected = ["HERO","WELCOME","GALLERY","COUNTDOWN","TIMELINE","DRESS_CODE","MAP","TRANSFER","WISHLIST","COORDINATOR","FAQ","RSVP"];
try {
  for (const width of [320,390,768,1440]) {
    const page = await browser.newPage({viewport:{width,height:844},reducedMotion:"reduce"});
    const errors = [];
    page.on("pageerror",(e)=>errors.push(e.message));
    await page.goto(new URL("/demo/red-window",origin).href);
    await page.locator('[data-invitation-ready="true"]').waitFor();
    const blocks = page.locator('[data-invitation-theme="FOLK"] [data-vowly-block]');
    assert.equal(await page.locator('[data-vowly-block="TIMELINE"] ol [data-folk-moment]').count() >= 3,true,
      "folk programme presents moments as an ordered set of plaques");
    const present = await blocks.evaluateAll(items=>items.filter(n=>!n.hidden&&n.getBoundingClientRect().height>0).map(n=>n.dataset.vowlyBlock));
    assert.deepEqual([...present].sort(),[...expected].sort());
    assert.equal(await page.getByText("Дорогие гости",{exact:true}).isVisible(),false);
    for(const text of ["Наш день","По всем вопросам","Полезно знать","Ответ на приглашение"])
      assert.equal(await page.getByText(text,{exact:true}).isVisible(),false);
    const schedule = page.locator('[data-vowly-block="TIMELINE"]');
    assert.ok(await schedule.locator("[data-folk-moment]").evaluateAll(rows=>rows.every(row=>{
      const t=row.querySelector("time"), title=row.querySelector("p");
      return getComputedStyle(row).boxShadow !== "none" && t.getBoundingClientRect().right <= title.getBoundingClientRect().left + 1 &&
        row.getBoundingClientRect().height >= 50 && t.dateTime === t.textContent;
    })));
    assert.ok(await page.locator('[data-vowly-block="GALLERY"] img').count() >= 2);
    if (width === 390) {
      await page.getByRole("button",{name:"Открыть фотографию 1 на весь экран"}).click();
      assert.ok(await page.getByRole("dialog",{name:/Полноэкранная галерея/}).isVisible());
      await page.keyboard.press("Escape");
      assert.equal(await page.getByRole("dialog",{name:/Полноэкранная галерея/}).count(),0);
    }
    assert.ok(await page.locator('[data-vowly-block="DRESS_CODE"] .dress-moodboard img').count() >= 1);
    assert.equal(await page.locator('[data-vowly-block="MAP"] [data-location-actions]').count(),1);
    const location = page.locator('[data-vowly-block="MAP"] [data-location]');
    assert.equal(await location.locator("[data-map-frame]").count(),0);
    const route = location.locator("[data-map-route]");
    const routeUrl = new URL(await route.getAttribute("href"));
    assert.match(routeUrl.searchParams.get("rtext"),/^~55\.79[^,]*,37\.74/);
    if (width === 390) {
      // The public iframe is third-party; keep this runner isolated and check its actual URL instead.
      await page.route(/https:\/\/[^/]*yandex[^/]*\//, async req=>await req.fulfill({body:"<!doctype html><title>Map provider stub</title>",contentType:"text/html"}));
      await page.context().grantPermissions(["clipboard-read","clipboard-write"]);
      const toggle=location.locator("[data-map-toggle]");
      await toggle.click();
      const frame=location.locator("[data-map-frame]");
      await frame.waitFor();
      const embedUrl=new URL(await frame.getAttribute("src"));
      assert.match(embedUrl.searchParams.get("pt"),/^37\.74[^,]*,55\.79/);
      assert.equal(embedUrl.searchParams.has("text"),false);
      await location.locator("[data-map-copy]").click();
      const address=await page.locator('[data-vowly-block="MAP"] > p').textContent();
      await page.waitForFunction(async value => await navigator.clipboard.readText() === value,address?.trim());
      assert.equal(await toggle.getAttribute("aria-expanded"),"true");
      await toggle.click();
      assert.equal(await frame.count(),0);
    }
    assert.equal(await page.locator('[data-vowly-block="TRANSFER"] .transfer-details').count(),1);
    assert.equal(await page.locator('[data-vowly-block="WISHLIST"] .no-flowers-note').count(),1);
    const noteTitle = page.locator('[data-vowly-block="WISHLIST"] .no-flowers-note > span');
    const ink = await noteTitle.evaluate(x=>({color:getComputedStyle(x).color, size:Number.parseFloat(getComputedStyle(x).fontSize)}));
    assert.equal(ink.color,"rgb(255, 228, 185)");
    assert.ok(ink.size >= 23);

    assert.ok(await page.locator('[data-vowly-block="COORDINATOR"] h2').textContent());
    const faq = page.locator('[data-vowly-block="FAQ"] details').first();
    await faq.locator("summary").click();
    assert.equal(await faq.evaluate(x=>x.open),true);
    await page.locator('[data-vowly-block="RSVP"] > button').click();
    assert.ok(await page.locator(".rsvp-questionnaire").isVisible());
    assert.equal(await page.locator('[data-vowly-block="POST_WEDDING"]').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    assert.deepEqual(errors,[]);
    if(shots) {
      for (const block of ["TIMELINE","MAP","COORDINATOR","TRANSFER","GALLERY","DRESS_CODE","WISHLIST","FAQ"])
        await page.locator(`[data-vowly-block="${block}"]`).screenshot({path:shots + "/" + width + "-" + block + ".jpg"});
    }
    await page.close();
  }
  const after = await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
  await after.goto(new URL("/demo/red-window",origin).href);
  await after.getByRole("link",{name:/Как выглядит после свадьбы/}).click();
  await after.waitForURL(/\/after-wedding$/);
  await after.locator('[data-vowly-block="POST_WEDDING"]').waitFor();
  for (const chapter of ["HERO","GALLERY","POST_WEDDING"])
    assert.ok(await after.locator(`[data-vowly-block="${chapter}"]`).isVisible());
  for (const chapter of ["WELCOME","COUNTDOWN","RSVP","TIMELINE","MAP"])
    assert.equal(await after.locator(`[data-vowly-block="${chapter}"]`).count(),0);
  await after.getByRole("link",{name:"До свадьбы"}).click();
  await after.waitForURL(/\/demo\/red-window$/);
  await after.locator('[data-vowly-block="TIMELINE"]').waitFor();
  assert.ok(await after.locator('[data-vowly-block="TIMELINE"]').isVisible());
  await after.close();
  const ordinary = await browser.newPage();
  await ordinary.goto(new URL("/demo/midnight",origin).href);
  await ordinary.locator('[data-invitation-ready="true"]').waitFor();
  assert.equal(await ordinary.locator("[data-folk-moment]").count(),0);
  assert.ok(await ordinary.getByText("Наш день",{exact:true}).isVisible());
  console.log("PASS folk showcase: all 12 pre-wedding sections, sculpted schedule, full block data, interactive FAQ and RSVP, no overflow on 4 widths");
} finally { await browser.close(); }
