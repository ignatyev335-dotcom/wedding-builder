import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

const source = new URL("../src/", import.meta.url);
const database = globalThis.__adminRetirementDatabase = {};
const cookieJar = globalThis.__adminRetirementCookies = new Map();
registerHooks({
  resolve(name, context, next) {
    if (name === "@/lib/prisma") {
      return { shortCircuit: true, url: "data:text/javascript,export const prisma = globalThis.__adminRetirementDatabase" };
    }
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", source).href };
    if (name === "next/server") return next(name + ".js", context);
    if (name === "next/headers") return { shortCircuit: true, url: "data:text/javascript,export const cookies = async () => globalThis.__adminRetirementCookies" };
    return next(name, context);
  },
});

test("retired owner mutations and external-report modules are not mounted routes", () => {
  // In the App Router a route file at any of these paths would register an endpoint.
  const routes = ["settings", "settings/test", "cms", "email-templates", "monetization",
    "promocodes", "metrika/summary", "users/[userId]/plan"];
  const mounted = routes.filter(path => ["ts", "tsx", "js", "jsx"].some(ext =>
    existsSync(new URL(`app/api/admin/${path}/route.${ext}`, source))));
  assert.deepEqual(mounted, [], "obsolete routes that still accept requests");
});

test("the client account resource exposes deletion, not plan changes", async () => {
  const route = new URL("app/api/admin/users/[userId]/route.ts", source);
  assert.ok(existsSync(route), "missing admin client DELETE resource");
  const handlers = await import(route.href);
  assert.equal(typeof handlers.DELETE, "function");
  assert.equal(handlers.PATCH, undefined);
  assert.equal(handlers.POST, undefined);
  assert.equal(handlers.PUT, undefined);
  const denied = await handlers.DELETE(new Request("https://example.test/api/admin/users/test", { method: "DELETE" }), {
    params: Promise.resolve({ userId: "test" }),
  });
  assert.equal(denied.status, 403);
});

test("an authenticated administrator cannot delete staff accounts, but can delete an anonymous client", async t => {
  const previous = process.env.ADMIN_SESSION_SECRET;
  process.env.ADMIN_SESSION_SECRET = "synthetic-admin-retirement-session";
  t.after(() => {
    cookieJar.clear();
    if (previous === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = previous;
  });

  const administrator = { id: "admin", role: "ADMIN", email: "admin@example.test", provider: "EMAIL" };
  const staff = { id: "staff", role: "ADMIN", email: "staff@example.test", provider: "EMAIL" };
  const client = { id: "anon", role: "USER", email: null, provider: "ANONYMOUS" };
  const accounts = new Map([administrator, staff, client].map(account => [account.id, account]));
  const audit = [];
  database.user = { findUnique: async ({ where }) => accounts.get(where.id) ?? null };
  database.adminAuditLog = { create: async ({ data }) => audit.push(data) };
  database.$transaction = async run => run({
    $queryRaw: async (segments, id) => segments.join("?").includes('FROM "User"') && accounts.has(id) ? [accounts.get(id)] : [],
    order: { findFirst: async () => null },
    user: { delete: async ({ where }) => accounts.delete(where.id) },
  });
  const { adminCookieName, setAdminSessionCookie } = await import("../src/lib/auth/admin-session.ts");
  const auth = new Response();
  setAdminSessionCookie(auth, administrator);
  const [, value] = auth.headers.get("set-cookie").split(";")[0].split("=");
  cookieJar.set(adminCookieName, { value });
  const { DELETE } = await import("../src/app/api/admin/users/[userId]/route.ts");
  const remove = id => DELETE(new Request("https://example.test/api/admin/users/" + id, { method: "DELETE" }), {
    params: Promise.resolve({ userId: id }),
  });

  for (const id of ["admin", "staff"]) {
    const denied = await remove(id);
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).code, "PROTECTED_ACCOUNT");
    assert.ok(accounts.has(id));
  }
  assert.deepEqual(audit, []);
  assert.equal((await remove("anon")).status, 200);
  assert.equal(accounts.has("anon"), false);
  assert.deepEqual(audit.map(({ action, targetId }) => [action, targetId]), [["user.delete", "anon"]]);
});

test("retiring integration editing preserves the public runtime settings that already exist", async () => {
  const rows = new Map([
    ["TELEGRAM_BOT_USERNAME", { value: "sample_vowly_bot", isSecret: false }],
    ["YANDEX_METRICA_ID", { value: "24680", isSecret: false }],
  ]);
  database.systemSetting = { findUnique: async ({ where }) => rows.get(where.key) ?? null };
  const { GET } = await import("../src/app/api/runtime-config/route.ts");
  // The provider configuration is read from the database, not the retired write route.
  assert.deepEqual(await (await GET()).json(), { telegramBotUsername: "sample_vowly_bot", yandexMetricaId: "24680" });
});

test("a legacy published invitation keeps its configured copy and disabled RSVP switch", async () => {
  database.weddingSite = { findUnique: async ({ where }) => where.id === "legacy" ? {
    slug: "demo-wedding", theme: "CLASSIC", defaultLanguage: "RU",
    removeBranding: false, designTheme: null, decorativeAsset: null, musicTrack: null,
    modules: [{ type: "RSVP", isEnabled: true }],
    data: {
      updatedAt: new Date("2033-06-01T10:00:00Z"), weddingDate: new Date("2033-06-15T00:00:00Z"),
      partnerOneName: "Иван", partnerTwoName: "Надя", customContent: null,
    },
  } : null };
  database.platformContent = { findUnique: async ({ where }) => where.id === "global" ? {
    greetingEnabled: true, timelineEnabled: true, dressCodeEnabled: true, mapEnabled: true,
    rsvpEnabled: false, primaryButtonText: "Подтвердить", footerText: "Свадебная студия", errorText: "Попробуйте ещё раз",
  } : null };
  const { readPublishedInvitation } = await import("../src/features/wedding/server/publication.ts");
  const invitation = await readPublishedInvitation({ id: "legacy", status: "PUBLISHED", publishedSnapshot: null });
  assert.equal(invitation?.slug, "demo-wedding");
  assert.equal(invitation.partnerOneName, "Иван");
  assert.equal(invitation.platformContent.rsvpEnabled, false);
  assert.equal(invitation.platformContent.footerText, "Свадебная студия");
});
