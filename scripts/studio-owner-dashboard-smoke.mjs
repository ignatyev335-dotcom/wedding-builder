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
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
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
    theme: "WHISPER", templateStyle: "WHISPER", partnerOneName: first, partnerTwoName: second,
    weddingDate: date, ceremonyTime: "16:00", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
  }, 201);
}
const weddingApi = id => "/api/wedding-sites/" + encodeURIComponent(id);
const account = id => "/dashboard?project=" + encodeURIComponent(id);
const pick = { all: /^Все(?:\s|$)/u, published: /^Опубликованные(?:\s|$)/u,
  draft: /^Черновики(?:\s|$)/u, archived: /^Скрытые(?:\s|$)/u };
const rail = page => page.locator("#projects");

async function layout(page, label, width, height) {
  if (width) await page.setViewportSize({ width, height });
  await page.evaluate(() => document.fonts.ready);
  const measure = await page.evaluate(() => {
    const rectangle = part => {
      const node = document.querySelector(part);
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height };
    };
    return { layout:document.querySelector('[data-testid="studio-dashboard"]')?.getAttribute("data-account-layout"),
      content:document.scrollingElement.scrollWidth, viewport:document.documentElement.clientWidth, height:innerHeight,
      projects:rectangle("#projects"), overview:rectangle("#overview"),
      railFirst:Boolean(document.querySelector("#projects")?.compareDocumentPosition(
        document.querySelector("#overview") ?? document.body) & Node.DOCUMENT_POSITION_FOLLOWING),
      guests:rectangle("#guests"), team:rectangle("#team") };
  });
  assert.ok(measure.content <= measure.viewport + 1,
    label + " has horizontal overflow " + JSON.stringify(measure));
  if (screenshots) {
    await page.screenshot({path:join(screenshots,"owner-"+label+".jpg"),
      type:"jpeg",quality:86,scale:"css",fullPage:true,timeout:22_000});
  }
  console.log("LAYOUT",label,JSON.stringify(measure));
  return measure;
}

async function openChooser(page, fallback = true) {
  const candidates = page.locator([
    'button[aria-controls="projects"]',
    'summary[aria-controls="projects"]',
    '[data-account-project-toggle]',
    'a[href="#projects"]',
  ].join(",")).filter({ visible:true });
  if (await candidates.count() > 0) {
    const entry = candidates.first();
    const box = await entry.boundingBox();
    assert.ok(box && box.width >= 44 && box.height >= 44,"Project chooser has a tappable control");
    const viewport = page.viewportSize();
    layoutProof(box.y>=0 && box.y+box.height<=viewport.height,
      "The "+viewport.width+"px project chooser is reachable without an initial scroll");
    if (await entry.getAttribute("aria-expanded") !== "true") await entry.click();
    return;
  }
  assert.ok(fallback && await rail(page).isVisible(), "Project chooser must be available");
}

async function setFilter(page, name, id) {
  const selector = 'nav[aria-label="Фильтр приглашений"]';
  const filter = rail(page).locator(selector).getByRole("link",{name:pick[name]});
  await filter.click();
  await page.waitForURL(u => (u.searchParams.get("state") ?? "all") === name);
  if (id) await page.locator(selected(id)).waitFor();
  assert.equal(await filter.getAttribute("aria-current"), "page", "Visual filter active state follows navigation");
}

