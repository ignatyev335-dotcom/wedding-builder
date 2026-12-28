import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";

import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const root = new URL("../src/", import.meta.url);
const jar = globalThis.__planningCookies = new Map();
jar.getAll = () => [];
const stubs = new Map([
  ["next/headers", "export const cookies = async () => globalThis.__planningCookies"],
  ["@/auth", "export const auth = async () => null"],
  ["@/lib/prisma", "export const prisma = globalThis.__planningDb"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", root).href };
    return next(name, context);
  },
});

const samples = {
  budget: { 0: "99999999", 1: "10000", 2: "0", 9: "3", paid: "", reserve: "12", service: "100",
    "expense:1798112345678": "Заказ такси", "cost:1798112345678": "800" },
  drinks: { softOnly: "yes", "0:0": "10000", "1:1": "100", "2:2": "250", "3:3": "10000", "4:4": "999999", reserve: "100" },
  checklist: { wedding: "2028-02-29", "date:Выбрать дату": "2027-04-04", "done:Выбрать дату": "yes", "item:1798112345678": "Позвонить",
    "done:item:1798112345678": "yes", "date:item:1798112345678": "2027-01-01" },
  venues: { guests: "30", "name:1": "Зал", "minimum:1": "60000", "service:1": "10", "seats:1": "30" },
  payments: { rows: "30", "name:29": "Ведущий", "date:29": "2027-01-03", "paid:29": "5000" },
  seating: { rows: "1", guests: "30", seats: "8", "size:0": "4", "name:0": "Друзья" },
  timeline: { start: "23:20", rows: "2", "minutes:0": "100", "gap:0": "10", "name:1": "Фото" },
  transfer: { guests: "11", back: "12", seats: "5", rate: "950" },
  menu: { guests: "17", "portion:4": "100", "dish:4": "500", reserve: "10" },
  cake: { guests: "12", minimum: "2000", grams: "150", step: "500", price: "5000" },
  photos: { "shot:16": "yes", "own:4": "Все вместе" },
  palette: { 0: "#a1BC01", 4: "#000000", caption: "Цвета", "locked:4": "yes" },
};

test("planner accepts all forms, individual clears and full resets", async () => {
  const { parsePlan } = await import("@/features/planning/server/validation");
  for (const [tool, sample] of Object.entries(samples)) {
    const cleared = Object.fromEntries(Object.keys(sample).map(key => [key, ""]));
    for (const values of [sample, cleared, {}]) {
      const input = { owner: "account", tool, values, revision: 0 };
      assert.deepEqual(parsePlan(input), input);
    }
  }
});

test("Only a wedding plan can contain assignments and guest menu totals", async () => {
  const { parsePlan } = await import("@/features/planning/server/validation");
  const input = { owner: "owner", project: "site-A", tool: "seating", revision: 0,
    values: { "party:g1": "plus", "place:g1": "3", guests: "2" } };
  assert.deepEqual(parsePlan(input), input);
  const menu = { ...input, tool: "menu", values: { "meal:Рыба": "2", "meal:": "0" } };
  assert.deepEqual(parsePlan(menu), menu);
  for (const patch of [{ project: "site:A" }, { project: "" }, { project: undefined }, { tool: "menu" },
    { tool: "checklist", values: {} }, { values: { "party:g1": "Олег" } }, { values: { "place:g1": "-2" } },
    { ...menu, values: { "meal:Рыба": "10001" } }]) assert.equal(parsePlan({ ...input, ...patch }), null);
});

test("planner rejects unknown fields, malformed values and unsafe revisions", async () => {
  const { parsePlan } = await import("@/features/planning/server/validation");
  const base = { owner: "account", tool: "budget", values: {}, revision: 0 };
  for (const patch of [
    { owner: undefined }, { owner: 1 }, { userId: "other" }, { tool: "other" },
    { values: [] }, { values: null }, { values: { paid: 1 } },
    ...[-1, "1", 1.5, 2147483647, null, undefined].map(revision => ({ revision })),
  ]) assert.equal(parsePlan({ ...base, ...patch }), null);
  const invalid = {
    budget: { 0: "100000000", 1: "10001", 2: "-1", 10: "", service: "101", paid: "1.5",
      "expense:1798112345678": "я".repeat(61), "cost:1798112345678": "1e2", "expense:abc": "" },
    drinks: { softOnly: "no", "5:0": "", "0:5": "", "1:1": "101", "3:3": "10001", "0:4": "1000000", reserve: "101" },
    checklist: { wedding: "2027-02-29", "done:Чужая задача": "yes", "done:item:123": "no",
      "item:123": "a".repeat(141), "date:item:123": "2027-04-31", "item:bad": "" },
    venues: { "name:3": "Зал", "service:0": "150" },
    payments: { "cost:30": "1", "date:0": "2028-02-31", rows: "31" },
    seating: { "size:0": "-2", "name:1": "\n" },
    timeline: { start: "24:01", "minutes:10": "1441", rows: "0" },
    transfer: { guests: "10001", rate: "-1" },
    menu: { "portion:5": "1", "dish:0": "250.5" },
    cake: { grams: "-150", reserve: "105" },
    photos: { "shot:17": "yes", "own:5": "нет", "shot:0": "on" },
    palette: { 5: "", 0: "#abc", caption: "x".repeat(55), "locked:5": "", "locked:0": "true" },
  };
  for (const [tool, fields] of Object.entries(invalid)) {
    for (const [key, value] of Object.entries(fields)) {
      assert.equal(parsePlan({ ...base, tool, values: { [key]: value } }), null, key);
    }
  }
  for (const values of [{ ["__proto__"]: "" }, { constructor: "" }, { caption: "\0" }, { caption: "\ud800" }]) {
    assert.equal(parsePlan({ ...base, tool: "palette", values }), null);
  }
});

