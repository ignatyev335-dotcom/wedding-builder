import test from "node:test";
import assert from "node:assert/strict";
import { issuePendingYandex, readPendingYandex, registerYandex } from "../src/lib/auth/yandex-registration.ts";

test("Yandex signup needs a signed, current profile and consent, never merges by email", async t => {
  process.env.AUTH_SECRET = "test-only-signature";
  process.env.ADMIN_EMAIL = "admin@example.test";
  t.mock.timers.enable({ apis: ["Date"], now: 10000 });
  const input = { email: "Alice@example.test", id: "123456" };
  const ticket = issuePendingYandex(input);
  assert.equal(issuePendingYandex({ ...input, email: null }), null);
  assert.equal(readPendingYandex("x" + ticket), null);
  assert.equal(await registerYandex({}, ticket, false), null);
  assert.equal(await registerYandex({}, issuePendingYandex({ ...input, email: process.env.ADMIN_EMAIL }), true), null);
  const db = { user: { findFirst: async () => ({ id: "existing" }) } };
  assert.equal(await registerYandex(db, ticket, true), null);
  db.user.findFirst = async () => null;
  db.user.create = async ({ data }) => data;
  assert.deepEqual(await registerYandex(db, ticket, true), {
    email: "alice@example.test", role: "USER", provider: "YANDEX",
    accounts: { create: { type: "oauth", provider: "yandex", providerAccountId: "123456" } },
  });
  t.mock.timers.tick(600001);
  assert.equal(await registerYandex(db, ticket, true), null);
});
