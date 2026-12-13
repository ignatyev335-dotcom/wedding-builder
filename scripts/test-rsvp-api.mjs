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
    if (specifier === "next/server") return next("next/server.js", context);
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
