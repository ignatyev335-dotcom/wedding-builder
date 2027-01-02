// Isolated route tests; no production database, authentication session or notifications.
// Run with Node 22.15+ using node --test scripts/test-rsvp-api.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";

const fixture = globalThis.rsvpFixture = {
  user: { id: "owner" }, cookie: undefined, alerts: 0,
  site: { id: "id-1", status: "PUBLISHED", slug: "demo", pinCode: null,
    user: { telegramChatId: "test" }, telegramAlerts: true },
  invitation: { moduleVisibility: { RSVP: true }, platformContent: { rsvpEnabled: true },
    customQuestions: [], rsvpQuestionSettings: { food: true, transport: true, plusOne: true } },
};
const rows = new Map();
const find = ({where}) => {
  const guest = [...rows.values()].find((g) =>
    Object.entries(where).every(([k,v]) => g[k] === v));
  return guest ? { ...guest, weddingSite: fixture.site } : null;
};
const create = ({data}) => {
  const guest = { ...data, id: data.id ?? randomUUID(), status: data.status || "PENDING", updatedAt: new Date(),
    createdAt: new Date(), alcoholPreferences: data.alcoholPreferences || "[]", customAnswers: data.customAnswers || "{}",
    isCouple: Boolean(data.isCouple), tags: "[]", phone: data.phone || "" };
  rows.set(guest.id, guest);
  return guest;
};
fixture.prisma = {
  guest: {
    create,
    createManyAndReturn({data}) { return data.map((guest) => create({ data: guest })); },
    createMany({data}) {
      const row = Array.isArray(data) ? data[0] : data;
      if (rows.has(row.id)) return {count:0};
      create({ data:row });
      return {count:1};
    },
    findFirst: find, findUnique: find,
    updateMany({where,data}) {
      const guest = find({where});
      if (!guest) return {count:0};
      rows.set(guest.id, { ...guest, ...data, updatedAt: new Date() });
      return {count:1};
    },
  },
  weddingSite: {
    findUnique({where}) { return Object.entries(where).every(([k,v]) => fixture.site[k] === v) ? fixture.site : null; },
  },
};
const mocks = {
  "next/headers": "export const cookies = async () => ({ get: () => ({ value: globalThis.rsvpFixture.cookie }) })",
  "@/lib/prisma": "export const prisma = globalThis.rsvpFixture.prisma",
  "@/features/wedding/server/publication": "export const readPublishedInvitation = async () => globalThis.rsvpFixture.invitation",
  "@/features/notifications/server/send-rsvp-telegram": "export const sendRsvpTelegramNotification = async () => { globalThis.rsvpFixture.alerts++ }",
  "@/lib/auth/session": "export const getCurrentUser = async () => globalThis.rsvpFixture.user; export const isSiteOwnerOrAdmin = async (user) => user.id === 'owner'",
};
registerHooks({
  resolve(specifier, context, next) {
    if (Object.hasOwn(mocks,specifier)) return { shortCircuit:true, url:"data:text/javascript," + encodeURIComponent(mocks[specifier]) };
    if (specifier === "next/server") {
      const server = import.meta.resolve("next/server.js");
      const source = `export { NextResponse } from "${server}"; export const after = task => queueMicrotask(task);`;
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(source) };
    }
    if (specifier.startsWith("@/")) return { shortCircuit:true, url:new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url).href };
    return next(specifier, context);
  },
});
const common = await import("../src/app/api/wedding/[slug]/rsvp/route.ts");
const personal = await import("../src/app/api/guests/[magicToken]/route.ts");
const unlock = await import("../src/app/api/wedding/[slug]/unlock/route.ts");
const admin = await import("../src/app/api/wedding-sites/[siteId]/guests/route.ts");
const params = (details) => ({params: Promise.resolve(details)});
const req = (body, method = "POST") => new Request("https://example.test/api", {
  method, headers:{"content-type":"application/json"}, body: JSON.stringify(body),
});
const answer = { requestId: randomUUID(), status:"ACCEPTED", name:"Иван", foodPreference:"Рыба", transportPreference:"TRANSFER" };
const submit = (body = answer) => common.POST(req(body), params({slug:"demo"}));
test("published common form persists once and personal update reuses the same guest", async () => {
  const first = await submit();
  assert.equal(first.status,201);
  const { guest } = await first.json();
  assert.ok(guest.magicToken);
  assert.equal(guest.phone,undefined);
  assert.equal((await submit()).status,200);
  assert.equal(rows.size,1);
  assert.equal(fixture.alerts,1);
  assert.equal((await submit({...answer,name:"Второй"})).status,409);
  const context = params({magicToken:guest.magicToken});
  const read = await personal.GET(new Request("https://example.test/"),context);
  const { answers } = await read.json();
  assert.equal(answers.foodPreference,"Рыба");
  assert.equal(answers.tags,undefined);
  assert.equal(answers.phone,undefined);
  const change = () => personal.PATCH(req({status:"DECLINED", revision:answers.revision},"PATCH"),context);
  assert.equal((await change()).status,200);
  assert.equal((await change()).status,200);
  assert.equal(fixture.alerts,2);
  assert.equal(rows.size,1);
  assert.equal(rows.get(guest.id).needsTransport,false);
  assert.equal(rows.get(guest.id).foodPreference,null);
  assert.equal((await submit({...answer,requestId:randomUUID()})).status,201);
  assert.equal(rows.size,2);
});
test("recovering a common receipt needs the original answers and can never recreate a removed guest", async () => {
  const initial = rows.size;
  const alerts = fixture.alerts;
  const original = { ...answer, requestId: randomUUID() };
  const lookup = (changes = {}) => submit({ lookup: { ...original, ...changes } });
  const { newReplySchema } = await import("../src/app/api/guests/_lib/reply.ts");
  assert.equal(newReplySchema.safeParse({ lookup: original }).success, false, "an older writer cannot insert a lookup");
  assert.equal((await submit({ lookup: { ...original, requestId: "bad" } })).status, 400);
  const missing = await lookup();
  assert.equal(missing.status, 409);
  assert.equal((await missing.json()).guest, undefined);
  assert.equal(rows.size, initial);
  assert.equal(fixture.alerts, alerts);

  const { guest } = await (await submit(original)).json();
  for (const changes of [{ name: "Ольга" }, { status: "DECLINED" }, { requestId: randomUUID() }]) {
    const response = await lookup(changes);
    assert.equal(response.status, 409);
    assert.equal((await response.json()).guest, undefined);
  }
  const recovered = await lookup();
  assert.equal(recovered.status, 200);
  assert.deepEqual((await recovered.json()).guest, guest);
  assert.equal(rows.size, initial + 1);
  rows.delete(guest.id);
  assert.equal((await lookup()).status, 409);
  assert.equal(rows.size, initial);
  assert.equal(fixture.alerts, alerts + 1);
});

