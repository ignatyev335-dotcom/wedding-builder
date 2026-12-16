import assert from "node:assert/strict";
import test from "node:test";

const { crewPlan } = await import("../src/features/crew/ui/crew-plan.ts");

const sample = [
  ["missing", "", null, "TODO"],
  ["a", "10:00", "anna", "DONE"],
  ["b", "13:45", "anna", "DOING"],
  ["c", "10:15", null, "TODO"],
  ["d", "09:00", null, "DONE"],
  ["e", "10:15", "pavel", "TODO"],
].map(([id, time, assigneeId, status]) => Object.freeze({ id, time, assigneeId, status }));
Object.freeze(sample);
const ids = plan => plan.visible.map(task => task.id);

test("the run sheet preserves equal-time ordering, puts untimed tasks last and skips completed work", () => {
  const plan = crewPlan(sample, null, "all", "all");
  assert.deepEqual(ids(plan), ["d", "a", "c", "e", "b", "missing"]);
  assert.equal(plan.next?.id, "c");
  assert.equal(plan.done, 2);
  assert.equal(plan.count, 6);
  assert.equal(plan.needsOwner, 2);
});

test("a specific person's or my sheet counts its own progress, and jumps only to a visible task", () => {
  const mine = crewPlan(sample, "anna", "mine", "all");
  assert.deepEqual(ids(mine), ["a", "b"]);
  assert.equal(mine.next?.id, "b");
  assert.equal(mine.done, 1);
  assert.equal(mine.count, 2);
  const completed = crewPlan(sample, "pavel", { memberId: "anna" }, "DONE");
  assert.deepEqual(ids(completed), ["a"]);
  assert.equal(completed.next, undefined);
  assert.equal(completed.count, 2);
  assert.equal(completed.done, 1);
  assert.deepEqual(ids(crewPlan(sample, null, "mine", "all")), [], "the owner is not an unassigned member");
  assert.deepEqual(ids(crewPlan(sample, "anna", { memberId: "removed" }, "all")), []);
});

test("the assignment queue includes only unfinished tasks and reacts to a reassignment on sync", () => {
  const queue = crewPlan(sample, null, "unassigned", "all");
  assert.deepEqual(ids(queue), ["c", "missing"]);
  assert.equal(queue.needsOwner, 2);
  const updated = sample.map(task => task.id === "c" ? { ...task, assigneeId: "anna" } : task);
  const next = crewPlan(updated, "anna", "unassigned", "TODO");
  assert.deepEqual(ids(next), ["missing"]);
  assert.equal(next.needsOwner, 1);
  assert.equal(next.next?.id, "missing");
  assert.equal(crewPlan([], null, "all", "all").next, undefined);
});
