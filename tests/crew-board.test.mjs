import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const root = new URL("../src/", import.meta.url);
const stubs = new Map([
  ["@/lib/prisma", "export const prisma = new Proxy({}, {get: (_,key)=>globalThis.crewBoardFixture.db[key]})"],
  ["@/features/crew/server/access", `
    export const getCrewActor = async (_site, _request, tx) => {
      if(tx) throw Error("Session verification must not acquire another connection from a transaction");
      return globalThis.crewBoardFixture.actor;
    };
    export const readAsCrewActor = async (_site, _request, read) => {
      const {db, actor, ownerAccessInSnapshot} = globalThis.crewBoardFixture;
      if (!actor || (actor.role === "OWNER" && ownerAccessInSnapshot === false)) return null;
      return db.$transaction(tx => read(actor, tx), {isolationLevel:"RepeatableRead"});
    };
    export const lockCrewActor = async () => globalThis.crewBoardFixture.active;
    export const crewJson = (data,status=200) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
    export const isCrewMutation = r => r.headers.get("origin")===new URL(r.url).origin && r.headers.get("content-type")==="application/json";
    export const readCrewJson = r => r.json().catch(()=>null);
  `],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", root).href };
    return next(name, context);
  },
});
const site = "site-one";
const args = { params: Promise.resolve({ siteId: site }) };
const url = "https://studio.example/api/crew-workspaces/" + site;
const allowed = { origin: "https://studio.example", "content-type": "application/json" };
const member = { role: "MEMBER", memberId: "member-one", name: "One" };
const owner = { role: "OWNER", memberId: null, name: "Owner" };
const route = await import("../src/app/api/crew-workspaces/[siteId]/route.ts");
const patch = (value, headers = allowed) => route.PATCH(new Request(url, { method:"PATCH", headers, body: JSON.stringify(value) }), args);
const get = () => route.GET(new Request(url), args);

function fixture(actor = owner) {
  const data = {
    wedding: { partnerOneName: "Саша", partnerTwoName: "Женя", updatedAt: new Date("2026-03-01T04:05:06.000Z") },
    workspace: { weddingSiteId: site, revision: 3, progress: { task1: { assigneeId: "member-one", status: "TODO", comments: [] } } },
    tasks: [
      { id: "task1", weddingSiteId: site, time: "12:00", description: "Setup", contactPerson: "A", sortOrder: 0 },
      { id: "task2", weddingSiteId: site, time: "13:00", description: "Check", contactPerson: "", sortOrder: 1 },
      { id: "foreign-task", weddingSiteId: "another-site", time: "16:00", description: "Foreign private row", sortOrder: 0 },
    ],
    members: [
      { id: "member-one", weddingSiteId: site, role: "MEMBER", name: "One", jobTitle: "Фотограф", responsibility: "Снимки церемонии", tokenHash: "SECRET-fake-token", expiresAt: new Date("2099-01-01"), revokedAt:null },
      { id: "member-two", weddingSiteId: site, role: "ORGANIZER", name: "Two", tokenHash: "SECRET-fake-token-two", expiresAt: new Date("2099-01-01"), revokedAt:null },
      { id: "foreign-member", weddingSiteId: "another-site", role: "MEMBER", name: "Foreign roster", expiresAt: new Date("2099-01-01"), revokedAt:null },
      { id: "revoked-member", weddingSiteId: site, role: "MEMBER", name: "Revoked", expiresAt: new Date("2099-01-01"), revokedAt:new Date() },
    ],
  };
  const events = [];
  const env = globalThis.crewBoardFixture = { actor, active: true, events };
  function project(row, select) {
    return row && select ? Object.fromEntries(Object.keys(select).map(key => [key, row[key]])) : row;
  }
  const scoped = (where, row) => Object.entries(where).every(([key, target]) =>
    target instanceof Date ? +row[key] === +target :
      target !== null && typeof target === "object" ? row[key] > target.gt : row[key] === target);
  const db = env.db = {
    weddingData: {
      findUnique: async ({ where, select }) => where.weddingSiteId === site ? project(data.wedding, select) : null,
      updateMany: async ({ where, data: patch }) => {
        events.push("draft");
        if (env.rejectDraft || where.weddingSiteId !== site || +where.updatedAt !== +data.wedding.updatedAt) return { count: 0 };
        Object.assign(data.wedding, patch);
        return { count: 1 };
      },
    },
    crewWorkspace: {
      findUnique: async ({where,select}) => where.weddingSiteId === site ? project(data.workspace, select) : null,
      createMany: async ({data: next}) => {
        assert.equal(next[0].weddingSiteId, site);
        data.workspace ??= { ...next[0], revision:0, progress:{} };
      },
      updateMany: async ({where,data: patch}) => {
        events.push("workspace");
        if (!data.workspace || !scoped(where, data.workspace)) return { count: 0 };
        if (patch.revision) data.workspace.revision += patch.revision.increment;
        if (patch.progress) data.workspace.progress = patch.progress;
        return { count: 1 };
      },
      update: async ({where,data: patch}) => {
        assert.equal(where.weddingSiteId, site);
        return Object.assign(data.workspace, patch);
      },
    },
    crewTiming: {
      findMany: async ({where,select}) => data.tasks.filter(row => scoped(where,row)).map(row => project(row,select)),
      create: async ({data: input}) => {const row = { id:"new-task", ...input }; data.tasks.push(row); return row;},
      updateMany: async ({where,data: patch}) => {const row = data.tasks.find(row=>scoped(where,row)); if(row) Object.assign(row,patch); return {count:Number(Boolean(row))};},
      deleteMany: async ({where}) => {const before = data.tasks.length; data.tasks = data.tasks.filter(row=>!scoped(where,row)); return {count:before-data.tasks.length};},
    },
    crewWorkspaceMember: {
      findMany: async ({where,select}) => data.members.filter(row => scoped(where,row)).map(row=>project(row,select)),
    },
    $transaction: async (run) => {
      const before = structuredClone(data);
      try { return await run(db); } catch (error) {Object.assign(data, before); throw error;}
    },
  };
  return { data, env };
}

