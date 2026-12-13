import test from "node:test";
import assert from "node:assert/strict";
import { chapterOrder, monthGrid, directions } from "./guest-flow.ts";

test("configured chapters lead, hidden chapters disappear, visible extras remain in source order", () => {
  assert.deepEqual(chapterOrder(
    ["RSVP", "MAP", "TRANSFER", "MAP"],
    ["TIMELINE", "MAP", "FAQ", "RSVP"],
  ), ["RSVP", "MAP", "TIMELINE", "FAQ"]);
});

test("Monday-first invitation calendar in leap years and across year boundary", () => {
  const leap = monthGrid(new Date("2028-02-29T12:00:00Z"));
  assert.equal(leap.length, 35);
  assert.equal(leap[0], null);
  assert.equal(leap[29], 29);
  assert.equal(monthGrid(new Date("2027-08-14T12:00:00Z"))[6], 1);
  assert.equal(monthGrid(new Date("2028-01-01T12:00:00Z"))[5], 1);
});

test("route keeps longitude/latitude order in widget, opposite in directions; URL-safe text fallback", () => {
  const exact = directions("Усадьба", 55.704, 37.44);
  assert.match(exact.embed, /37.44%2C55.704/);
  assert.match(exact.route, /~55.704,37.44/);
  const fallback = directions("Сад & Парк № 2", null, 37);
  assert.equal(new URL(fallback.route).searchParams.get("text"), "Сад & Парк № 2");
  assert.doesNotMatch(fallback.embed, /undefined|null/);
});
