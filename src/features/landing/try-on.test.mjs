import test from "node:test";
import assert from "node:assert/strict";

import { coverNames, creationSeed, displayDate } from "./try-on.ts";

test("the call to action never sends the example couple as real input", () => {
  assert.deepEqual(creationSeed("", "   ", ""), { partnerOne: "", partnerTwo: "", date: "" });
  assert.equal(coverNames("  ", "", "Вера & Артём"), "Вера & Артём");
  assert.equal(coverNames(" Ася ", "", "Вера & Артём"), "Ася");
  assert.equal(coverNames("", " Анна ", "Вера & Артём"), "Анна");
});

test("Russian names survive a change of composition and a trip to the wizard", () => {
  assert.deepEqual(creationSeed(" Алёна ", "Егор & Лев", "2028-02-29"), {
    partnerOne: "Алёна", partnerTwo: "Егор & Лев", date: "2028-02-29",
  });
  assert.equal(coverNames(" Алёна ", " Пётр ", "Иван & Оля"), "Алёна и Пётр");
});

test("display dates use the wedding's calendar day independent of browser timezone", () => {
  assert.equal(displayDate("2028-02-29", "Пример"), "29 февраля 2028");
  assert.equal(displayDate("", "14 августа 2027"), "14 августа 2027");
  assert.equal(displayDate("not-a-date", "Пример"), "Пример");
});