test("drafts, archived sites, hidden forms and locked invitations do not accept responses",async () => {
  const initial = rows.size;
  for (const status of ["DRAFT","ARCHIVED"]) {
    fixture.site.status = status;
    assert.equal((await submit()).status,404);
  }
  fixture.site.status = "PUBLISHED";
  fixture.invitation.moduleVisibility.RSVP = false;
  assert.equal((await submit()).status,403);
  fixture.invitation.moduleVisibility.RSVP = true;
  fixture.site.pinCode = "2429";
  assert.equal((await submit()).status,404);
  const gate = await unlock.POST(req({pin:"2429"}),params({slug:"demo"}));
  assert.equal(gate.status,200);
  assert.match(gate.headers.get("set-cookie"),/Path=\/(?:;|$)/);
  fixture.cookie = gate.cookies.getAll()[0].value;
  assert.equal((await submit({...answer, requestId:randomUUID()})).status,201);
  assert.equal(rows.size,initial+1);
  fixture.site.pinCode = null;
});
test("guests can be added without inventing phone numbers; only the owner may do it", async () => {
  const add = () => admin.POST(req({name:"Анна",phone:null,partnerName:null,inviteLanguage:"EN"}),params({siteId:fixture.site.id}));
  const saved = await add();
  assert.equal(saved.status,201);
  const {guest} = await saved.json();
  assert.equal(guest.inviteLanguage,"EN");
  assert.ok(guest.invitationUrl.endsWith("/wedding/demo?guest="+guest.magicToken));
  fixture.user = null;
  assert.equal((await add()).status,403);
});

