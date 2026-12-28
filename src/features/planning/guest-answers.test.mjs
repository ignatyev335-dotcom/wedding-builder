import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const src = new URL("../../", import.meta.url);
registerHooks({
  resolve(name, ctx, next) {
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", src).href };
    if (name.startsWith("./") && !name.endsWith(".ts")) return next(name + ".ts", ctx);
    return next(name, ctx);
  },
});
const { guestSummary } = await import("@/app/dashboard/summary");

const single = {
  id: "a", name: "Оля", status: "ACCEPTED", isCouple: false, hasPlusOne: false,
  foodPreference: "Рыба", alcoholPreferences: '["WINE","WINE","STRONG"]',
  transportPreference: "SELF", needsTransport: true, phone: "private", magicToken: "secret",
};
const pair = {
  ...single, id: "b", isCouple: true, partnerName: "Иван", attendanceChoice: "PARTNER",
  partnerFoodPreference: "Мясо", alcoholPreferences: '["NONE","STRONG"]', transportPreference: "TRANSFER",
};
const companion = {
  ...single, id: "c", hasPlusOne: true, plusOneName: "Лена", alcoholPreferences: '["CHAMPAGNE"]',
  transportPreference: null, needsTransport: true,
};

test("Люди отдельно от анкет: один из пары, спутник, тёзки и старый флаг транспорта", () => {
  const report = guestSummary([single, pair, companion, { ...pair, id: "d", status: "DECLINED" },
    { ...single, id: "e", status: "PENDING" }]);
  assert.deepEqual(report.stats, { total: 8, accepted: 4, declined: 3, pending: 1, invitations: 5 });
  assert.equal(report.replies, 4);
  assert.equal(report.transfer, 2);
  assert.equal(report.passengers, 3);
  assert.deepEqual(report.drinks, { WINE: 1, CHAMPAGNE: 1, STRONG: 1, NONE: 1 });
  assert.deepEqual(report.food, [["Рыба", 2], ["Мясо", 1]]);
  assert.equal(report.noMeal, 1);
  assert.deepEqual(report.parties.map(p => p.people.map(person => person.name)), [["Оля"], ["Иван"], ["Оля", "Лена"]]);
  assert.doesNotMatch(JSON.stringify(report), /private|secret/);
});

test("Безымянные места, пропуски и испорченные списки не становятся предпочтениями", () => {
  const report = guestSummary([{ ...companion, name: " ", plusOneName: null, alcoholPreferences: "broken",
    foodPreference: null, transportPreference: null, needsTransport: false }]);
  assert.equal(report.noMeal, 2);
  assert.equal(report.noDrink, 1);
  assert.equal(report.noTransport, 1);
  assert.equal(report.parties[0].people.length, 2);
  assert.equal(report.parties[0].people[0].name, "Без имени");
  assert.match(report.parties[0].people[1].name, /Спутник/);
});

test("Перенос меняет только нужные поля и не считает варианты напитков людьми", async () => {
  const { propose, sourceFor, menuLines } = await import("./guest-plan.ts");
  const { estimate, shopping } = await import("./plan.ts");
  const { shuttles, catering } = await import("./calculators.ts");
  const report = guestSummary([single, pair, companion]);
  function apply(tool, values) {
    const source = sourceFor(tool, report);
    const before = structuredClone(values);
    const next = propose(source, values);
    assert.deepEqual(values, before);
    assert.deepEqual(propose(source, next), next);
    return next;
  }
  const budget = apply("budget", { 1: "41", 2: "2000", paid: "500", service: "10" });
  assert.equal(estimate(budget).total, 8800);
  assert.equal(budget.paid, "500");
  const transfer = apply("transfer", { back: "2", seats: "2", rate: "800" });
  assert.equal(shuttles(transfer).cost, 2400);
  assert.equal(transfer.guests, "3");
  const drinks = apply("drinks", { "1:0": "7", "3:1": "6", "3:4": "300" });
  assert.deepEqual(shopping(drinks).rows.map(r => r.amounts[0]), ["4", "7", "1", "1", "1"]);
  assert.equal(shopping(drinks).cost, 600);
  assert.deepEqual(apply("drinks", { softOnly: "yes", "3:0": "7" }), { softOnly: "yes", "3:0": "7", "0:0": "4" });
  const menu = apply("menu", { "dishName:2": "Своё блюдо", reserve: "10" });
  assert.equal(catering(menu).guests, 4);
  assert.equal(menu["dishName:2"], "Своё блюдо");
  assert.deepEqual(menuLines(menu), ["Рыба: 2", "Мясо: 1", "Без выбора: 1"]);
  assert.doesNotMatch(JSON.stringify(sourceFor("budget", report)), /Оля|Иван|Мясо/);
});

