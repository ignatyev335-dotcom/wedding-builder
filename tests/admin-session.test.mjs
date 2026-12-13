import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Test-process settings, cookie jar and user rows only; no application credentials or database.
process.env.ADMIN_SESSION_SECRET = randomUUID();
process.env.NODE_ENV = "production";
const jar = globalThis.__adminJar = new Map();
const users = globalThis.__adminUsers = new Map();
const stubs = new Map([
  ["next/headers", "export const cookies = async () => globalThis.__adminJar"],
  ["@/lib/prisma", `
    export const prisma = { user: { async findUnique({ where }) {
      const row = globalThis.__adminUsers.get(where.id);
      return row && Object.entries(where).every(([key, value]) => row[key] === value) ? row : null;
    } } };
  `],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    return next(name, context);
  },
});
const { adminCookieName, getCurrentAdmin, setAdminSessionCookie } = await import("../src/lib/auth/admin-session.ts");

function signIn(id, email) {
  const response = new Response();
  setAdminSessionCookie(response, { id, email });
  const [name, value] = response.headers.get("set-cookie").split(";")[0].split("=");
  assert.equal(name, adminCookieName);
  jar.set(name, { value });
}

test("a database administrator loses access on demotion or deletion before cookie expiry", async () => {
  const row = { id: "staff", role: "ADMIN", email: "one@example.test" };
  users.set(row.id, row);
  signIn(row.id, row.email);
  assert.equal((await getCurrentAdmin())?.id, row.id);
  row.role = "USER";
  assert.equal(await getCurrentAdmin(), null);
  users.delete(row.id);
  assert.equal(await getCurrentAdmin(), null);
});

test("current account email is used for audit attribution; phone-only admins retain access", async () => {
  const row = { id: "staff-phone", role: "ADMIN", email: null };
  users.set(row.id, row);
  signIn(row.id, "phone-only");
  assert.equal((await getCurrentAdmin())?.id, row.id);
  row.email = "current@example.test";
  assert.equal((await getCurrentAdmin())?.email, row.email);
});

test("the configured administrator must still exist and match the issued session", async () => {
  process.env.ADMIN_EMAIL = " Admin@Example.Test ";
  process.env.ADMIN_PASSWORD = randomUUID();
  signIn("vowly-admin", "admin@example.test");
  assert.equal((await getCurrentAdmin())?.role, "ADMIN");
  process.env.ADMIN_EMAIL = "replacement@example.test";
  assert.equal(await getCurrentAdmin(), null);
  process.env.ADMIN_EMAIL = "admin@example.test";
  delete process.env.ADMIN_PASSWORD;
  assert.equal(await getCurrentAdmin(), null);
  process.env.ADMIN_PASSWORD = randomUUID();
  delete process.env.ADMIN_EMAIL;
  assert.equal(await getCurrentAdmin(), null);
});
