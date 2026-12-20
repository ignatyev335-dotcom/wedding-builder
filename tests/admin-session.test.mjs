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
    } }, account: { async findUnique({ where }) {
      const row = globalThis.__adminLink;
      return row?.id === where.id ? row : null;
    } } };
  `],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    return next(name, context);
  },
});
const { adminCookieName, getCurrentAdmin, setAdminSessionCookie, startYandexAdmin } = await import("../src/lib/auth/admin-session.ts");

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

test("Yandex console requires the exact linked OAuth identity and rechecks it after login", async t => {
  const link = globalThis.__adminLink = {
    id: "bound-link", userId: "owner", provider: "yandex", providerAccountId: "123",
    user: { provider: "YANDEX", email: "owner@example.test" },
  };
  t.after(() => {
    jar.clear();
    delete process.env.ADMIN_YANDEX_LINK_ID;
    delete globalThis.__adminLink;
  });
  const begin = (id = link.userId, sub = "123") => startYandexAdmin(id, sub);
  jar.clear();
  assert.equal(await begin(), false);
  process.env.ADMIN_YANDEX_LINK_ID = link.id;
  assert.equal(await begin("other"), false);
  assert.equal(await begin("owner", "456"), false);
  assert.equal(await getCurrentAdmin(), null);
  jar.set = (key, value, options) => {
    assert.equal(options.httpOnly && options.secure && options.sameSite === "strict", true);
    assert.ok(options.maxAge <= 28800);
    Map.prototype.set.call(jar, key, { value });
  };
  t.after(() => { delete jar.set; });
  assert.equal(await begin(), true);
  assert.equal((await getCurrentAdmin())?.id, "owner");
  link.providerAccountId = "456";
  assert.equal(await getCurrentAdmin(), null);
  link.providerAccountId = "123";
  delete process.env.ADMIN_YANDEX_LINK_ID;
  assert.equal(await getCurrentAdmin(), null);
  process.env.ADMIN_YANDEX_LINK_ID = link.id;
  delete globalThis.__adminLink;
  assert.equal(await getCurrentAdmin(), null);
});
