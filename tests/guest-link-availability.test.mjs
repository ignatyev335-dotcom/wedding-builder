import assert from "node:assert/strict";
import test from "node:test";
import { shareableGuestLink } from "../src/features/guests/guest-tools.ts";

test("the editor can share only published guest links and uses the active site origin", () => {
  const values = ["https://vowly.example", "wedding-demo", "token_mock"];
  for (const status of [undefined, "DRAFT", "ARCHIVED"]) {
    assert.equal(shareableGuestLink(status, ...values), null);
  }
  assert.equal(shareableGuestLink("PUBLISHED", ...values), "https://vowly.example/wedding/wedding-demo?guest=token_mock");
  assert.equal(shareableGuestLink("PUBLISHED", values[0], values[1], null), null);
});