test("wedding access expires server-side and cannot be reused for another wedding or PIN", async (t) => {
  const access = await import("../src/features/wedding/server/private-access.ts");
  const now = Date.now();
  t.mock.method(Date, "now", () => now);
  const token = access.createWeddingAccessToken("wedding1", "4849");
  assert.equal(access.hasValidWeddingAccess("wedding1","4849",token),true);
  assert.equal(access.hasValidWeddingAccess("wedding2","4849",token),false);
  assert.equal(access.hasValidWeddingAccess("wedding1","4850",token),false);
  t.mock.method(Date, "now", () => now+31*24*60*60*1000);
  assert.equal(access.hasValidWeddingAccess("wedding1","4849",token),false);
});

test("owner imports a batch atomically, rejects incomplete couples before creating any rows", async () => {
  fixture.user = {id:"owner"};
  const add = (guests) => admin.POST(req({guests}), params({siteId:fixture.site.id}));
  const number = rows.size;
  assert.equal((await add([{name:"Иван"}, {name:"Лена",isCouple:true,partnerName:""}])).status,400);
  assert.equal(rows.size,number);
  const batch = await add([{name:"Иван"}, {name:"Лена",isCouple:true,partnerName:"Антон"}]);
  assert.equal(batch.status,201);
  const {guests} = await batch.json();
  assert.equal(guests.length,2);
  assert.equal(guests[1].partnerName,"Антон");
  assert.notEqual(guests[0].magicToken, guests[1].magicToken);
  assert.equal(rows.size,number+2);
});

test("personal replies use the invited identities, never a submitted name, party or guest id", async () => {
  const added = await admin.POST(req({ guests: [
    { name:"Иван", partnerName:"Элина", isCouple:true }, { name:"Вера" },
  ] }), params({siteId:fixture.site.id}));
  const { guests:[pair, single] } = await added.json();
  const count = rows.size;
  const context = params({magicToken:pair.magicToken});
  const read = async () => (await personal.GET(new Request("https://example.test/"), context)).json();
  const patch = body => personal.PATCH(req(body,"PATCH"),context);
  const spoof = { name:"Другое имя", partnerName:"Подмена", isCouple:false, guestId:single.id,
    magicToken:single.magicToken, hasPlusOne:true, plusOneName:"Третий", status:"ACCEPTED" };
  assert.equal((await patch(spoof)).status,400);
  for (const [choice, primary, partner] of [
    ["BOTH","Мясо","Рыба"], ["PARTNER",null,"Рыба"], ["PRIMARY","Мясо",null], ["NONE",null,null],
  ]) {
    const status = choice === "NONE" ? "DECLINED" : "ACCEPTED";
    const { answers:{revision} } = await read();
    assert.equal((await patch({ ...spoof, revision, status, attendanceChoice:choice,
      foodPreference:"Мясо", partnerFoodPreference:"Рыба" })).status,200);
    const {guest, answers} = await read();
    assert.deepEqual(guest, {id:pair.id, name:"Иван", partnerName:"Элина", isCouple:true, magicToken:pair.magicToken, status});
    assert.equal(answers.attendanceChoice,choice);
    assert.equal(answers.foodPreference,primary);
    assert.equal(answers.partnerFoodPreference,partner);
    assert.equal(answers.hasPlusOne,false);
    assert.equal(answers.plusOneName,null);
  }
  assert.equal(rows.get(single.id).status,"PENDING");
  assert.equal(rows.size,count);
});

