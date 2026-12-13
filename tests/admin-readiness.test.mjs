// Exercise the real admin checks and analytics UI with synthetic settings. No external calls.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const analytics = new URL("../src/features/admin/ui/product-analytics-panel.tsx", import.meta.url).href;
const stubs = new Map([
  ["@/lib/auth/admin-session", "export const getCurrentAdmin=async()=>({role:'ADMIN'})"],
  ["@/lib/system-settings", "export const getSystemSettingValue=async key=>globalThis.__fakeAdminSettings[key] ?? null"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name === "next/server") return next(name + ".js", context);
    return next(name, context);
  },
  load(url, context, next) {
    if (url !== analytics) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: "panel.tsx", compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { POST } = await import("../src/app/api/admin/settings/test/route.ts");
const { GET } = await import("../src/app/api/admin/metrika/summary/route.ts");
const { ProductAnalyticsPanel } = await import(analytics);
const check = kind => POST(new Request("https://example.test/admin/settings/test", {
  method: "POST", body: JSON.stringify({ kind }),
}));

test("admin checks describe only the capabilities actually verified", async t => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ totals: [12, 8, 24] }));
  for (const key of ["AUTH_YANDEX_ID", "AUTH_YANDEX_SECRET"]) {
    const saved = process.env[key];
    t.after(() => {
      if (saved === undefined) delete process.env[key];
      else process.env[key] = saved;
    });
  }

  await t.test("Yandex login requires the two server environment variables, not database keys", async () => {
    delete process.env.AUTH_YANDEX_ID;
    delete process.env.AUTH_YANDEX_SECRET;
    globalThis.__fakeAdminSettings = { AUTH_YANDEX_ID: "id", AUTH_YANDEX_SECRET: "secret" };
    assert.equal((await check("yandex-auth")).status, 400);
    process.env.AUTH_YANDEX_ID = "test-id";
    assert.equal((await check("yandex-auth")).status, 400);
    process.env.AUTH_YANDEX_SECRET = "test-secret";
    globalThis.__fakeAdminSettings = {};
    assert.equal((await check("yandex-auth")).status, 200);
    assert.equal(request.mock.callCount(), 0);
  });

  await t.test("saving a payment key pair is not a checkout or provider test", async () => {
    globalThis.__fakeAdminSettings = { YOOKASSA_SECRET_KEY: "test" };
    assert.equal((await check("payments")).status, 400);
    globalThis.__fakeAdminSettings.YOOKASSA_SHOP_ID = "123";
    const result = await (await check("payments")).json();
    assert.equal(result.ok, true);
    assert.match(result.message, /не (реализован|подключ[её]н)/i);
    assert.equal(request.mock.callCount(), 0);
  });

  await t.test("a counter ID alone does not enable reporting or install a guest-page tracker", async () => {
    globalThis.__fakeAdminSettings = { YANDEX_METRICA_ID: "123" };
    assert.equal((await check("analytics")).status, 400);
    const result = await (await GET()).json();
    assert.equal(result.configured, false);
    assert.match(result.message, /YANDEX_METRICA_OAUTH_TOKEN/);
    assert.equal(request.mock.callCount(), 0);
  });

  await t.test("a reporting token can read external metrics without claiming a tracker was installed", async () => {
    globalThis.__fakeAdminSettings = { YANDEX_METRICA_ID: "123", YANDEX_METRICA_OAUTH_TOKEN: "test" };
    const result = await (await check("analytics")).json();
    assert.equal(result.ok, true);
    assert.doesNotMatch(result.message, /подключ[её]н/);
    const stats = await (await GET()).json();
    assert.deepEqual([stats.visits, stats.users, stats.pageviews], [12, 8, 24]);
  });

  await t.test("a malformed report is not shown as zero visits", async () => {
    globalThis.__fakeAdminSettings = { YANDEX_METRICA_ID: "123", YANDEX_METRICA_OAUTH_TOKEN: "test" };
    request.mock.mockImplementation(async () => Response.json({}));
    const response = await GET();
    assert.equal(response.status, 502);
    assert.ok((await response.json()).error);
  });
});

test("multiple projects per user do not inflate analytics or invent a minimum bar", () => {
  const html = renderToStaticMarkup(createElement(ProductAnalyticsPanel, {
    usersCount: 1, sitesCount: 3, publishedCount: 1, guestsCount: 4, ordersCount: 2, paidOrdersCount: 0,
    templatesCount: 0, tracksCount: 0, themesCount: 0,
  }));
  assert.doesNotMatch(html, /300%|12%|RSVP активность/);
  assert.match(html, /33%/);
  assert.match(html, /0%/);
});
