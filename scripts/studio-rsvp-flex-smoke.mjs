import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-gpu", "--renderer-process-limit=3"] });
const screenshots = process.env.VOWLY_SCREEN_DIR;
if (screenshots) await mkdir(screenshots, {recursive:true});
const errors = [];
async function visitor(width=390) {
  const page = await browser.newPage({ baseURL:origin.origin, viewport:{width,height:844}, reducedMotion:"reduce" });
  page.setDefaultTimeout(13000);
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent","accepted"));
  await page.route("**/*",route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  page.on("pageerror",error => errors.push(error.message));
  return page;
}
const call = async (page, method, uri, data, status) => {
  const res = await page.evaluate(async ({method,uri,data}) => {
    const response = await fetch(uri,{method,headers:{"Content-Type":"application/json"},
      body:data===undefined ? undefined : JSON.stringify(data)});
    return {status:response.status,text:await response.text()};
  },{method,uri,data});
  assert.equal(res.status,status,method+" "+uri+": "+res.text);
  return JSON.parse(res.text);
};
const switchNamed=(page,name)=>page.getByRole("switch",{name,exact:true});
const next=form=>form.getByRole("button",{name:"Продолжить",exact:true});
const send=form=>form.getByRole("button",{name:"Отправить ответ",exact:true});
async function opened(page,url) {
  await page.goto(url);
  await page.locator('[data-invitation-ready="true"]').waitFor();
  const section=page.locator('[data-vowly-block="RSVP"]');
  if (!new URL(url,origin).searchParams.has("guest")) await section.locator(":scope > div > button").click();
  const form=section.locator(".rsvp-questionnaire");
  await form.waitFor();
  return form;
}
async function visibleResult(page, selector) {
  // Assert before clicking: Playwright would scroll an offscreen control into view.
  await page.waitForFunction(selector => {
    const node = document.querySelector(selector);
    if (!node || document.activeElement !== node) return false;
    const rect = node.getBoundingClientRect();
    return rect.top >= -1 && rect.bottom <= innerHeight+1;
  }, selector);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
}
async function screenshot(page,label) {
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),label+" overflow");
  if(screenshots) await page.screenshot({path:screenshots+"/"+label+".png",fullPage:true});
}
try {
  const owner=await visitor(320);
  await owner.goto("/create");
  const site=await call(owner,"POST","/api/wedding-sites",{
    theme:"EDITORIAL",templateStyle:"in-frame",partnerOneName:"Олеся",partnerTwoName:"Лев",
    weddingDate:(new Date().getFullYear()+2)+"-06-11",ceremonyTime:"16:00",modules:["RSVP"],acceptedTerms:true,
  },201);
  const api="/api/wedding-sites/"+site.id;
  await owner.goto("/builder/"+site.id);
  await owner.locator("[data-vowly-studio=ready]").waitFor();
  await owner.locator("[data-studio-tab=design]").click();
  await owner.locator("[data-design-panel=templates]").waitFor();
  await owner.locator("[data-studio-next]").click();
  await owner.getByTestId("cover-photo-input").setInputFiles("public/vowly/landing/cover-2027.webp");
  await owner.getByText("Обложка сохранена.",{exact:true}).waitFor();
  await owner.locator("[data-save-state=saved]").waitFor();
  await owner.goto("/dashboard");
  await owner.getByRole("link",{name:"Настроить анкету"}).click();
  await owner.getByRole("heading",{name:"Настройте анкету гостей"}).waitFor();
  for(const name of ["Спутник","Напитки","Трансфер","Заказ музыки"]) {
    if(await switchNamed(owner,name).getAttribute("aria-checked")==="true") await switchNamed(owner,name).click();
  }
  await switchNamed(owner,"Выбор блюда").click();
  assert.equal(await switchNamed(owner,"Аллергии и ограничения").count(),0);
  await switchNamed(owner,"Выбор блюда").click();
  await owner.getByText("Подтверждение участия",{exact:true}).click();
  const headline=owner.getByRole("textbox",{name:"Заголовок анкеты"});
  const acceptLabel=owner.getByRole("textbox",{name:"Кнопка «Приду»"});
  assert.equal(await headline.inputValue(),"Придёте на свадьбу?","default is editable text, not a placeholder");
  assert.equal(await acceptLabel.inputValue(),"Да, буду");
  await headline.press("End");
  await headline.pressSequentially(" ♥");
  assert.equal(await headline.inputValue(),"Придёте на свадьбу? ♥");
  await owner.getByRole("button",{name:"Вернуть стандартный текст"}).click();
  assert.equal(await headline.inputValue(),"Придёте на свадьбу?");
  await acceptLabel.fill("");
  await headline.focus();
  assert.equal(await acceptLabel.inputValue(),"Да, буду","an emptied field returns to its default");
  await headline.fill("Отпразднуете вместе с нами?");
  await acceptLabel.fill("С удовольствием приду");
  await owner.getByText("Выбор блюда",{exact:true}).click();
  assert.equal(await owner.getByRole("textbox",{name:"Формулировка вопроса"}).inputValue(),"Предпочтение в еде");
  await owner.getByRole("textbox",{name:"Формулировка вопроса"}).fill("Что вам подать на ужин?");
  await switchNamed(owner,"Выбор блюда").click();
  await switchNamed(owner,"Выбор блюда").click();
  assert.equal(await owner.getByRole("textbox",{name:"Формулировка вопроса"}).inputValue(),"Что вам подать на ужин?");
  await owner.getByText("Варианты меню",{exact:true}).click();
  const risotto="Ризотто с лесными грибами, выдержанным сыром и маслом из трав";
  await owner.getByRole("textbox",{name:"Блюда для гостей"}).fill("Паста\n"+risotto);
  await owner.getByRole("button",{name:"Применить меню"}).click();
  const add=owner.getByRole("button",{name:"Добавить вопрос",exact:true});
  await add.click();
  const rows=owner.locator("[data-rsvp-question]");
  await rows.nth(0).getByRole("textbox",{name:"Текст вопроса"}).fill("Пожелание молодым");
  await add.click();
  await rows.nth(1).getByRole("textbox",{name:"Текст вопроса"}).fill("Нужен ли стул?");
  await rows.nth(1).getByRole("combobox",{name:"Тип ответа"}).selectOption("OPTIONS");
  await rows.nth(1).getByRole("checkbox",{name:"Обязательный вопрос"}).check();
  await owner.getByRole("button",{name:"Поднять вопрос 2"}).click();
  assert.equal(await rows.nth(0).getByRole("textbox",{name:"Текст вопроса"}).inputValue(),"Нужен ли стул?");
  await screenshot(owner,"owner-320");
  const preview=owner.getByRole("button",{name:"Попробовать анкету"});
  await preview.click();
  const dialog=owner.locator("#guest-questionnaire-preview");
  await dialog.getByRole("heading",{name:"Отпразднуете вместе с нами?"}).waitFor();
  await dialog.getByRole("button",{name:"Для гостя",exact:true}).click();
  await dialog.getByRole("button",{name:"С удовольствием приду",exact:true}).click();
  await next(dialog).click();
  await dialog.getByRole("combobox",{name:"Что вам подать на ужин?",exact:true}).waitFor();
  await dialog.getByRole("button",{name:"Начать заново",exact:true}).click();
  await dialog.getByRole("button",{name:"С удовольствием приду",exact:true}).waitFor();
  await screenshot(owner,"rehearsal-320");
  await owner.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});
  await preview.click();
  await owner.setViewportSize({width:1440,height:940});
  await dialog.getByRole("button",{name:"Для пары",exact:true}).click();
  await screenshot(owner,"rehearsal-1440");
  assert.equal(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1),true,"rehearsal fits horizontally");

  const sample=owner.locator("#guest-questionnaire-preview .rsvp-questionnaire");
  assert.equal(await next(sample).isDisabled(),true);
  await sample.getByRole("button",{name:"В этот раз не сможем",exact:true}).click();
  assert.equal(await sample.getByRole("progressbar").getAttribute("aria-valuemax"),"1");
  await send(sample).click();
  await owner.locator("#guest-questionnaire-preview").getByRole("status").filter({hasText:/ответ не отправлен/i}).waitFor();

  await owner.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});

  // Wait for the owner's actual autosave, then use its saved configuration on a test invitation.
  await owner.waitForFunction(async path=>{
    const draft=await fetch(path,{cache:"no-store"}).then(r=>r.json());
    return draft.rsvpQuestionSettings?.labels?.food==="Что вам подать на ужин?"
      && draft.rsvpQuestionSettings?.labels?.accept==="С удовольствием приду"
      && draft.rsvpQuestionSettings?.mealOptions?.[0]==="Паста"
      && draft.customQuestions?.[0]?.required && draft.customQuestions[0].title==="Нужен ли стул?";
  },api);
  const saved=await call(owner,"GET",api,undefined,200);
  assert.deepEqual(saved.rsvpQuestionSettings.mealOptions,["Паста",risotto]);
  const invited=await call(owner,"POST",api+"/guests",{name:"Иван",partnerName:"Мила",isCouple:true},201);
  assert.equal((await call(owner,"GET",api+"/guests",undefined,200)).guests.length,1,"owner preview did not submit");
  await call(owner,"PATCH",api,{status:"PUBLISHED"},200);
  const guest=await visitor();
  const personalUrl=new URL(invited.guest.invitationUrl);
  const form=await opened(guest,personalUrl.pathname+personalUrl.search);
  await guest.locator('[data-vowly-block="RSVP"]').getByRole("heading",{name:"Отпразднуете вместе с нами?",exact:true}).waitFor();
  assert.equal(await next(form).isDisabled(),true);
  assert.equal(await form.getByRole("textbox",{name:"Ваше имя"}).count(),0);
  await form.getByRole("button",{name:"Будем вдвоём",exact:true}).waitFor();
  await form.getByRole("button",{name:"Придёт Мила",exact:true}).click();
  await next(form).click();
  const meals=form.getByRole("combobox",{name:"Что вам подать на ужин?"});
  assert.equal(await meals.count(),1,"only the attending member receives the meal question");
  assert.equal(await meals.inputValue(),"","no meal is silently assigned");
  await meals.selectOption(risotto);
  assert.ok(await meals.evaluate(field=>{
    const caption=field.parentElement.querySelector('[aria-hidden="true"]');
    return caption?.textContent===field.value && caption.offsetHeight>36 &&
      caption.scrollWidth<=caption.clientWidth+1;
  }),"a long menu choice is readable after the native picker closes");
  assert.equal(await form.getByRole("textbox",{name:"Аллергии и ограничения"}).count(),0);
  await next(form).click();
  await form.getByRole("button",{name:"Назад",exact:true}).click();
  assert.equal(await meals.inputValue(),risotto);
  await next(form).click();
  assert.equal(await form.getByRole("button",{name:"Нужен трансфер"}).count(),0);
  await send(form).click();
  assert.match(await form.getByRole("alert").innerText(),/Нужен ли стул/);
  const chair=form.getByRole("combobox",{name:/Нужен ли стул/});
  assert.ok(await chair.evaluate(el=>document.activeElement===el && el.getAttribute("aria-invalid")==="true"
    && document.getElementById(el.getAttribute("aria-describedby"))?.getAttribute("role")==="alert"));
  await chair.selectOption("Да");
  assert.equal(await form.getByRole("alert").count(),0);
  await screenshot(guest,"guest-390");
  await guest.setViewportSize({width:320,height:568});
  let committed = false;
  await guest.route("**/api/guests/*", async route => {
    if (committed || route.request().method() !== "PATCH") return route.continue();
    committed = (await route.fetch()).ok();
    return route.abort("failed");
  });
  await send(form).click();
  await visibleResult(guest,'.rsvp-questionnaire [role="alert"]');
  assert.equal(committed,true,"the test discarded a successful server response");
  assert.equal(await chair.inputValue(),"Да","retry keeps the answer");
  const wait=guest.waitForResponse(r=>r.request().method()==="PATCH" && new URL(r.url()).pathname.startsWith("/api/guests/"));
  await send(form).click();
  assert.equal((await wait).status(),200);
  const receipt=guest.locator(".rsvp-success");
  await visibleResult(guest,'.rsvp-success [role="status"]');
  assert.equal(await receipt.getByRole("link").count(),2);
  assert.equal(await receipt.getByText(/Apple Wallet|Скопировать личную ссылку/).count(),0);
  assert.ok(await receipt.evaluate(root=>[...root.querySelectorAll("a,button")].every(e=>
    e.clientHeight>=44 && e.scrollWidth<=e.clientWidth+1 && e.clientHeight<96)));
  const list=(await call(owner,"GET",api+"/guests",undefined,200)).guests;
  assert.equal(list.length,1,"retry did not add a second guest");
  const stored=list[0];
  assert.equal(stored.attendanceChoice,"PARTNER");
  assert.equal(stored.foodPreference,"");
  assert.equal(stored.partnerFoodPreference,risotto);
  assert.equal(stored.partnerAllergies,undefined);
  assert.equal(stored.transportPreference,null);
  assert.equal(stored.customAnswers[saved.customQuestions[0].id],"Да");
  await receipt.getByRole("button",{name:"Изменить ответ",exact:true}).click();
  await visibleResult(guest,".rsvp-questionnaire [data-rsvp-step-heading]");
  await next(form).click();
  assert.equal(await meals.inputValue(),risotto,"editing reloads the attending partner's meal");
  // A second tab changes this personal RSVP while the first one is editing.
  const second=await visitor(320);
  const parallel=await opened(second,personalUrl.pathname+personalUrl.search);
  await parallel.getByRole("button",{name:"В этот раз не сможем",exact:true}).click();
  await send(parallel).click();
  await visibleResult(second,'.rsvp-success [role="status"]');
  await meals.selectOption("Паста");
  await next(form).click();
  await send(form).click();
  await visibleResult(guest,'.rsvp-questionnaire [role="alert"]');
  const reopen=form.getByRole("button",{name:"Открыть сохранённый ответ"});
  await reopen.click();
  await visibleResult(guest,".rsvp-questionnaire [data-rsvp-step-heading]");
  assert.equal(await form.getByRole("progressbar").getAttribute("aria-valuemax"),"1");
  const latest=(await call(owner,"GET",api+"/guests",undefined,200)).guests;
  assert.equal(latest.length,1);
  assert.equal(latest[0].status,"DECLINED","a stale tab cannot overwrite a more recent reply");
  await second.close();

  const refusal=await visitor(320);
  await refusal.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{value:undefined}));
  const common=await opened(refusal,"/wedding/"+site.slug);
  await common.getByRole("button",{name:"С удовольствием приду",exact:true}).waitFor();
  await common.getByRole("textbox",{name:"Ваше имя"}).fill("Роман");
  await common.getByRole("button",{name:"Не смогу",exact:true}).click();
  assert.equal(await common.getByRole("progressbar").getAttribute("aria-valuemax"),"1");
  const no=refusal.waitForResponse(r=>r.request().method()==="POST" && new URL(r.url()).pathname.endsWith("/rsvp"));
  await send(common).click();
  assert.equal((await no).status(),201);
  await visibleResult(refusal,'.rsvp-success [role="status"]');
  const declined=refusal.locator(".rsvp-success");
  assert.equal(await declined.getByRole("link").count(),0);
  const copy=declined.getByRole("button",{name:"Скопировать личную ссылку"});
  assert.equal(await declined.locator("input[readonly]").count(),0);
  await copy.click();
  const manual=declined.getByRole("textbox",{name:"Скопируйте личную ссылку вручную"});
  await manual.waitFor();
  assert.ok(await manual.evaluate(el=>{
    const url=new URL(el.value);
    return url.origin===location.origin && url.pathname===location.pathname && !!url.searchParams.get("guest")
      && !location.search && el.readOnly && document.documentElement.scrollWidth<=innerWidth+1;
  }));
  await declined.getByRole("button",{name:"Добавить ещё гостя"}).click();
  await visibleResult(refusal,".rsvp-questionnaire [data-rsvp-step-heading]");
  assert.equal(await common.getByRole("textbox",{name:"Ваше имя"}).inputValue(),"");
  // A committed response was lost on a common link. The user corrects a field
  // before retrying and has never seen the private URL.
  let lost = false;
  const statuses = [];
  await refusal.route("**/api/wedding/*/rsvp", async route => {
    const response = await route.fetch();
    statuses.push(response.status());
    if (lost) return route.fulfill({ response });
    lost = true;
    return route.abort("failed");
  });
  const name = common.getByRole("textbox",{ name:"Ваше имя" });
  await name.fill("Денис");
  await common.getByRole("button",{name:"Не смогу",exact:true}).click();
  await send(common).click();
  await visibleResult(refusal,'.rsvp-questionnaire [role="alert"]');
  await name.fill("Денис Иванов");
  await send(common).click();
  const restore = common.getByRole("button", { name: "Открыть сохранённый ответ" });
  await restore.waitFor();
  assert.equal(await send(common).count(),0,"the stale form cannot be submitted again");
  await visibleResult(refusal,'.rsvp-questionnaire [role="alert"]');
  assert.match(await common.getByRole("alert").innerText(),/изменения не сохранены/i);
  await restore.click();
  await visibleResult(refusal,".rsvp-questionnaire [data-rsvp-step-heading]");
  await common.getByText("Денис",{ exact: true }).waitFor();
  assert.equal(await name.count(),0);
  assert.deepEqual(statuses,[201,409,200]);
  assert.equal(new URL(refusal.url()).search,"");
  const after = (await call(owner,"GET",api+"/guests",undefined,200)).guests;
  assert.equal(after.length,3);
  assert.equal(after.filter(g => g.name === "Денис" && g.status === "DECLINED").length,1);
  assert.equal(after.filter(g => g.name === "Денис Иванов").length,0);
  assert.deepEqual(errors,[]);
  console.log("PASS flexible RSVP: settings and read-only rehearsal, custom menu, question order, required answer, couple RSVP with interrupted confirmation, personal conflict, common link recovery and immediate refusal.");
} finally {
  await browser.close();
}
