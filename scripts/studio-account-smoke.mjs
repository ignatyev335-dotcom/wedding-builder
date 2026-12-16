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
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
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
    theme: "BOTANICAL", templateStyle: "garden-plan", partnerOneName: name, partnerTwoName: "Сергей",
    weddingDate: date, ceremonyTime: "16:00", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
  },201);
}
async function fit(page, width) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 960 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "horizontal overflow at "+width);
  if (screenshots) await page.screenshot({path:screenshots+"/account-"+width+".png",fullPage:true});
}
try {
  const owner = await visitor();
  await owner.goto("/");
  await owner.setViewportSize({width:320,height:680});
  await owner.getByRole("link",{name:"Личный кабинет",exact:true}).waitFor();
  assert.ok(await owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.ok((await owner.getByRole("link",{name:"Личный кабинет",exact:true}).boundingBox()).height >= 44);
  await owner.getByRole("link",{name:"Личный кабинет",exact:true}).click();
  await owner.getByRole("heading",{name:"Личный кабинет",exact:true}).waitFor();
  await owner.getByRole("heading",{name:"Создайте первое приглашение"}).waitFor();
  await fit(owner,320);
  const a = await make(owner, "Майя");
  const b = await make(owner, "Варвара");
  const api = "/api/wedding-sites/" + a.id;
  const invited = await call(owner,"POST",api+"/guests",{name:"Тестовый гость",phone:"+79990000001"},201);
  await call(owner,"PATCH",api,{status:"PUBLISHED"},200);
  await owner.goto("/dashboard");
  await owner.locator('[data-account-project="'+a.id+'"]').click();
  await owner.locator('[data-account-overview="'+a.id+'"]').waitFor();
  const guests = owner.locator("#guests");
  assert.match(await guests.innerText(),/Ждём ответ\s*1/);
  const url = owner.locator("#sharing");
  await url.getByRole("button",{name:"Скопировать ссылку"}).click();
  assert.equal(await owner.evaluate(() => navigator.clipboard.readText()),origin.origin+"/wedding/"+a.slug);
  await owner.getByRole("link",{name:"Управлять гостями"}).click();
  await owner.locator('[data-studio-tab="guests"][aria-current="page"]').waitFor();
  assert.equal(await owner.getByRole("link",{name:"Мои приглашения",exact:true}).count(),0);
  await owner.getByRole("button",{name:"К правкам",exact:true}).click();
  await owner.getByRole("link",{name:"Мои приглашения",exact:true}).click();
  await owner.waitForURL(/\/dashboard\?project=/);
  assert.equal(new URL(owner.url()).searchParams.get("project"), a.id);
  await owner.getByRole("heading",{name:"Личный кабинет",exact:true}).waitFor();
  await owner.getByRole("link",{name:"Черновики",exact:false}).click();
  await owner.locator('[data-account-overview="'+b.id+'"]').waitFor();
  assert.equal(await owner.locator("[data-account-project]").count(),1);
  assert.equal(await owner.locator("[data-account-project]").getAttribute("data-account-project"),b.id);
  await owner.getByRole("link",{name:"Опубликованные",exact:false}).click();
  await owner.locator('[data-account-overview="'+a.id+'"]').waitFor();
  assert.equal(await owner.locator("[data-account-project]").getAttribute("data-account-project"),a.id);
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
  await url.getByText("Настройки приглашения",{exact:true}).click();
  await url.getByRole("button",{name:"Снять с публикации"}).click();
  await url.getByRole("button",{name:"Скрыть от гостей",exact:true}).click();
  await owner.getByRole("link",{name:"Скрытые",exact:false}).click();
  await owner.locator('[data-account-status="ARCHIVED"]').waitFor();
  assert.equal(await owner.locator("#sharing").getByRole("button",{name:"Скопировать ссылку"}).count(),0);
  assert.deepEqual(errors,[]);
  console.log("Account: discovery, owner workspace, guest/export privacy, clipboard, owner navigation, filters and archive passed.");
} finally {
  await browser.close();
}
