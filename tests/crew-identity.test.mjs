import test from "node:test";
import assert from "node:assert/strict";
import { crewTimingDelta } from "../src/features/crew/crew-timing-delta.ts";

const item = (id, description, sortOrder, time = "10:00") => ({
  id, description, sortOrder, time, contactPerson: "",
});

test("unchanged owner saves do not replace stable crew IDs or modify the team revision", () => {
  const prior = [item("a", "Микрофон", 0), item("b", "Свет", 1)];
  assert.deepEqual(crewTimingDelta(prior, prior), { insert: [], update: [], remove: [] });
});

test("manual edits and reordering keep the IDs used by team assignments and comments", () => {
  const prior = [item("a", "Микрофон", 0), item("b", "Свет", 1), item("c", "Гости", 2)];
  const next = [item("b", "Свет", 0), item("a", "Проверка микрофона", 1), item("d", "Звук", 2)];
  assert.deepEqual(crewTimingDelta(prior, next), {
    insert: [item("d", "Звук", 2)],
    update: [item("b", "Свет", 0), item("a", "Проверка микрофона", 1)],
    remove: ["c"],
  });
});