test("private planning API isolates accounts and detects concurrent creates, edits and resets", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = globalThis.__planningDb = isolatedDatabase(t);
  process.env.AUTH_SECRET = randomUUID();
  const { authCookieName, createSessionToken } = await import("@/lib/auth/session");
  const routes = await import("@/app/api/planning/route");
  const login = id => jar.set(authCookieName, { value: createSessionToken(id) });
  const origin = "https://example.test";
  async function api(method, payload, headers = {}, query = "") {
    const response = await routes[method](new Request(origin + "/api/planning" + query, {
      method, headers: { origin, "content-type": "application/json", ...headers },
      body: JSON.stringify(payload),
    }));
    assert.match(response.headers.get("cache-control"), /no-store/);
    return response;
  }
  const put = (values, revision, tool = "budget", account = owner.id) =>
    api("PUT", { owner: account, tool, values, revision });
  const get = async query => (await api("GET", undefined, {}, query)).json();
  const guest = await db.user.create({ data: { provider: "ANONYMOUS" } });
  const owner = await db.user.create({ data: { provider: "EMAIL" } });
  const other = await db.user.create({ data: { provider: "YANDEX" } });
  for (const id of [null, guest.id, "deleted"]) {
    if (id) login(id);
    assert.equal((await api("GET")).status, 401);
    assert.equal((await put({}, 0)).status, 401);
  }
  login(owner.id);
  const input = { owner: owner.id, tool: "budget", values: {}, revision: 0 };
  for (const headers of [{ origin: "https://other.test" }, { "sec-fetch-site": "same-site" }]) {
    assert.equal((await api("GET", undefined, headers)).status, 403);
    assert.equal((await api("PUT", input, headers)).status, 403);
  }
  assert.equal((await api("PUT", input, { "content-type": "text/plain" })).status, 400);
  assert.equal((await api("PUT", { ...input, userId: other.id })).status, 400);
  assert.equal((await put({ service: "101" }, 0)).status, 400);
  const huge = Object.fromEntries(Array.from({ length: 150 }, (_, i) => ["item:" + (1798112345000 + i), "я".repeat(140)]));
  assert.equal((await put(huge, 0, "checklist")).status, 400);
  assert.equal((await put({}, 1)).status, 409);
  assert.deepEqual(await get(), { owner: owner.id, plans: {} });

  const plans = {};
  for (const revision of [0, 1]) {
    const edits = [{ paid: "15" }, { paid: "25" }];
    const results = await Promise.all(edits.map(values => put(values, revision)));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
    const winner = results.findIndex(r => r.status === 200);
    plans.budget = { values: edits[winner], revision: revision + 1 };
    assert.deepEqual(await results[winner].json(), plans.budget);
    assert.deepEqual(await get(), { owner: owner.id, plans });
  }
  for (const tool of Object.keys(samples).filter(key => key !== "budget")) {
    plans[tool] = { values: samples[tool], revision: 1 };
    assert.deepEqual(await (await put(samples[tool], 0, tool)).json(), plans[tool]);
  }
  login(other.id);
  assert.deepEqual(await get("?userId=" + owner.id), { owner: other.id, plans: {} });
  assert.equal((await put({}, 0)).status, 403, "Stale tab cannot create under the new account");
  assert.equal((await put({}, 2, "budget", other.id)).status, 409);
  assert.equal((await put(samples.budget, 0, "budget", other.id)).status, 200);
  assert.equal((await put({}, 1)).status, 403, "Even a matching revision cannot overwrite a different account");
  login(owner.id);
  assert.deepEqual(await get(), { owner: owner.id, plans });
  plans.budget = { values: {}, revision: 3 };
  assert.deepEqual(await (await put({}, 2)).json(), plans.budget);
  assert.equal((await put(samples.budget, 2)).status, 409);
  assert.deepEqual(await get(), { owner: owner.id, plans });
  const project = "wedding-one";
  await db.weddingSite.create({ data: { id: project, userId: owner.id, slug: project } });
  const special = { ...input, project, values: { 1: "2" } };
  assert.equal((await api("PUT", special)).status, 200);
  assert.deepEqual(await get(), { owner: owner.id, plans }, "general plans never include wedding plans");
  const stale = await api("PUT", special);
  assert.equal(stale.status, 409);
  assert.deepEqual((await stale.json()).current, { revision: 1, values: special.values });
  assert.equal((await api("PUT", { ...special, project: "missing" })).status, 403);
  login(other.id);
  assert.equal((await api("PUT", { ...special, owner: other.id })).status, 403);
  login(owner.id);
  assert.equal((await api("PUT", { ...special, revision: 1, values: { 1: "3" } })).status, 200);
  await db.weddingSite.update({ where: { id: project }, data: { status: "ARCHIVED" } });
  assert.equal((await api("PUT", { ...special, revision: 2 })).status, 403);
  await db.user.delete({ where: { id: owner.id } });
  assert.equal(await db.planningTool.count(), 1);
  login(other.id);
  assert.deepEqual(await get(), { owner: other.id, plans: { budget: { values: samples.budget, revision: 1 } } });
});