test("Именная рассадка не ограничена 30 компаниями, стол закреплён за анкетой, а не индексом", async () => {
  const { propose, sourceFor, linkedGroups } = await import("./guest-plan.ts");
  const { seating } = await import("./calculators.ts");
  const source = sourceFor("seating", guestSummary([pair, companion, ...Array.from({ length: 40 },
    (_, i) => ({ ...single, id: "s" + i }))]));
  const plan = propose(source, { seats: "6" });
  assert.doesNotMatch(JSON.stringify(plan), /Оля|Лена|Иван/);
  const groups = linkedGroups(source, plan);
  assert.equal(groups.length, 42);
  assert.deepEqual(groups.slice(0, 2).map(g => g.title), ["Иван", "Оля и Лена"]);
  assert.equal(seating(plan, groups).tables.reduce((n, table) => n + table.count, 0), 43);
  const pinned = { ...plan, [groups[0].field]: "2" };
  const fresh = sourceFor("seating", guestSummary([{ ...companion, status: "DECLINED" },
    single, { ...pair, attendanceChoice: "PRIMARY" }]));
  assert.equal(linkedGroups(fresh, pinned).filter(g => g.stale).length, 42);
  const updated = propose(fresh, pinned);
  assert.deepEqual(propose(fresh, updated), updated);
  assert.equal(updated.guests, "2");
  const linked = linkedGroups(fresh, updated);
  assert.equal(linked.length, 2);
  assert.equal(linked.find(g => g.field === groups[0].field).title, "Оля");
  assert.equal(seating(updated, linked).tables[1].count, 1);
  const manual = { seats: "7", rows: "1", "size:0": "3", "table:0": "2", "name:0": "Друзья" };
  assert.deepEqual(propose(source, manual), { ...manual, guests: "43" });
  assert.equal(linkedGroups(source, propose(source, manual, true)).length, 42);
});

test("Последняя отмена: только явное повторное применение убирает старые места и предпочтения", async () => {
  const { propose, sourceFor, menuLines, linkedGroups } = await import("./guest-plan.ts");
  const was = guestSummary([pair]);
  const now = guestSummary([{ ...pair, status: "DECLINED", attendanceChoice: "NONE" }]);
  const saved = propose(sourceFor("menu", was), { "dish:1": "240" });
  const updated = propose(sourceFor("menu", now), saved);
  assert.deepEqual(menuLines(saved), ["Мясо: 1"]);
  assert.deepEqual(updated, { guests: "0", "dish:1": "240" });
  const seating = sourceFor("seating", now);
  const prior = propose(sourceFor("seating", was), { seats: "5", "place:b": "1" });
  assert.equal(linkedGroups(seating, prior)[0].stale, true);
  assert.deepEqual(propose(seating, prior), { seats: "5", guests: "0" });
  assert.deepEqual(propose(sourceFor("transfer", now), { guests: "1", back: "2" }), { guests: "0", back: "2" });
  const drinks = propose(sourceFor("drinks", now), { "3:0": "4", "3:4": "300" });
  assert.equal(drinks["3:0"], "0");
  assert.equal(drinks["3:4"], "300");
});
