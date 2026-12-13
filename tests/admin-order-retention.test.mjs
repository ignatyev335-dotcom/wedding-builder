import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { test } from "node:test";

import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const root = new URL("../src/", import.meta.url);
const jar = globalThis.__orderJar = new Map();
const stubs = new Map([
  ["next/headers", "export const cookies = async () => globalThis.__orderJar"],
  ["@/lib/prisma", "export const prisma = globalThis.__orderDb"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", root).href };
    if (name === "next/server") return next(name + ".js", context);
    return next(name, context);
  },
});

test("admin deletion retains order history on both sides of the relationship", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = globalThis.__orderDb = isolatedDatabase(t);
  const users = await import("../src/app/api/admin/users/[userId]/plan/route.ts");
  const sites = await import("../src/app/api/admin/sites/[siteId]/route.ts");
  const { setAdminSessionCookie } = await import("../src/lib/auth/admin-session.ts");
  process.env.ADMIN_SESSION_SECRET = randomUUID();
  const admin = await db.user.create({ data: { role: "ADMIN", provider: "EMAIL", email: "staff@example.test" } });
  const auth = new Response();
  setAdminSessionCookie(auth, admin);
  const [name, value] = auth.headers.get("set-cookie").split(";")[0].split("=");
  jar.set(name, { value });
  const request = new Request("https://example.test/admin", { method: "DELETE" });
  const deleteUser = userId => users.DELETE(request, { params: Promise.resolve({ userId }) });
  const deleteSite = siteId => sites.DELETE(request, { params: Promise.resolve({ siteId }) });
  const newSite = async () => db.weddingSite.create({
    data: { slug: randomUUID(), user: { create: {} } },
  });
  const orderData = (site, status, userId = site.userId) => ({
    status, userId, weddingSiteId: site.id, amountKopecks: 12345, idempotencyKey: randomUUID(),
  });

  for (const status of ["PENDING", "PAID", "CANCELED", "REFUNDED"]) {
    await t.test(status + ": neither account nor project deletion may remove the order", async () => {
      const site = await newSite();
      const order = await db.order.create({ data: orderData(site, status) });
      const ownerResult = await deleteUser(site.userId);
      assert.equal(ownerResult.status, 409);
      assert.equal((await ownerResult.json()).code, "ORDER_HISTORY");
      const projectResult = await deleteSite(site.id);
      assert.equal(projectResult.status, 409);
      assert.equal((await projectResult.json()).code, "ORDER_HISTORY");
      assert.deepEqual(await db.order.findUnique({ where: { id: order.id } }), order);
      assert.equal(await db.adminAuditLog.count({ where: { action: "user.delete", targetId: site.userId } }), 0);
    });
  }

  await t.test("the payer and the project owner are protected even when they differ", async () => {
    const site = await newSite();
    const buyer = await db.user.create({ data: {} });
    const order = await db.order.create({ data: orderData(site, "PAID", buyer.id) });
    assert.equal((await deleteSite(site.id)).status, 409);
    assert.equal((await deleteUser(site.userId)).status, 409);
    assert.equal((await deleteUser(buyer.id)).status, 409);
    assert.deepEqual(await db.order.findUnique({ where: { id: order.id } }), order);
  });

  await t.test("plan changes still affect existing projects without modifying orders", async () => {
    const site = await newSite();
    const order = await db.order.create({ data: orderData(site, "PAID") });
    const result = await users.PATCH(new Request("https://example.test/plan", {
      method: "PATCH", body: JSON.stringify({ plan: "VIP" }),
    }), { params: Promise.resolve({ userId: site.userId }) });
    assert.equal(result.status, 200);
    assert.equal((await db.weddingSite.findUnique({ where: { id: site.id } })).isPremium, true);
    assert.deepEqual(await db.order.findUnique({ where: { id: order.id } }), order);
  });

  await t.test("ordinary test users and projects remain deletable; deactivated staff cannot delete", async () => {
    const site = await newSite();
    assert.equal((await deleteSite(site.id)).status, 200);
    assert.equal(await db.weddingSite.findUnique({ where: { id: site.id } }), null);
    const linked = await db.weddingSite.create({ data: { userId: site.userId, slug: randomUUID() } });
    assert.equal((await deleteUser(site.userId)).status, 200);
    assert.equal(await db.user.findUnique({ where: { id: site.userId } }), null);
    assert.equal(await db.weddingSite.findUnique({ where: { id: linked.id } }), null);
    assert.equal(await db.adminAuditLog.count({ where: { action: "user.delete", targetId: site.userId } }), 1);
    const remaining = await newSite();
    await db.user.update({ where: { id: admin.id }, data: { role: "USER" } });
    assert.equal((await deleteUser(remaining.userId)).status, 403);
    assert.equal((await deleteSite(remaining.id)).status, 403);
    assert.ok(await db.weddingSite.findUnique({ where: { id: remaining.id } }));
  });
});
