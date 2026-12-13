import test from "node:test";
import assert from "node:assert/strict";
import { invitationDay, ceremonyStart, afterWedding } from "./invitation-time.ts";

test("empty, malformed and impossible calendar dates never produce a live countdown", () => {
  for (const date of ["", "oops", "2027-02-29", "2027-13-01"]) {
    assert.equal(invitationDay(date), null);
    assert.equal(ceremonyStart(date, "17:00"), 0);
    assert.equal(afterWedding(date, Date.now()), false);
  }
  assert.ok(invitationDay("2028-02-29"));
});

test("ceremony countdown and RSVP cutoff follow Moscow dates, independent of guest timezone", () => {
  assert.equal(ceremonyStart("2027-08-14", "17:00"), Date.parse("2027-08-14T14:00:00Z"));
  assert.equal(ceremonyStart("2027-08-14", "17:00:00"), Date.parse("2027-08-14T14:00:00Z"));
  assert.equal(afterWedding("2027-08-14", Date.parse("2027-08-14T20:59:59Z")), false);
  assert.equal(afterWedding("2027-08-14", Date.parse("2027-08-14T21:00:00Z")), true);
});
