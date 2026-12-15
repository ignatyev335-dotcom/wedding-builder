import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH,
  args:["--no-sandbox","--disable-dev-shm-usage"]});
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});

async function pageAt(width){
  const ctx=await browser.newContext({viewport:{width,height:900},hasTouch:width<880,locale:"ru-RU",reducedMotion:"reduce"});
  await ctx.route("**/*",route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
  await ctx.addInitScript(()=>localStorage.setItem("vowly-cookie-consent","accepted"));
  return ctx.newPage();
}
const task="Подготовить стойку у входа";
const comment="Стойка готова, проверю крепления утром.";
const denied=r=>assert.ok([401,403,404].includes(r.status()), "unauthorized write or read returns no workspace");
async function json(response,status){
  assert.equal(response.status(),status);
  assert.match(response.headers()["cache-control"] ?? "",/no-store/);
  return response.json();
}
function fixtureLink(link) {
  const view=new URL(link,origin);
  assert.equal(view.origin,origin.origin);
  assert.match(view.hash,/^#invite=[A-Za-z0-9_-]{43}$/);
  assert.equal(view.search,"");
  return {view,token:view.hash.slice("#invite=".length)};
}

try {
  const owner=await pageAt(1440), organizer=await pageAt(390), member=await pageAt(320);
  const failedRequests=[];
  for(const page of [owner,organizer,member]){
    page.on("response",response=>{
      const path=new URL(response.url()).pathname;
      // Do not log bodies, headers or query fragments from credential requests.
      if(response.status()>=400 && path.includes("/api/crew-workspaces/"))
        failedRequests.push(response.request().method()+" "+path.split("/").at(-1)+" "+response.status());
    });
  }
  await owner.goto(new URL("/create?theme=in-frame",origin).href);
  await owner.locator('[data-create-ready="true"]').waitFor();
  await owner.getByLabel("Имя жениха",{exact:true}).fill("Илья");
  await owner.getByLabel("Имя невесты",{exact:true}).fill("Мила");
  await owner.locator('[name="weddingDate"]').fill("2032-02-29");
  await owner.locator('[name="acceptedTerms"]').check();
  await owner.getByTestId("create-invitation").click();
  await owner.waitForURL(/\/builder\//);
  const siteId = new URL(owner.url()).pathname.split("/").at(-1);
  const api = new URL("/api/crew-workspaces/"+siteId,origin).href;
  const call=(page,{method="GET",token,data,staff=false}={})=>page.request.fetch(api+(staff?"/members":""),{
    method, data, headers:{...(method==="GET"?{}:{Origin:origin.origin,"Sec-Fetch-Site":"same-origin"}),
      ...(token?{"X-Crew-Token":token}:{})},
  });
  const deniedAnonymous=await call(member);
  denied(deniedAnonymous);

  await owner.locator('[data-studio-tab="guests"]').click();
  await owner.locator('[aria-controls="guest-day"]').click();
  const day=owner.locator("#guest-day");
  await day.getByRole("button",{name:"Добавить пункт тайминга",exact:true}).click();
  const field=day.getByRole("textbox",{name:"Описание задачи",exact:true});
  await field.fill(task);
  await day.getByLabel("Время",{exact:true}).fill("09:10");
  await day.getByRole("button",{name:"Передать организатору",exact:true}).click();
  await day.getByLabel("Имя организатора",{exact:true}).fill("Анна Организатор");
  await day.getByRole("button",{name:"Создать ссылку",exact:true}).click();
  const share=day.getByLabel("Ссылка для организатора",{exact:true});
  try { await share.waitFor({timeout:8000}); }
  catch (error) {
    throw new Error("Handoff did not expose a link. "+failedRequests.join("; ")+" "+(await day.locator('[role="alert"]').allTextContents()).join(" "),{cause:error});
  }
  const {view:orgUrl,token:orgToken}=fixtureLink(await share.inputValue());
  if(shots) await owner.screenshot({path:shots+"/owner-handoff.png"});

  await organizer.goto(orgUrl.href);
  await organizer.locator("[data-crew-workspace]").waitFor();
  await organizer.getByText(task,{exact:true}).first().waitFor();
  assert.equal(new URL(organizer.url()).hash,"","capability is removed from the visible URL after redemption");
  let board=await json(await call(organizer,{token:orgToken}),200);
  assert.equal(board.role,"ORGANIZER");
  const taskId=board.tasks[0].id;
  assert.equal(board.tasks[0].description,task);
  assert.equal(board.tasks[0].time,"09:10");
  // These writes use the browser UI, exercising actual user-agent Origin and
  // no-referrer behavior rather than manufacturing the headers in the test.
  await organizer.locator('[data-crew-panel="team"]').click();
  await organizer.getByRole("button",{name:"Пригласить участника",exact:true}).click();
  await organizer.getByLabel("Имя участника",{exact:true}).fill("Лев Площадка");
  await organizer.getByRole("combobox",{name:"Должность",exact:true}).selectOption("Представитель площадки");
  await organizer.getByRole("button",{name:"Подставить пример обязанностей",exact:true}).click();
  assert.match(await organizer.getByRole("textbox",{name:/За что отвечает/}).inputValue(),/Открыть доступ/);
  if(shots) await organizer.screenshot({path:shots+"/organizer-invite.png"});
  await organizer.locator('[data-crew-action="invite"]').click();
  const invitedLink=organizer.locator("[data-crew-invitation-link]");
  await invitedLink.waitFor();
  const {view:memberUrl,token:memberToken}=fixtureLink(await invitedLink.inputValue());
  board=await json(await call(organizer,{token:orgToken}),200);
  const memberId=board.members.find(row=>row.role==="MEMBER" && row.name==="Лев Площадка")?.id;
  assert.ok(memberId);
  assert.equal(board.members.find(row=>row.id===memberId).jobTitle,"Представитель площадки");
  await organizer.locator('[data-crew-panel="plan"]').click();
  await organizer.locator('[data-crew-action="edit"]').click();
  const edit=organizer.locator('[data-crew-task-form="edit"]');
  await edit.getByLabel("Время",{exact:true}).fill("09:20");
  await edit.getByLabel("Ответственный",{exact:true}).selectOption(memberId);
  const assignment=organizer.waitForResponse(response=>response.url()===api && response.ok() &&
    response.request().method()==="PATCH" && response.request().postDataJSON().action==="edit");
  await edit.locator('[data-crew-action="save"]').click();
  await assignment;
  assert.equal(await organizer.getByRole("button",{name:"Обновить план",exact:true}).count(),0);
  assert.equal(await day.getByRole("button",{name:"Обновить тайминг",exact:true}).count(),0);
  const ownerUrl=owner.url();
  await owner.bringToFront();
  await owner.waitForFunction(()=>document.querySelector('#guest-day input[type="time"]')?.value==="09:20");
  assert.equal(owner.url(),ownerUrl);
  await organizer.locator('[data-crew-panel="team"]').click();
  const person=organizer.locator("[data-crew-member="+JSON.stringify(memberId)+"]");
  await person.getByRole("button",{name:/Изменить карточку/}).click();
  await person.getByRole("combobox",{name:"Должность",exact:true}).selectOption("custom");
  await person.getByLabel("Название должности",{exact:true}).fill("Менеджер банкетного зала");
  await person.getByRole("textbox",{name:/За что отвечает/}).fill("Открыть зал и встретить подрядчиков");
  await person.getByRole("button",{name:"Сохранить карточку",exact:true}).click();
  await person.getByText("Менеджер банкетного зала",{exact:true}).waitFor();
  await person.locator("summary").click();
  await person.getByText(task,{exact:true}).waitFor();
  if(shots) await organizer.screenshot({path:shots+"/organizer-profiles.png"});
  await organizer.locator('[data-crew-panel="plan"]').click();

  await member.goto(memberUrl.href);
  await member.locator("[data-crew-workspace]").waitFor();
  await member.getByText(task,{exact:true}).first().waitFor();
  assert.equal(new URL(member.url()).hash,"");
  let memberBoard=await json(await call(member,{token:memberToken}),200);
  assert.equal(memberBoard.role,"MEMBER");
  assert.equal(memberBoard.tasks[0].assigneeId,memberId);
  assert.equal(memberBoard.members.find(row=>row.id===memberId).responsibility,"Открыть зал и встретить подрядчиков");
  assert.equal(memberBoard.members.find(row=>row.id===memberId).role,"MEMBER","job title does not grant management permissions");
  denied(await call(member,{method:"PATCH",token:memberToken,data:{
    revision:memberBoard.revision,action:"edit",taskId,time:"08:00",description:"Не разрешено",contactPerson:"",
  }}));
  const memberTask=member.locator("[data-crew-task]").filter({hasText:task});
  const ready=member.waitForResponse(response=>response.url()===api && response.ok() &&
    response.request().method()==="PATCH" && response.request().postDataJSON().action==="status");
  await memberTask.locator('[data-crew-action="status"]').selectOption("DONE");
  await ready;
  await memberTask.locator('[data-crew-comments]').click();
  await memberTask.getByLabel("Комментарий",{exact:true}).fill(comment);
  await memberTask.locator('[data-crew-action="comment"]').click();
  await memberTask.getByText(comment,{exact:true}).waitFor();

  if(shots) await member.screenshot({path:shots+"/team-mobile.png"});

  await organizer.bringToFront();
  await organizer.locator("[data-crew-task-status=DONE]").waitFor();
  await owner.bringToFront();
  await day.getByLabel("Время",{exact:true}).waitFor();
  assert.equal(await day.getByLabel("Время",{exact:true}).inputValue(),"09:20");
  const next=task+" у зала";
  await field.fill(next);
  const ownerSaved = owner.waitForResponse(response=>response.ok() && response.request().method()==="PATCH" &&
    /\/content$/.test(response.url()) && response.request().postDataJSON().crewTimings?.some(row=>row.description===next));
  await field.press("Tab");
  await ownerSaved;
  await organizer.bringToFront();
  await organizer.getByRole("heading",{name:next,exact:true}).waitFor();
  const view=await json(await call(organizer,{token:orgToken}),200);
  const saved=view.tasks.find(row=>row.id===taskId);
  assert.equal(saved?.description,next);
  assert.equal(saved?.status,"DONE");
  assert.equal(saved?.assigneeId,memberId);
  assert.ok(saved?.comments.some(entry=>entry.body===comment));
  assert.equal((await call(organizer,{method:"PATCH",token:orgToken,data:{
    revision:board.revision,action:"edit",taskId,time:"08:00",description:"Устаревшая версия",contactPerson:"",
  }})).status(),409,"an old board cannot overwrite the couple's later edits");
  await json(await call(owner,{method:"PATCH",staff:true,data:{memberId:memberId}}),200);
  denied(await call(member,{token:memberToken}));
  console.log("PASS owner handoff, professional roles and assigned tasks, two-way automatic sync, member status/comment, metadata preserved, stale edit blocked, revocation");
} finally { await browser.close(); }
