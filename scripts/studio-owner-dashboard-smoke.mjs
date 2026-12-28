import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

// Create and mutate fictional projects only in a fresh loopback database.
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Run only against a disposable loopback database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
const screenshots = process.env.VOWLY_SCREEN_DIR;
if (screenshots) await mkdir(screenshots, { recursive: true });
const faults = [], visualRegressions = [];
const marker = '[data-testid="studio-dashboard"]';
const selected = id => '[data-account-overview=' + JSON.stringify(id) + ']';
const project = id => '[data-account-project=' + JSON.stringify(id) + ']';
const layoutProof = (test, note) => { if (!test) visualRegressions.push(note); };

async function visitor({ width = 1440, height = 900, mobile = false } = {}) {
  const page = await browser.newPage({ baseURL: origin.origin, viewport: { width, height },
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1,
    locale: "ru-RU", reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"], serviceWorkers: "block", acceptDownloads: true });
  await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v1", "no"));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    ? route.continue() : route.abort());
  page.setDefaultTimeout(13_000);
  page.on("pageerror", error => faults.push(error.message));
  return page;
}

async function api(page, method, path, input, status) {
  const result = await page.evaluate(async ({ method, path, input }) => {
    const response = await fetch(path, { method, headers: { "Content-Type": "application/json" },
      body: input === undefined ? undefined : JSON.stringify(input) });
    return { status: response.status, text: await response.text() };
  }, { method, path, input });
  assert.equal(result.status, status, method + " " + path.split("/").slice(0, 3).join("/"));
  return JSON.parse(result.text);
}

const date = new Date().getUTCFullYear() + 2 + "-07-14";
async function make(page, first, second) {
  return api(page, "POST", "/api/wedding-sites", {
    theme: "EDITORIAL", templateStyle: "svet", partnerOneName: first, partnerTwoName: second,
    weddingDate: date, ceremonyTime: "16:00", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
  }, 201);
}
const weddingApi = id => "/api/wedding-sites/" + encodeURIComponent(id);
const account = id => "/dashboard?project=" + encodeURIComponent(id);
const chooser = page => page.locator("[data-account-project-toggle]");
async function layout(page, label, width, height) {
  if (width) await page.setViewportSize({ width, height });
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole("heading",{level:1,name:"Личный кабинет",exact:true}).waitFor();
  const shelf = page.locator("aside#planning");
  await shelf.getByRole("heading",{name:"Подготовка к свадьбе",exact:true}).waitFor();
  const projectTools = shelf.locator('a[href^="/dashboard/plan?"]');
  const eligible = !/^(empty|archived)-/.test(label);
  assert.equal(await projectTools.count(), eligible ? 5 : 0);
  assert.equal(await shelf.locator('a[href="/tools"]').count(), 1);
  if (eligible) assert.deepEqual(await projectTools.evaluateAll(links =>
    links.map(link => new URL(link.href).searchParams.get("tool"))), ["seating","drinks","menu","budget","transfer"]);
  assert.equal(await page.locator('#projects, nav[aria-label="Фильтр приглашений"], a[href*="state="]').count(),0);
  assert.equal(await page.getByText("Коллекция приглашений",{exact:true}).count(),0);
  const measure = await page.evaluate(() => {
    const rectangle = part => {
      const node = document.querySelector(part);
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height };
    };
    return {
      content:document.scrollingElement.scrollWidth, viewport:document.documentElement.clientWidth, height:innerHeight,
      shelf:rectangle("#planning"), invitation:rectangle('[aria-labelledby="project-heading"], [aria-labelledby="first-project-title"]'),
      guests:rectangle("#guests"), team:rectangle("#team") };
  });
  assert.ok(measure.content <= measure.viewport + 1,
    label + " has horizontal overflow " + JSON.stringify(measure));
  const { shelf:box, invitation, guests, viewport } = measure;
  layoutProof(box.width >= 266 && box.x >= 0 && box.right <= viewport + 1, label + ": shelf fits");
  if (viewport >= 900) {
    layoutProof(box.right <= invitation.x && Math.abs(box.y - invitation.y) < 1,
      label + ": planning sits to the left of the invitation or creation card");
  } else {
    layoutProof(box.y >= invitation.bottom && (!guests || box.bottom <= guests.y),
      label + ": planning follows the invitation before guest reports");
    if (guests) assert.ok(await page.locator('a[href="#planning"]').first().isVisible());
  }
  if (screenshots) {
    await page.screenshot({path:join(screenshots,"owner-"+label+".jpg"),
      type:"jpeg",quality:86,scale:"css",fullPage:true,timeout:22_000});
  }
  console.log("LAYOUT",label,JSON.stringify(measure));
  return measure;
}

async function choose(page, id) {
  const toggle = chooser(page);
  const box = await toggle.boundingBox();
  assert.ok(box && box.width >= 44 && box.height >= 44,"Invitation chooser has a tappable control");
  await toggle.click();
  const row = page.locator(project(id));
  await row.waitFor();
  assert.ok((await row.boundingBox()).height >= 44,"Invitation row is tappable");
  await row.click();
  await page.waitForURL(u => u.searchParams.get("project") === id);
  await page.locator(selected(id)).waitFor();
  assert.equal(await page.locator(project(id)).getAttribute("aria-current"),"true");
  assert.equal(await page.locator("[data-account-overview]").count(),1);
  assert.equal(await page.locator("[data-account-project]:visible").count(),0);
}
async function checkStage(page, id, stage) {
  const view = page.locator(selected(id));
  await view.waitFor();
  const actions = view.locator("#sharing");
  assert.equal(await actions.getAttribute("data-publication-stage"),stage,stage+" is shown for the selected project");
  const edit = actions.getByRole("link",{name:"Редактировать",exact:true});
  const preview = actions.getByRole("link",{name:"Предпросмотр",exact:true});
  assert.equal(await edit.getAttribute("href"),"/builder/"+id);
  assert.equal(await actions.locator("a,button").first().innerText(),"Редактировать");
  const first = await edit.boundingBox(), second = await preview.boundingBox();
  assert.ok(first.height >= 44 && second.height >= 44 && first.x + first.width <= second.x &&
    Math.abs(first.y-second.y) < 1, "Edit stays left of preview, including on phones");
  assert.notEqual(await edit.evaluate(link => getComputedStyle(link).backgroundColor),
    await preview.evaluate(link => getComputedStyle(link).backgroundColor), "Edit has a distinct fill");
  assert.equal(await actions.locator('a[href$="?tab=publish"]').count(),1);
  if (stage === "clean") {
    const guest = actions.getByRole("link",{name:"Открыть сайт",exact:true});
    assert.equal(await guest.locator("..").getByRole("button",{name:"Скопировать ссылку"}).count(),1);
    assert.equal(await preview.getAttribute("href"),(await guest.getAttribute("href"))+"?preview=1");
  } else {
    assert.equal(await actions.getByRole("button",{name:"Скопировать ссылку"}).count(),0);
  }
  return view;
}

try {
  const owner = await visitor();
  await owner.goto("/dashboard");
  await owner.locator(marker).waitFor();
  await owner.getByRole("heading",{name:"Создайте первое приглашение"}).waitFor();
  assert.equal(await owner.getByRole("link",{name:"Создать приглашение",exact:true}).getAttribute("href"),"/create");
  assert.equal(await owner.locator("[data-account-project]").count(),0);
  assert.equal(await chooser(owner).count(),0);
  await layout(owner,"empty-1440");
  const live = await make(owner,"Лев","Ирина");
  const draft = await make(owner,"Константин-Александр","Владислава-Анастасия");
  const old = await make(owner,"Григорий","Нина");
  const path = weddingApi(live.id);
  const visitorRecords = [
    { name:"Александра Отвечает", phone:"+79990000441", status:"ACCEPTED", foodPreference:"Рыба" },
    { name:"Владимир Ожидается", phone:"+79990000442", status:"PENDING" },
    { name:"Семён Отказывается", phone:"+79990000443", status:"DECLINED" },
  ];
  const signed = [];
  for (const {name,phone,...reply} of visitorRecords) {
    const { guest } = await api(owner,"POST",path+"/guests",{name,phone},201);
    signed.push({ token:guest.magicToken, reply });
  }
  await api(owner,"PATCH",path,{status:"PUBLISHED"},200);
  await api(owner,"PATCH",weddingApi(old.id),{status:"PUBLISHED"},200);
  await api(owner,"PATCH",weddingApi(old.id),{status:"ARCHIVED"},200);

  const guest = await visitor({width:390,height:844,mobile:true});
  await guest.goto("/dashboard");
  for (const {token,reply} of signed) {
    if (reply.status !== "PENDING") await api(guest,"PATCH","/api/guests/"+encodeURIComponent(token),reply,200);
  }
  await guest.close();
  const crew = "/api/crew-workspaces/" + encodeURIComponent(live.id);
  let board = await api(owner,"GET",crew,undefined,200);
  for (const [time,description] of [["12:30","Проверить свет"],["14:05","Встретить ведущую"]]) {
    board = await api(owner,"PATCH",crew,{action:"create",revision:board.revision,time,description},200);
  }
  const member = await api(owner,"POST",crew+"/members",{
    name:"Ольга Тестовая", role:"ORGANIZER", jobTitle:"Координатор", responsibility:"План съёмки",
  },201);

  await owner.goto(account(live.id));
  const liveView = await checkStage(owner,live.id,"clean");
  for (const width of [1440,1150]) {
    await layout(owner,"published-"+width,width,900);
  }
  assert.equal(await owner.locator("[data-account-project]").count(),3);
  assert.equal(await owner.locator(project(live.id)).getAttribute("aria-current"),"true");

  const report = liveView.locator("#guests"), team = liveView.locator("#team"), share = liveView.locator("#sharing");
  assert.match(await report.innerText(),/Придут\s*1/);
  assert.match(await report.innerText(),/Ждём ответ\s*1/);
  assert.match(await report.innerText(),/Не придут\s*1/);
  assert.match(await report.innerText(),/Ответов на приглашения:\s*2\s*из\s*3/);
  await report.getByText("Последние ответы и пожелания",{exact:true}).click();
  assert.match(await report.innerText(),/Александра Отвечает/);
  assert.match(await report.innerText(),/Семён Отказывается/);
  assert.doesNotMatch(await report.innerText(),/Владимир Ожидается/);
  assert.match(await team.innerText(),/Задач в плане\s*2/);
  assert.match(await team.innerText(),/Активных доступов\s*1/);
  assert.equal(await team.getByRole("link",{name:"Кабинет команды",exact:true}).getAttribute("href"),
    "/team/"+live.id+"?owner=1");
  const ownerMarkup = await owner.content();
  for (const {token} of signed) assert.ok(!ownerMarkup.includes(token),"Never expose guest tokens in dashboard HTML");
  assert.ok(!ownerMarkup.includes(member.invitationPath),"Never expose organizer invitation in dashboard HTML");
  assert.doesNotMatch(ownerMarkup,/7999000044[123]/);

  await share.getByRole("button",{name:"Скопировать ссылку",exact:true}).click();
  await owner.waitForFunction(url=>navigator.clipboard.readText().then(clip=>clip===url),
    origin.origin + "/wedding/" + live.slug);
  const exportLink = report.getByRole("link",{name:"Скачать CSV",exact:true});
  assert.equal(await exportLink.getAttribute("href"),path+"/guests/export");
  const [download] = await Promise.all([owner.waitForEvent("download"),exportLink.click()]);
  assert.match(download.suggestedFilename(),/\.csv$/i);
  const csv = await readFile(await download.path(),"utf8");
  for (const {name} of visitorRecords) assert.ok(csv.includes(name),"CSV belongs to the selected wedding");
  assert.doesNotMatch(csv,/Константин-Александр|Нина/);

  await choose(owner,draft.id);
  const draftView = await checkStage(owner,draft.id,"draft");
  assert.equal(await owner.locator("[data-account-project]").count(),3);
  assert.equal(await draftView.locator("#sharing").getByRole("button",{name:"Скопировать ссылку"}).count(),0);
  assert.equal(await draftView.locator("#sharing").getByRole("link",{name:"Предпросмотр"}).getAttribute("href"),
    "/wedding/"+draft.slug+"?preview=1");
  await layout(owner,"draft-1440",1440,900);
  await choose(owner,old.id);
  const archiveView = await checkStage(owner,old.id,"archived");
  assert.equal(await archiveView.getByRole("link",{name:"Опубликовать снова"}).getAttribute("href"),
    "/builder/"+old.id+"?tab=publish");
  await layout(owner,"archived-1440");
  await choose(owner,live.id);
  await owner.reload();
  await checkStage(owner,live.id,"clean");
  // The couple's authenticated session only, but with genuine mobile geometry.
  const ownerCookies = await owner.context().cookies();
  for (const [width,height] of [[320,680],[390,844]]) {
    const mobile = await visitor({width,height,mobile:true});
    await mobile.context().addCookies(ownerCookies);
    await mobile.goto(account(live.id));
    const mobileView = await checkStage(mobile,live.id,"clean");
    assert.equal(await mobile.locator("[data-account-project]:visible").count(),0);
    await layout(mobile,"published-"+width);
    const action = await mobileView.locator("#sharing").getByRole("link",{name:"Редактировать",exact:true}).boundingBox();
    layoutProof(action && action.height>=44 && action.y+action.height<=height,
      "Edit must stay in the first phone viewport at "+width);
    const toggle = chooser(mobile);
    const box = await toggle.boundingBox();
    layoutProof(box && box.y >= 0 && box.y + box.height <= height, "Chooser visible at " + width);
    await choose(mobile,draft.id);
    await checkStage(mobile,draft.id,"draft");
    assert.equal(new URL(mobile.url()).searchParams.get("project"),draft.id);
    await layout(mobile,"draft-"+width);
    await toggle.click();
    await mobile.locator(project(live.id)).waitFor();
    await toggle.click();
    await mobile.locator(project(live.id)).waitFor({state:"hidden"});
    assert.equal(new URL(mobile.url()).searchParams.get("project"),draft.id,"Closing keeps the selected invitation");
    await mobile.close();
  }

  const other = await visitor({width:390,height:844,mobile:true});
  await other.goto(account(live.id));
  await other.getByRole("heading",{name:"Создайте первое приглашение"}).waitFor();
  assert.equal(await other.locator(project(live.id)).count(),0);
  assert.doesNotMatch(await other.content(),/Александра Отвечает|79990000441/);
  assert.equal((await other.request.get(path+"/guests/export")).status(),403,
    "The export belongs to the owner, not to an unauthenticated visitor");
  await layout(other,"empty-390");
  const isolated = await make(other,"Юрий","Лидия");
  await other.goto(account(live.id));
  await checkStage(other,isolated.id,"draft");
  assert.equal(await other.locator(project(live.id)).count(),0,"A different owner can only see their own invitations");
  assert.equal(await other.locator(selected(live.id)).count(),0);
  assert.equal(await other.locator("#guests [href$='/guests/export']").count(),0);
  assert.equal(await chooser(other).count(),0);
  await layout(other,"single-390");
  await other.goto("/dashboard?state=published");
  await checkStage(other,isolated.id,"draft");
  await layout(other,"single-320",320,680);
  await layout(other,"single-1440",1440,900);
  const organizer = await visitor({width:390,height:844,mobile:true});
  await organizer.goto(member.invitationPath);
  await organizer.locator('[data-crew-workspace-role="ORGANIZER"]').waitFor();
  assert.equal(await organizer.locator('a[href^="/dashboard"]').count(),0,"Organizer link does not grant couple's dashboard");
  await organizer.close();
  assert.deepEqual(faults, []);
  assert.deepEqual(visualRegressions,[], "New dashboard visual contracts must pass after the redesign");
  console.log("PASS owner dashboard: planning shelf, single invitation and active selection, mobile fit and switching, guest and CSV privacy, explicit roles, and empty states.");
} finally {
  await browser.close();
}