test("board shows only this authenticated team's fields, with no cache or credentials", async () => {
  fixture(member);
  const response = await get();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  const payload = await response.json();
  assert.equal(payload.role, "MEMBER");
  assert.deepEqual(payload.tasks.map(task => task.id), ["task1", "task2"]);
  assert.deepEqual(payload.members.map(row => row.id), ["member-one", "member-two"]);
  assert.equal(payload.tasks[1].status, "TODO");
  assert.equal(payload.members[0].jobTitle, "Фотограф");
  assert.equal(payload.members[0].responsibility, "Снимки церемонии");
  assert.ok(!Object.hasOwn(payload,"draftVersion"));
  fixture({ role: "ORGANIZER", name: "Two", memberId: "member-two" });
  assert.ok(!Object.hasOwn(await (await get()).json(), "draftVersion"));
  fixture(owner);
  assert.equal((await (await get()).json()).draftVersion, "2026-03-01T04:05:06.000Z");
  assert.doesNotMatch(JSON.stringify(payload), /SECRET|Foreign|Revoked/);
});

test("board denies the former owner if ownership changed before its read snapshot", async () => {
  const { env } = fixture(owner);
  env.ownerAccessInSnapshot = false;
  assert.equal((await get()).status,404);
});

test("member can update own task and comment on others but can't edit their timing or status", async () => {
  const { data } = fixture(member);
  assert.equal((await patch({revision:3,action:"status",taskId:"task2",status:"DONE"})).status,403);
  assert.equal((await patch({revision:3,action:"edit",taskId:"task1",description:"Edit"})).status,403);
  assert.equal((await patch({revision:3,action:"edit",taskId:"task1",assigneeId:null})).status,403);
  assert.equal((await patch({revision:3,action:"status",taskId:"task1",status:"DONE"})).status,200);
  const commented = await (await patch({revision:4,action:"comment",taskId:"task2",body:"Editing note"})).json();
  assert.deepEqual(commented.tasks[1].comments.map(({author,body})=>[author,body]),[["One","Editing note"]]);
  assert.equal(commented.tasks[0].status,"DONE");
  assert.equal(commented.revision,5);
  assert.equal(data.wedding.updatedAt.toISOString(),"2026-03-01T04:05:06.000Z");
});

