import test from "node:test";
import assert from "node:assert/strict";
import { budget, bottles, quantity } from "./math.ts";

test("budget counts catering per guest, adds fixed expenses once and exposes overspending", () => {
  assert.deepEqual(budget(100000, 20, 4500, [10000, 3000]), { total: 103000, balance: -3000 });
  assert.deepEqual(budget(7000, 0, 4500, [1000]), { total: 1000, balance: 6000 });
});

test("buy whole bottles, not an extra bottle for exact multiples or a zero order", () => {
  assert.equal(bottles(5, 1, 150, 750), 1);
  assert.equal(bottles(6, 1, 150, 750), 2);
  assert.equal(bottles(0, 4, 150, 750), 0);
  assert.equal(bottles(1, 1, 150, 0), null);
});

test("whole number fields accept pasted amounts but not signed or exponential input", () => {
  assert.equal(quantity("10 400"), 10400);
  assert.equal(quantity(""), 0);
  for (const bad of ["-5", "1.5", "2e3", "10001"]) assert.equal(quantity(bad, 10000), null);
});
