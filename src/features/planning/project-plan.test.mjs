import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const root = new URL("../../", import.meta.url);
const fixture = globalThis.__ownerPlan = {
  user: null,
  db: { weddingSite: { findFirst: async ({ where, select }) => {
    assert.deepEqual(where.status, { not: "ARCHIVED" });
    assert.equal(where.userId, "owner");
    assert.equal(select.guests.select.phone, undefined);
    assert.equal(select.guests.select.magicToken, undefined);
    if (where.id !== "mine") return null;
    return { id: "mine", data: null, guests: [{ id: "g1", name: "Оля", status: "ACCEPTED" }] };
  } } },
};
const mocks = new Map([
  ["@/lib/auth/session", "export const getCurrentUser = async () => globalThis.__ownerPlan.user"],
  ["@/lib/prisma", "export const prisma = globalThis.__ownerPlan.db"],
]);
registerHooks({
  resolve(name, ctx, next) {
    if (mocks.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(mocks.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", root).href };
    if (name.startsWith("./") && !name.endsWith(".ts")) return next(name + ".ts", ctx);
    return next(name, ctx);
  },
});

test("Проектный расчёт доступен только владельцу, включая анонимного, без подмены проекта", async () => {
  const { ownerPlan } = await import("./server/owner-plan.ts");
  assert.equal(await ownerPlan("mine", "budget"), null);
  fixture.user = { id: "admin", role: "ADMIN" };
  assert.equal(await ownerPlan("mine", "budget"), null);
  fixture.user = { id: "owner", role: "USER", provider: "ANONYMOUS" };
  assert.equal(await ownerPlan(["mine", "other"], "budget"), null);
  assert.equal(await ownerPlan("mine", "constructor"), null);
  assert.equal(await ownerPlan("other", "seating"), null);
  const mine = await ownerPlan("mine", "seating");
  assert.equal(mine.source.parties[0].title, "Оля");
  assert.doesNotMatch(JSON.stringify(await ownerPlan("mine", "budget")), /Оля/);
});

test("Общий расчёт аккаунта даётся отдельно, перенос не меняет оригинал и не попадает в URL", async () => {
  const { ownerPlan } = await import("./server/owner-plan.ts");
  const { planHref, propose } = await import("./guest-plan.ts");
  const original = { 1: "80", 2: "2800", reserve: "10" };
  fixture.user = { id: "owner", role: "USER", provider: "EMAIL" };
  fixture.db.planningTool = { findUnique: async ({ where }) => {
    assert.equal(where.userId_tool.userId, "owner");
    if (where.userId_tool.tool === "project:mine:budget") return { values: { 1: "45" }, revision: 2 };
    assert.equal(where.userId_tool.tool, "budget");
    return { values: original };
  } };
  const { account, source, cloud } = await ownerPlan("mine", "budget");
  assert.deepEqual(cloud, { owner: "owner", plan: { values: { 1: "45" }, revision: 2 } });
  assert.deepEqual(propose(source, account), { 1: "1", 2: "2800", reserve: "10" });
  assert.equal(original[1], "80");
  assert.equal(planHref("mine", "budget"), "/dashboard/plan?project=mine&tool=budget");
  assert.equal(await ownerPlan("mine&tool=drinks", "budget"), null);
});

test("У каждого проекта свой ключ, несохранённые правки и устаревшие вкладки не портят план", async () => {
  const { projectKey, openPlan, savePlan } = await import("./project-draft.ts");
  const store = new Map([["parazovet:planning:v1:budget", '{"1":"50"}']]);
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  const a = projectKey("a", "budget"), b = projectKey("b", "budget");
  const first = openPlan(storage, a);
  assert.deepEqual(first.values, {});
  const saved = savePlan(storage, a, first, { 1: "2" });
  assert.deepEqual(openPlan(storage, a), saved);
  assert.equal(savePlan(storage, a, first, { 1: "70" }), null);
  assert.equal(openPlan(storage, a).values[1], "2");
  assert.deepEqual(openPlan(storage, b).values, {});
  assert.equal(store.get("parazovet:planning:v1:budget"), '{"1":"50"}');
  store.set(b, "broken");
  assert.throws(() => openPlan(storage, b));
});

test("Сравнение версий не показывает ключи хранения и отличает поля с одинаковым итогом", async () => {
  const { planChanges } = await import("./plan-changes.ts");
  assert.deepEqual(planChanges("budget", { 1: "41" }, { 1: "47" }), [
    { label: "Гостей за столом", mine: "41", saved: "47" },
  ]);
  assert.deepEqual(planChanges("budget", { 1: "41", 2: "600" }, { 2: "600", 1: "41" }), []);
  const cases = [
    ["drinks", "0:0", "33", "Вода"], ["menu", "meal:Рыба", "2", "Рыба"],
    ["venues", "rent:2", "100", "Аренда"], ["payments", "date:1", "2028-07-14", "Срок"],
    ["seating", "place:privateID", "2", "Стол"], ["transfer", "back", "11", "Обратно"],
    ["timeline", "minutes:2", "4", "Длительность"], ["cake", "minimum", "500", "Минимум"],
    ["photos", "shot:16", "yes", "Финал вечера"], ["palette", "locked:4", "yes", "Оттенок 5"],
    ["checklist", "done:item:222", "yes", "Забрать торт"],
  ];
  for (const [tool, key, value, label] of cases) {
    const [row] = planChanges(tool, { "item:222": "Забрать торт", [key]: value }, { "item:222": "Забрать торт" });
    assert.ok(row.label.includes(label), tool);
    assert.doesNotMatch(JSON.stringify(row), /privateID|item:222/);
  }
});
