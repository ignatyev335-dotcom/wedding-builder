import assert from "node:assert/strict";
import test from "node:test";

const { filterAdminClients, safeAdminOwnerFilter } =
  await import("../src/features/admin/lib/client-directory.ts");
const clients = [
  { id: "c1", name: "Пётр", email: "petr@example.test", anonymous: false, sitesCount: 2 },
  { id: "c2", name: null, email: null, anonymous: true, sitesCount: 1 },
  { id: "c3", name: "Алина", email: null, anonymous: false, sitesCount: 0 },
];
test("client search is case and ё insensitive and does not treat anonymous profiles as accounts", () => {
  assert.deepEqual(filterAdminClients(clients, " ПЕТР ", "all").map(x => x.id), ["c1"]);
  assert.deepEqual(filterAdminClients(clients, "EXAMPLE.TEST", "accounts").map(x => x.id), ["c1"]);
  assert.deepEqual(filterAdminClients(clients, "", "anonymous").map(x => x.id), ["c2"]);
  assert.deepEqual(filterAdminClients(clients, "", "accounts").map(x => x.id), ["c1", "c3"]);
  assert.deepEqual(filterAdminClients(clients, "Алина", "anonymous"), []);
});
test("project owner filter accepts opaque profile IDs, not arrays or external addresses", () => {
  assert.equal(safeAdminOwnerFilter("cmowner12"), "cmowner12");
  assert.equal(safeAdminOwnerFilter(undefined), undefined);
  assert.equal(safeAdminOwnerFilter(["cmowner12"]), undefined);
  assert.equal(safeAdminOwnerFilter("https://example.test/a"), undefined);
  assert.equal(safeAdminOwnerFilter("a".repeat(81)), undefined);
});