test("owner edits are scoped, transactional and serialize with the wedding autosave", async () => {
  const { data, env } = fixture(owner);
  assert.equal((await patch({revision:3,action:"edit",taskId:"task1",assigneeId:"foreign-member"})).status,400);
  assert.equal(data.workspace.revision,3);
  assert.equal((await patch({revision:3,action:"delete",taskId:"foreign-task"})).status,404);
  env.events.length = 0;
  const response = await patch({revision:3,action:"edit",taskId:"task1",time:"11:45",description:"Changed"});
  assert.equal(response.status,200);
  assert.deepEqual(env.events.slice(0,2), ["draft","workspace"]);
  const payload = await response.json();
  assert.equal(payload.tasks[0].id,"task1");
  assert.equal(payload.tasks[0].assigneeId,"member-one");
  assert.equal(payload.tasks[0].time,"11:45");
  assert.equal(payload.draftVersion,data.wedding.updatedAt.toISOString());
  assert.ok(+data.wedding.updatedAt > +new Date("2026-03-01T04:05:06.000Z"));
  const stale = await patch({revision:3,action:"delete",taskId:"task1"});
  assert.equal(stale.status,409);
  assert.equal((await stale.json()).code,"CONFLICT");
  env.rejectDraft = true;
  assert.equal((await patch({revision:4,action:"delete",taskId:"task1"})).status,409);
  assert.equal(data.workspace.revision,4);
});

test("invalid origin and revoked or expired authorization cannot change the board", async () => {
  const { data, env } = fixture(member);
  const input = {revision:3,action:"comment",taskId:"task1",body:"Private note"};
  assert.equal((await patch(input,{...allowed,origin:"https://another.example"})).status,403);
  data.members[0].revokedAt = new Date();
  assert.equal((await get()).status,404);
  env.actor = null;
  assert.equal((await patch(input)).status,404);
  env.actor = member;
  env.active = false;
  assert.equal((await patch(input)).status,404);
  assert.equal(data.workspace.revision,3);
  env.actor = null;
  assert.equal((await get()).status,404);
});

test("owner can begin with no workspace and assignment can be cleared without deleting the timing", async () => {
  const { data } = fixture(owner);
  data.workspace = null;
  assert.equal((await (await get()).json()).revision,0);
  const created = await patch({revision:0,action:"create",time:"16:30",description:"  First shared task ",assigneeId:"member-two"});
  assert.equal(created.status,200);
  const task = (await created.json()).tasks.at(-1);
  assert.deepEqual(task, {id:"new-task",time:"16:30",description:"First shared task",contactPerson:"",assigneeId:"member-two",status:"TODO",comments:[]});
  const priorDraftVersion = +data.wedding.updatedAt;
  const cleared = await patch({revision:1,action:"edit",taskId:task.id,assigneeId:null});
  assert.equal(cleared.status,200);
  const changed = (await cleared.json()).tasks.at(-1);
  assert.equal(changed.assigneeId,null);
  assert.equal(changed.description,"First shared task");
  assert.equal(+data.wedding.updatedAt,priorDraftVersion, "Assignment alone does not conflict with the owner autosave");
  assert.equal((await patch({revision:2,action:"delete",taskId:task.id})).status,200);
  assert.ok(!Object.hasOwn(data.workspace.progress, task.id));
});

test("PostgreSQL serializes two crew editors on the same board revision", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = isolatedDatabase(t);
  globalThis.crewBoardFixture = { db, actor: owner, active: true };
  await db.weddingSite.create({ data: {
    id: site, slug: "crew-board-fixture", user: { create: {} },
    data: { create: { partnerOneName: "Лида", partnerTwoName: "Иван", weddingDate: new Date("2031-07-14") } },
  } });
  const first = await patch({ revision: 0, action: "create", time: "09:25", description: "Setup" });
  assert.equal(first.status, 200);
  const initial = await first.json();
  const taskId = initial.tasks[0].id;
  const prior = await db.weddingData.findUniqueOrThrow({ where: { weddingSiteId: site } });
  const results = await Promise.all(["First concurrent edit", "Second concurrent edit"].map(description =>
    patch({ revision: initial.revision, action: "edit", taskId, description }),
  ));
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
  const accepted = await results.find(result => result.ok).json();
  const reloaded = await (await get()).json();
  assert.deepEqual(reloaded, accepted);
  assert.equal(reloaded.revision, initial.revision + 1);
  assert.equal(reloaded.tasks[0].id, taskId);
  const current = await db.weddingData.findUniqueOrThrow({ where: { weddingSiteId: site } });
  assert.ok(current.updatedAt > prior.updatedAt);
  const commented = await patch({ revision: reloaded.revision, action: "comment", taskId, body: "Underlying owner draft stays at this revision" });
  assert.equal(commented.status, 200);
  const afterComment = await db.weddingData.findUniqueOrThrow({ where: { weddingSiteId: site } });
  assert.equal(+afterComment.updatedAt, +current.updatedAt);
});
