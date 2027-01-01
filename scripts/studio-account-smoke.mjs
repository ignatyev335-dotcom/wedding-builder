import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1", "Test only against a disposable loopback database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-gpu", "--renderer-process-limit=3"] });
const screenshots = process.env.VOWLY_SCREEN_DIR;
if (screenshots) await mkdir(screenshots, { recursive: true });
const errors = [];
async function visitor() {
  const page = await browser.newPage({ baseURL: origin.origin, viewport: {width: 390, height: 844},
    permissions: ["clipboard-read", "clipboard-write"], reducedMotion: "reduce" });
  page.setDefaultTimeout(30000);
  await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v1", "no"));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  page.on("pageerror", e => errors.push(e.message));
  return page;
}
const call = async (page, method, uri, data, status) => {
  const res = await page.evaluate(async ({ method, uri, data }) => {
    const response = await fetch(uri, { method, headers: { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data) });
    return { status: response.status, text: await response.text() };
  }, { method, uri, data });
  assert.equal(res.status, status, method + " " + uri + ": " + res.text);
  return JSON.parse(res.text);
};
const date = new Date().getFullYear() + 2 + "-07-14";
async function make(page, name) {
  return call(page,"POST","/api/wedding-sites",{
    theme: "EDITORIAL", templateStyle: "svet", partnerOneName: name, partnerTwoName: "Сергей",
    weddingDate: date, ceremonyTime: "16:00", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
  },201);
}
async function fit(page, width) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 960 });
  // A full navigation can attach the account HTML before its grid styles have loaded.
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "horizontal overflow at "+width);
  if (screenshots) await page.screenshot({path:screenshots+"/account-"+width+".png",fullPage:true});
}
async function choose(page, id) {
  await page.locator("[data-account-project-toggle]").click();
  await page.locator('[data-account-project="'+id+'"]').click();
  await page.locator('[data-account-overview="'+id+'"]').waitFor();
  assert.equal(new URL(page.url()).searchParams.get("project"),id);
  assert.equal(await page.locator("[data-account-project]:visible").count(),0);
}
try {
  const owner = await visitor();
  await owner.goto("/");
  await owner.setViewportSize({width:320,height:680});
  await owner.getByRole("link",{name:"Личный кабинет",exact:true}).first().waitFor();
  assert.ok(await owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.ok((await owner.getByRole("link",{name:"Личный кабинет",exact:true}).first().boundingBox()).height >= 44);
  await owner.getByRole("link",{name:"Личный кабинет",exact:true}).first().click();
  const title = owner.getByRole("heading",{name:"Личный кабинет",level:1,exact:true});
  await title.waitFor();
  assert.equal(await owner.locator("header").getByText("Личный кабинет",{exact:true}).count(),0);
  await owner.getByRole("heading",{name:"Создайте первое приглашение"}).waitFor();
  assert.equal(await owner.getByRole("link",{name:"Создать приглашение",exact:true}).getAttribute("href"),"/create");
  assert.equal(await owner.locator('a[data-style], [data-account-project-toggle]').count(),0);
  await owner.locator("#planning").getByRole("heading",{name:"Подготовка к свадьбе"}).waitFor();
  await fit(owner,320);
  const a = await make(owner, "Майя");
  await owner.goto("/dashboard");
  await owner.locator('[data-account-overview="'+a.id+'"]').waitFor();
  assert.equal(await owner.locator("[data-account-project-toggle]").count(),0);
  await fit(owner,320);
  assert.ok(await title.evaluate(h => h.offsetHeight < 1.5 * parseFloat(getComputedStyle(h).fontSize)));
  await owner.locator('a[href="#planning"]').click();
  await owner.waitForURL(/#planning$/);
  await owner.waitForFunction(() => {
    const shelf = document.querySelector("#planning").getBoundingClientRect();
    return shelf.top >= document.querySelector("header").getBoundingClientRect().bottom && shelf.top < innerHeight;
  });
  const b = await make(owner, "Варвара");
  const api = "/api/wedding-sites/" + a.id;
  const invited = await call(owner,"POST",api+"/guests",{name:"Тестовый гость",phone:"+79990000001"},201);
  await call(owner,"PATCH",api,{status:"PUBLISHED"},200);
  await owner.goto("/dashboard");
  assert.equal(await owner.locator("[data-account-project]").count(),2);
  await choose(owner,b.id);
  await choose(owner,a.id);
  const selected = owner.locator('[data-account-overview="'+a.id+'"]');
  for (const width of [320,390,1440]) await fit(owner,width);
  assert.equal(await selected.locator("#sharing").getAttribute("data-publication-stage"),"clean");
  assert.equal(await selected.getByRole("link",{name:"Кабинет команды",exact:true}).getAttribute("href"),
    "/team/"+a.id+"?owner=1");
  assert.equal(await selected.getByRole("link",{name:"Настроить анкету"}).getAttribute("href"),
    "/builder/"+a.id+"?tab=guests&section=rsvp");
  assert.equal(await selected.getByRole("link",{name:"Открыть сайт",exact:true}).getAttribute("href"),
    "/wedding/"+a.slug);
  assert.ok(!(await owner.content()).includes(invited.guest.magicToken));
  const guests = owner.locator("#guests");
  assert.match(await guests.innerText(),/Ждём ответ\s*1/);
  const url = owner.locator("#sharing");
  await url.getByRole("button",{name:"Скопировать ссылку"}).click();
  await owner.waitForFunction(url => navigator.clipboard.readText().then(text => text === url), origin.origin+"/wedding/"+a.slug);
  await owner.setViewportSize({width:320,height:680});
  await owner.evaluate(() => window.scrollTo(0,0));
  const action = await url.getByRole("link",{name:"Редактировать",exact:true}).boundingBox();
  assert.ok(action.height >= 44 && action.y + action.height <= 680,"the main action should fit the first mobile viewport");
  await owner.getByRole("link",{name:"Управлять гостями"}).click();
  await owner.locator('[data-studio-tab="guests"][aria-current="page"]').waitFor();
  const dashboard = owner.getByRole("link",{name:"Личный кабинет",exact:true}).first();
  if (!(await dashboard.isVisible())) await owner.getByRole("button",{name:"К правкам",exact:true}).click();
  await dashboard.click();
  await owner.waitForURL(/\/dashboard\?project=/);
  assert.equal(new URL(owner.url()).searchParams.get("project"), a.id);
  await title.waitFor();
  await choose(owner,b.id);
  assert.equal(await url.getAttribute("data-publication-stage"), "draft");
  assert.equal(await url.getByRole("button",{name:"Скопировать ссылку"}).count(),0);
  assert.equal(await url.getByRole("link",{name:"Предпросмотр"}).getAttribute("href"),"/wedding/"+b.slug+"?preview=1");
  assert.equal(await owner.locator("[data-account-project]").count(),2);
  await choose(owner,a.id);
  const csv = await owner.evaluate(async path => {
    const response = await fetch(path);
    return { status: response.status, text: await response.text() };
  }, api+"/guests/export");
  assert.equal(csv.status,200);
  assert.match(csv.text,/Тестовый гость/);
  assert.ok((await owner.content()).includes("Тестовый гость") === false, "pending names not embedded in overview");
  const guest = await visitor();
  await guest.goto("/");
  await call(guest,"PATCH","/api/guests/"+invited.guest.magicToken,{status:"ACCEPTED",foodPreference:"Рыба"},200);
  await guest.close();
  await owner.reload();
  await owner.locator('[data-account-overview="'+a.id+'"]').waitFor();
  assert.match(await guests.innerText(),/Придут\s*1/);
  assert.match(await guests.innerText(),/Ответов на приглашения: 1 из 1/);
  await guests.getByText("Последние ответы и пожелания").click();
  assert.match(await guests.innerText(),/Тестовый гость/);
  assert.doesNotMatch(await owner.content(),/79990000001/);
  for (const width of [320,390,768,1440]) await fit(owner,width);
  const outsider = await visitor();
  await outsider.goto("/dashboard?project="+a.id);
  await outsider.getByRole("heading",{name:"Создайте первое приглашение"}).waitFor();
  assert.doesNotMatch(await outsider.content(),/Тестовый гость|Майя|79990000001/);
  assert.equal((await outsider.request.get(api+"/guests/export")).status(),403);
  async function save(patch) {
    const saved = await call(owner,"GET",api,undefined,200);
    return call(owner,"PATCH",api+"/content",{...saved,designThemeId:null,decorativeAssetId:null,...patch},200);
  }
  async function reloadLive(stage, note) {
    await owner.reload();
    await selected.waitFor();
    assert.equal(await url.getAttribute("data-publication-stage"),stage);
    if (note) assert.match(await url.innerText(),note);
    assert.equal(await url.getByRole("link",{name:"Обновить публикацию",exact:true}).count(),0);
    assert.equal(await url.getByRole("link",{name:"Открыть сайт",exact:true}).getAttribute("href"),"/wedding/"+a.slug);
    await url.getByRole("button",{name:"Скопировать ссылку",exact:true}).click();
    await owner.waitForFunction(url => navigator.clipboard.readText().then(text => text === url), origin.origin+"/wedding/"+a.slug);
  }
  async function seeGuest(text) {
    assert.equal((await outsider.goto("/wedding/"+a.slug)).status(),200);
    await outsider.locator('main[data-invitation-ready="true"]').waitFor();
    assert.match(await outsider.locator('[data-vowly-block="WELCOME"]').innerText(),text);
  }
  await save({invitationText:"Новость сразу на сайте"});
  await reloadLive("clean");
  await seeGuest(/Новость сразу на сайте/);
  const { photoComposer } = await call(owner,"GET",api,undefined,200);
  await save({photoComposer:{...photoComposer,edition:"MINIMAL"},heroImageDesktop:null,heroImageMobile:null,coverPhoto:null,
    invitationText:"Эту новость удерживает обложка"});
  await reloadLive("dirty",/Гости видят прежнюю версию/);
  assert.equal(await url.getByRole("link",{name:"Добавить фото",exact:true}).getAttribute("href"),"/builder/"+a.id+"?tab=design&section=cover");
  await seeGuest(/Новость сразу на сайте/);
  await save({photoComposer});
  await reloadLive("clean");
  await seeGuest(/Эту новость удерживает обложка/);
  await url.getByText("Настройки приглашения",{exact:true}).click();
  await url.getByRole("button",{name:"Снять с публикации"}).click();
  const archived = owner.waitForResponse(r => r.url().endsWith(api) && r.request().method()==="PATCH");
  await url.getByRole("button",{name:"Скрыть от гостей",exact:true}).click();
  assert.equal((await archived).status(),200);
  await selected.locator('[data-account-status="ARCHIVED"]').waitFor();
  await choose(owner,b.id);
  await choose(owner,a.id);
  assert.equal(await owner.locator("#sharing").getByRole("button",{name:"Скопировать ссылку"}).count(),0);
  assert.equal(await url.getAttribute("data-publication-stage"),"archived");
  assert.equal(await url.getByRole("link",{name:"Опубликовать снова"}).getAttribute("href"),"/builder/"+a.id+"?tab=publish");
  assert.match(await guests.innerText(),/Придут\s*1/);
  assert.deepEqual(errors,[]);
  console.log("Account: discovery, owner workspace, mobile first action, saved public edits and cover-blocked edits, guest/export privacy, clipboard, owner navigation, planning and switching and archive passed.");
} finally {
  await browser.close();
}