test("personal edits reuse the saved companion, not another person's name or a stale answer", async () => {
  assert.equal((await submit({ ...answer, requestId:randomUUID(), name:" " })).status,400);
  const added = await admin.POST(req({name:"Вера"}),params({siteId:fixture.site.id}));
  const {guest} = await added.json();
  const context = params({magicToken:guest.magicToken});
  const read = async () => (await (await personal.GET(new Request("https://example.test/"), context)).json()).answers;
  const patch = changes => personal.PATCH(req({status:"ACCEPTED", hasPlusOne:true, ...changes},"PATCH"),context);
  assert.equal((await patch({})).status,400);
  assert.equal((await patch({name:"Подмена", isCouple:true, attendanceChoice:"PARTNER",
    plusOneName:"Антон", partnerFoodPreference:"Рыба"})).status,200);
  const first = await read();
  assert.equal(first.attendanceChoice,null);
  assert.equal(rows.get(guest.id).name,"Вера");
  assert.equal((await patch({revision:first.revision, partnerFoodPreference:"Мясо"})).status,200);
  const updated = await read();
  assert.equal(updated.plusOneName,"Антон");
  assert.equal(updated.partnerFoodPreference,"Мясо");
  assert.equal((await patch({revision:"2000-01-01T00:00:00.000Z",plusOneName:"Другое имя"})).status,409);
  assert.equal((await patch({revision:updated.revision,hasPlusOne:false})).status,200);
  const alone = await read();
  assert.equal(alone.hasPlusOne,false);
  assert.equal(alone.plusOneName,null);
  assert.equal(alone.partnerFoodPreference,null);
  assert.equal((await patch({revision:"2000-01-01T00:00:00.000Z",partnerFoodPreference:"Рыба"})).status,409);
  assert.equal((await patch({})).status,400);
});

test("personal read and write both enforce publication, PIN, token and RSVP availability", async t => {
  const guest = create({data:{name:"Лев",magicToken:randomUUID(),siteId:fixture.site.id}});
  const check = async (expected, magicToken = guest.magicToken) => {
    const context = params({magicToken});
    assert.equal((await personal.GET(new Request("https://example.test/"),context)).status,expected);
    assert.equal((await personal.PATCH(req({status:"ACCEPTED"},"PATCH"),context)).status,expected);
    assert.equal(rows.get(guest.id).status,"PENDING");
  };
  t.after(() => {
    fixture.site.status = "PUBLISHED";
    fixture.site.pinCode = null;
    delete fixture.invitation.postWeddingMode;
  });
  await check(404,randomUUID());
  fixture.site.status = "ARCHIVED";
  await check(404);
  fixture.site.status = "PUBLISHED";
  fixture.site.pinCode = "9153";
  await check(404);
  fixture.site.pinCode = null;
  fixture.invitation.postWeddingMode = true;
  await check(403);
});

