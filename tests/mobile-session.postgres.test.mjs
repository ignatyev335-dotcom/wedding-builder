import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";

import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const root = new URL("../src/", import.meta.url);
const jar = globalThis.__mobileCookies = new Map();
jar.getAll = () => [];
const stubs = new Map([
  ["next/headers", "export const cookies = async () => globalThis.__mobileCookies"],
  ["@/auth", "export const auth = async () => null"],
  ["@/lib/prisma", "export const prisma = globalThis.__mobileDb"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", root).href };
    return next(name, context);
  },
});

test("mobile session lists only the signed owner's projects and exposes no guest or access secrets", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = globalThis.__mobileDb = isolatedDatabase(t);
  const { GET } = await import("@/app/api/mobile/session/route");
  process.env.AUTH_SECRET = randomUUID();
  const { authCookieName, createSessionToken } = await import("@/lib/auth/session");
  const login = id => jar.set(authCookieName, { value: createSessionToken(id) });
  const owner = await db.user.create({ data: { provider: "EMAIL", role: "ADMIN" } });
  const anonymous = await db.user.create({ data: { provider: "ANONYMOUS" } });
  const get = async (headers = {}) => {
    const res = await GET(new Request("https://example.test/api/mobile/session?userId=" + anonymous.id, { headers }));
    assert.match(res.headers.get("cache-control"), /private.*no-store/);
    assert.equal(res.headers.get("vary"), "Cookie");
    return res;
  };
  assert.equal((await get()).status, 401);
  login("missing");
  assert.equal((await get()).status, 401);
  login(owner.id);
  assert.equal((await get({ "sec-fetch-site": "cross-site" })).status, 403);
  assert.equal((await get({ origin: "https://other.test" })).status, 403);
  const draft = await db.weddingSite.create({ data: {
    slug: "private-draft", pinCode: "1234", userId: owner.id,
    data: { create: { partnerOneName: "Саша", partnerTwoName: "Ника", weddingDate: new Date("2028-02-29") } },
  } });
  const second = await db.weddingSite.create({ data: { slug: "second", userId: anonymous.id } });
  assert.deepEqual(await (await get()).json(), { owner: owner.id, anonymous: false, projects: [
    { id: draft.id, status: "DRAFT", names: "Саша и Ника", date: "2028-02-29" },
  ] });
  login(anonymous.id);
  assert.deepEqual(await (await get()).json(), { owner: anonymous.id, anonymous: true, projects: [
    { id: second.id, status: "DRAFT", names: "Приглашение", date: null },
  ] });
});
