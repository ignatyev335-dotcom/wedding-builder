import assert from "node:assert/strict";
import { test } from "node:test";

import { deleteSelectedSites } from "../src/features/admin/lib/delete-selected-sites.ts";

test("bulk deletion removes confirmed rows only; protected sites and uncertain outcomes stay visible", async t => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (options.method !== "DELETE") throw new Error("wrong method");
    switch (url) {
      case "/api/admin/sites/saved": return Response.json({ code: "ORDER_HISTORY" }, { status: 409 });
      case "/api/admin/sites/offline": throw new Error("network down");
      case "/api/admin/sites/no-access": return Response.json({ error: "denied" }, { status: 403 });
      case "/api/admin/sites/bad": return new Response("Unconfirmed success");
      case "/api/admin/sites/deleted": return Response.json({ ok: true });
      default: throw new Error("wrong request");
    }
  });
  const { removed, message } = await deleteSelectedSites(["saved", "offline", "deleted", "no-access", "bad"]);
  assert.deepEqual([...removed], ["deleted"]);
  assert.match(message, /с заказами: 1/i);
  assert.match(message, /не удалось подтвердить удаление: 3/i);
});

test("bulk deletion with only confirmed successes reports no warnings", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  const { removed, message } = await deleteSelectedSites(["a", "b"]);
  assert.deepEqual([...removed], ["a", "b"]);
  assert.doesNotMatch(message, /заказ|не удалось/i);
});