test("owner exports keep the actual question after a draft edit, re-publication and a changed reply", async t => {
  const { toGuestResponse } = await import("@/features/guests/server/guest-response");
  const { csvRows, customAnswerRows } = await import("@/features/guests/guest-tools");
  const old = { id:"chair", title:"Нужен ли стул?", type:"OPTIONS", options:["Да","Нет"] };
  const changed = { ...old, title:"Нужен ли трансфер?" };
  const replacement = { ...old, id:"song", title:"Будете ли вы петь?" };
  t.after(() => { fixture.invitation.customQuestions = []; });
  fixture.invitation.customQuestions = [old];
  const body = { ...answer, requestId:randomUUID(), customAnswers:{chair:"Да"}, questionTitles:{chair:old.title} };
  const response = await submit(body);
  assert.equal(response.status,201);
  const { guest } = await response.json();
  assert.equal((await submit(body)).status,200);
  const context = params({magicToken:guest.magicToken});
  const read = async () => (await (await personal.GET(new Request("https://example.test/"),context)).json()).answers;
  const patch = async data => personal.PATCH(req({status:"ACCEPTED",revision:(await read()).revision,...data},"PATCH"),context);
  const owner = () => toGuestResponse(rows.get(guest.id),fixture.site.slug);
  const cells = (questions) => {
    const [header,row] = csvRows([owner()],questions).split("\r\n").map(line => line.split(";"));
    return Object.fromEntries(header.map((label,i)=>[JSON.parse(label),JSON.parse(row[i])]));
  };
  assert.equal(cells([changed])[old.title],"Да");
  assert.notEqual(cells([changed])[changed.title],"Да");
  assert.deepEqual(customAnswerRows(owner()), [[old.title,"Да"]]);
  assert.deepEqual((await read()).customAnswers,{chair:"Да"});
  fixture.invitation.customQuestions = [changed];
  const before = await read();
  assert.deepEqual(before.customAnswers,{});
  assert.doesNotMatch(JSON.stringify(before),/стул|архив|archive|customAnswerDetails/i);
  assert.equal((await patch(body)).status,400,"stale tab cannot file an answer under the new wording");
  assert.equal((await submit({ ...body, requestId:randomUUID() })).status,400);
  const updated = {customAnswers:{chair:"Нет"},questionTitles:{chair:changed.title}};
  assert.equal((await patch(updated)).status,200);
  assert.equal((await patch(updated)).status,200);
  assert.equal(cells([changed])[old.title],"Да");
  assert.equal(cells([changed])[changed.title],"Нет");
  assert.deepEqual((await read()).customAnswers,{chair:"Нет"});
  fixture.invitation.customQuestions = [replacement];
  assert.deepEqual((await read()).customAnswers,{});
  assert.equal((await patch({customAnswers:{song:"Да"}})).status,200);
  for (const [q,value] of [[old,"Да"],[changed,"Нет"],[replacement,"Да"]]) {
    assert.equal(cells([])[q.title],value);
  }
  assert.equal(customAnswerRows(owner()).length,3);
  assert.deepEqual(owner().customAnswers,{song:"Да"});
  assert.deepEqual((await read()).customAnswers,{song:"Да"});
  assert.equal((await patch({customAnswers:{}})).status,200);
  assert.equal(customAnswerRows(owner()).length,2,"clearing a visible answer does not restore it from history");
  assert.equal((await patch({status:"DECLINED"})).status,200);
  assert.deepEqual(customAnswerRows(owner()),[]);
});

test("unknown legacy wording is kept apart from current answers and never guessed", async t => {
  const { toGuestResponse } = await import("@/features/guests/server/guest-response");
  const { csvRows, customAnswerRows } = await import("@/features/guests/guest-tools");
  const question = {id:"chair",title:"=Новый вопрос",type:"TEXT",options:[]};
  fixture.invitation.customQuestions = [question];
  t.after(() => { fixture.invitation.customQuestions = []; });
  const guest = create({data:{name:"Лев",magicToken:randomUUID(),siteId:fixture.site.id,status:"ACCEPTED",
    customAnswers:JSON.stringify({chair:"Старый ответ",removed:"=Формула"})}});
  const context = params({magicToken:guest.magicToken});
  const before = await (await personal.GET(new Request("https://example.test/"),context)).json();
  assert.deepEqual(before.answers.customAnswers,{});
  const data = {revision:before.answers.revision,status:"ACCEPTED",customAnswers:{chair:"Новый ответ"}};
  assert.equal((await personal.PATCH(req(data,"PATCH"),context)).status,200);
  const owner = toGuestResponse(rows.get(guest.id),fixture.site.slug);
  assert.deepEqual(customAnswerRows(owner).map(([label,value]) => [label.split(" ")[0],value]),[
    ["=Новый","Новый ответ"],["Архивный","Старый ответ"],["Архивный","=Формула"],
  ]);
  const [titles,values] = csvRows([owner],[question]).split("\r\n");
  assert.match(titles,/"'=Новый вопрос";"Архивный вопрос 1";"Архивный вопрос 2"$/);
  assert.match(values,/"Новый ответ";"Старый ответ";"'=Формула"$/);
});