async function choose(page, id) {
  await rail(page).locator(project(id)).click();
  await page.waitForURL(u => u.searchParams.get("project") === id);
  const panel = page.locator(selected(id));
  await panel.waitFor();
  assert.equal(await rail(page).locator(project(id)).getAttribute("aria-current"),"true");
  assert.equal(await page.locator("[data-account-overview]").count(),1);
  return panel;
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
    const size = await layout(owner,"published-"+width,width,900);
    layoutProof(size.layout === "atelier-ledger","Account is not the atelier-ledger at "+width+" px");
    layoutProof(size.projects && size.overview && size.projects.right <= size.overview.x,
      "At "+width+" px the project chooser must be to the left of the selected wedding");
    layoutProof(size.railFirst,"At "+width+" px keyboard navigation must reach the left rail before the wedding");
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

  await setFilter(owner,"draft",draft.id);
  const draftView = await checkStage(owner,draft.id,"draft");
  assert.equal(await owner.locator("[data-account-project]").count(),1);
  assert.equal(await draftView.locator("#sharing").getByRole("button",{name:"Скопировать ссылку"}).count(),0);
  assert.equal(await draftView.locator("#sharing").getByRole("link",{name:"Предпросмотр"}).getAttribute("href"),
    "/wedding/"+draft.slug+"?preview=1");
  await layout(owner,"draft-1440",1440,900);
  await setFilter(owner,"archived",old.id);
  const archiveView = await checkStage(owner,old.id,"archived");
  assert.equal(await archiveView.getByRole("link",{name:"Опубликовать снова"}).getAttribute("href"),
    "/builder/"+old.id+"?tab=publish");
  await layout(owner,"archived-1440");
  await setFilter(owner,"published",live.id);
  assert.equal(await owner.locator("[data-account-project]").count(),1);
  await setFilter(owner,"all");
  assert.equal(await owner.locator("[data-account-project]").count(),3);
  await choose(owner,draft.id);
  await choose(owner,live.id);

  // The couple's authenticated session only, but with genuine mobile geometry.
  const ownerCookies = await owner.context().cookies();
  for (const [width,height] of [[320,680],[390,844]]) {
    const mobile = await visitor({width,height,mobile:true});
    await mobile.context().addCookies(ownerCookies);
    await mobile.goto(account(live.id));
    const mobileView = await checkStage(mobile,live.id,"clean");
    const atelier = await mobile.locator(marker).getAttribute("data-account-layout") === "atelier-ledger";
    if (atelier) assert.equal(await rail(mobile).isVisible(),false,"Start mobile with the wedding, not the chooser");
    await layout(mobile,"published-"+width);
    const action = await mobileView.locator("#sharing").getByRole("link",{name:"Редактировать",exact:true}).boundingBox();
    layoutProof(action && action.height>=44 && action.y+action.height<=height,
      "Edit must stay in the first phone viewport at "+width);
    await openChooser(mobile);
    const row = rail(mobile).locator(project(draft.id));
    await row.waitFor();
    assert.ok((await row.boundingBox()).height>=44,"The mobile project row is tappable");
    await choose(mobile,draft.id);
    await checkStage(mobile,draft.id,"draft");
    assert.equal(new URL(mobile.url()).searchParams.get("project"),draft.id);
    if (atelier) assert.equal(await rail(mobile).isVisible(),false,"Selecting a project closes the mobile chooser");
    await layout(mobile,"draft-"+width);
    if (atelier) {
      await mobile.goto(account(live.id));
      await checkStage(mobile,live.id,"clean");
      await openChooser(mobile);
      const dismiss = rail(mobile).getByRole("link",{name:"Вернуться к приглашению",exact:true});
      assert.ok((await dismiss.boundingBox())?.height>=44,"The mobile chooser has a tappable dismiss");
      await dismiss.click();
      await rail(mobile).waitFor({state:"hidden"});
      await checkStage(mobile,live.id,"clean");
      assert.equal(new URL(mobile.url()).searchParams.get("project"),live.id,"Dismissing never changes the selected wedding");
    }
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
  await other.goto("/dashboard?state=published");
  assert.equal(await other.locator("[data-account-overview]").count(),0,"An empty filter must not silently restore a different project");
  await openChooser(other);
  await setFilter(other,"all",isolated.id);

  const organizer = await visitor({width:390,height:844,mobile:true});
  await organizer.goto(member.invitationPath);
  await organizer.locator('[data-crew-workspace-role="ORGANIZER"]').waitFor();
  assert.equal(await organizer.locator('a[href^="/dashboard"]').count(),0,"Organizer link does not grant couple's dashboard");
  await organizer.close();
  assert.deepEqual(faults, []);
  assert.deepEqual(visualRegressions,[], "New dashboard visual contracts must pass after the redesign");
  console.log("PASS owner dashboard: atelier ledger, exact filters and active selection, mobile fit and switching, guest and CSV privacy, explicit roles, and empty states.");
} finally {
  await browser.close();
}
