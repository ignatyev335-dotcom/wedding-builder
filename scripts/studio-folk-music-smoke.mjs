import assert from "node:assert/strict";
import { createLegacyFixture } from "./studio-legacy-fixture.mjs";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost","127.0.0.1"].includes(origin.hostname) && process.env.VOWLY_DISPOSABLE_DB === "1");
const expected = new Map([
  ["vowly-folk-honey",["Медовый свет","/vowly/audio/folk-honey.mp3","/demo/red-window"]],
  ["vowly-folk-silver",["Серебро на снегу","/vowly/audio/folk-silver.mp3","/demo/silver-frost"]],
  ["vowly-folk-thread",["Льняная нить","/vowly/audio/folk-thread.mp3","/demo/linen-vow"]],
]);
const {chromium} = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH || undefined,
  args:["--no-sandbox","--disable-gpu","--renderer-process-limit=3"]});
const options = {baseURL:origin.origin,viewport:{width:390,height:844},reducedMotion:"reduce"};
async function playback(page,audio) {
  await page.waitForFunction(el=>!el.paused && el.currentTime > .08,await audio.elementHandle());
  assert.ok(await audio.evaluate(el=>Number.isFinite(el.duration) && el.duration > 40));
}
async function onlyPaused(page) {
  assert.ok(await page.locator("audio").evaluateAll(els=>els.every(el=>!el.autoplay && el.paused && el.currentTime===0)));
}
try {
  const page = await browser.newPage(options);
  const catalog=await page.request.get("/api/catalog");
  assert.equal(catalog.status(),200);
  const tracks=(await catalog.json()).tracks;
  for (const [id,[title,url,demo]] of expected) {
    assert.equal(tracks.find(x=>x.id===id)?.title,title);
    assert.equal(tracks.find(x=>x.id===id)?.fileUrl,url);
    const file=await page.request.get(url,{headers:{Range:"bytes=0-2047"}});
    assert.ok([200,206].includes(file.status()));
    assert.match(file.headers()["content-type"],/audio\/(mpeg|mp3)/);
    await page.goto(demo);
    await page.locator('[data-invitation-ready="true"]').waitFor();
    assert.equal(await page.locator("#folk-music [data-sample-track]").count(),3);
    await onlyPaused(page);
    const soundtrack=page.locator("[data-cover-audio] audio");
    assert.equal(await soundtrack.getAttribute("src"),url);
    await page.getByRole("button",{name:"Включить музыку",exact:true}).click();
    await playback(page,soundtrack);
    const choices=page.locator("#folk-music audio");
    const a=choices.nth(0),b=choices.nth(1);
    // Compare uses the same elements as the native controls; selecting a different
    // audio source on the demo pauses the previous one, including the cover.
    await a.evaluate(el=>el.play());
    await playback(page,a);
    assert.ok(await soundtrack.evaluate(el=>el.paused));
    await b.evaluate(el=>el.play());
    await playback(page,b);
    assert.ok(await a.evaluate(el=>el.paused));
    await b.evaluate(el=>el.pause());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
  }
  await page.close();

  const owner=await browser.newPage(options);
  await owner.goto("/create?theme=red-window");
  await owner.locator('[data-create-ready="true"]').waitFor();
  await owner.locator('[name="partnerOneName"]').fill("Ольга");
  await owner.locator('[name="partnerTwoName"]').fill("Дмитрий");
  await owner.locator('[name="weddingDate"]').fill("2031-07-14");
  await owner.locator('[name="acceptedTerms"]').check();
  await createLegacyFixture(owner);
  await owner.locator('[data-studio-tab="design"]').click();
  await owner.locator('[data-design-tab="music"]').click();
  const panel=owner.getByTestId("studio-music");
  await panel.getByRole("button",{name:"Выбрать трек: Льняная нить"}).waitFor();
  assert.deepEqual(await panel.locator("li strong").allTextContents().then(x=>x.slice(0,3)),[...expected.values()].map(x=>x[0]));
  const saved=owner.waitForResponse(r=>r.request().method()==="PATCH" && /\/content$/.test(r.url()) && r.request().postDataJSON().musicTrack==="vowly-folk-thread");
  await panel.getByRole("button",{name:"Выбрать трек: Льняная нить"}).click();
  assert.equal((await saved).status(),200);
  await owner.locator('[data-save-state="saved"]').waitFor({state:"attached"});
  await owner.reload();
  await owner.locator('[data-vowly-studio="ready"]').waitFor();
  if (!await panel.isVisible()) {
    await owner.locator('[data-studio-tab="design"]').click();
    await owner.locator('[data-design-tab="music"]').click();
  }
  await panel.getByRole("button",{name:"Убрать трек: Льняная нить"}).waitFor();
  await owner.locator('[data-studio-tab="publish"]').click();
  const button=owner.getByRole("button",{name:"Опубликовать приглашение",exact:true});
  const blocked=owner.waitForResponse(r=>r.request().method()==="PATCH" && r.status()===422);
  await button.click();
  assert.equal((await (await blocked).json()).code,"PHOTO_REQUIRED");
  await owner.getByTestId("publish-add-photo").click();
  await owner.getByTestId("cover-photo-input").setInputFiles("public/vowly/editorial-couple.webp");
  await owner.getByTestId("cover-photo-preview").locator("img").waitFor();
  await owner.locator('[data-studio-tab="publish"]').click();
  await button.click();
  const link=owner.locator(".publish-result > a");
  await link.waitFor();
  const guest=await browser.newPage(options);
  await guest.goto(await link.getAttribute("href"));
  await guest.locator('[data-invitation-ready="true"]').waitFor();
  assert.equal(await guest.locator(".public-language-switch").count(),0);
  assert.equal(await guest.locator("#folk-music").count(),0);
  const audio=guest.locator("[data-cover-audio] audio");
  assert.equal(await audio.count(),1);
  assert.equal(await audio.getAttribute("src"),"/vowly/audio/folk-thread.mp3");
  if (await audio.evaluate(el=>el.paused)) await guest.getByRole("button",{name:"Включить музыку",exact:true}).click();
  await playback(guest,audio);
  await guest.getByRole("button",{name:"Поставить музыку на паузу",exact:true}).click();
  assert.ok(await audio.evaluate(el=>el.paused));
  console.log("PASS folk music: three playable originals, one active player on demos, selection persists and guests can stop playback");
} finally { await browser.close(); }
