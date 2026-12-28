import assert from "node:assert/strict";

const loopback = new Set(["127.0.0.1", "localhost", "[::1]"]);

function disposableDatabase() {
  assert.equal(process.env.VOWLY_DISPOSABLE_DB, "1", "Requires a disposable local database");
  const raw = process.env.POSTGRES_PRISMA_URL;
  assert.ok(raw && URL.canParse(raw), "Export the disposable POSTGRES_PRISMA_URL to the smoke process");
  const db = new URL(raw);
  assert.ok(["postgres:", "postgresql:"].includes(db.protocol) && loopback.has(db.hostname)
    && /^\/[\w-]+$/.test(db.pathname) && !db.hash, "Only loopback PostgreSQL is allowed");
  // Never accept a query-string host override or inherit another Prisma datasource.
  for (const [key, value] of db.searchParams) {
    assert.ok(key === "schema" && /^\w+$/.test(value), "Only a schema parameter is allowed");
  }
  return db.href;
}

// Exercise compatibility without adding a way to opt out of tiers to the app.
// Only the initial owner of a synthetic project created by this very action can
// seed the unmarked historical format. No project ID is accepted as an argument.
export async function createLegacyFixture(page, submit = () => page.getByTestId("create-invitation").click(), { classic = false } = {}) {
  const datasourceUrl = disposableDatabase();
  const start = new URL(page.url());
  assert.ok(["http:", "https:"].includes(start.protocol) && loopback.has(start.hostname)
    && start.pathname === "/create", "Legacy fixtures start at local /create");
  assert.ok(!(await page.context().cookies()).some(c => c.name === "vowly-session"), "Use a fresh owner context");
  const since = new Date(Date.now() - 1000);
  const [created, result] = await Promise.all([
    page.waitForResponse(r => r.url() === start.origin + "/api/wedding-sites" && r.request().method() === "POST"),
    submit(),
  ]);
  assert.equal(created.status(), 201);
  const input = created.request().postDataJSON();
  // API-based fixtures do not redirect, whereas the real create form immediately
  // replaces the document (Chromium may discard the response body).
  if (result?.id) {
    assert.match(result.id, /^c[a-z0-9]+$/);
    await page.goto(start.origin + "/builder/" + result.id);
  }
  await page.waitForURL(u => u.origin === start.origin && /^\/builder\/c[a-z0-9]+$/.test(u.pathname));
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  const id = new URL(page.url()).pathname.slice("/builder/".length);
  const ownerDraft = () => page.evaluate(async siteId => {
    const response = await fetch("/api/wedding-sites/" + siteId, { cache: "no-store", redirect: "error" });
    if (!response.ok) throw new Error("Initial owner cannot access the fixture");
    const { siteId: key, draftVersion, status, designPolicy, slug } = await response.json();
    return { key, draftVersion, status, designPolicy, slug };
  }, id);
  const draft = await ownerDraft();
  assert.equal(draft.key, id);
  assert.equal(draft.status, "DRAFT");
  assert.equal(draft.designPolicy, "TEMPLATE_TIERS", "New projects must start with tiers");
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient({ datasourceUrl });
  try {
    const where = {
      weddingSiteId: id, createdAt: { gte: since }, updatedAt: new Date(draft.draftVersion),
      partnerOneName: input.partnerOneName.trim(), partnerTwoName: input.partnerTwoName.trim(),
      weddingSite: {
        id, slug: draft.slug, status: "DRAFT", publishedAt: null, isPremium: false,
        createdAt: { gte: since }, user: { provider: "ANONYMOUS" }, guests: { none: {} }, orders: { none: {} },
      },
    };
    const row = await db.weddingData.findFirstOrThrow({ where, select: { customContent: true } });
    const { designPolicy, ...legacy } = JSON.parse(row.customContent);
    assert.equal(designPolicy, "TEMPLATE_TIERS");
    // Classic projects predate both the template policy and fixed artwork editions.
    if (classic) delete legacy.photoComposer;
    const changed = await db.weddingData.updateMany({
      where: { ...where, customContent: row.customContent }, data: { customContent: JSON.stringify(legacy) },
    });
    assert.equal(changed.count, 1, "The fixture must still be the original, untouched draft");
  } finally { await db.$disconnect(); }
  await page.reload();
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  assert.equal((await ownerDraft()).designPolicy, undefined, "Expected the legacy draft after reloading");
  return result;
}
