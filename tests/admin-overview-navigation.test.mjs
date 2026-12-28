import assert from "node:assert/strict";
import test from "node:test";

const { getAdminOverviewPeriod, getAdminOverviewLinks } =
  await import("../src/features/admin/lib/overview-navigation.ts");

test("admin overview only accepts a supported, scalar period", () => {
  for (const [input, expected] of [["7", 7], ["30", 30], ["90", 90], [undefined, 30], [["7", "90"], 30], ["007", 30], ["180", 30]]) {
    assert.equal(getAdminOverviewPeriod(input), expected);
  }
});

test("directory links accept only scalar filters from their own section", async () => {
  const { directoryFilter } = await import("../src/features/admin/lib/overview-navigation.ts");
  assert.equal(directoryFilter("projects", "PUBLISHED"), "PUBLISHED");
  assert.equal(directoryFilter("projects", "paused"), "paused");
  assert.equal(directoryFilter("users", "published"), "published");
  assert.equal(directoryFilter("users", "anonymous"), "anonymous");
  assert.equal(directoryFilter("projects", ["DRAFT"]), "");
  assert.equal(directoryFilter("users", "PUBLISHED"), "");
  assert.equal(directoryFilter("projects", "anonymous"), "");
});

test("period and action links never bridge demo into live admin", () => {
  const demo = getAdminOverviewLinks("demo");
  const live = getAdminOverviewLinks("live");
  assert.deepEqual(demo.periodHref, { 7: "/admin/demo?period=7", 30: "/admin/demo?period=30", 90: "/admin/demo?period=90" });
  assert.deepEqual(live.periodHref, { 7: "/admin/dashboard?period=7", 30: "/admin/dashboard?period=30", 90: "/admin/dashboard?period=90" });
  assert.equal(demo.insightsHref, "/admin/demo?section=insights");
  assert.equal(live.insightsHref, "/admin/dashboard?section=insights");
});

test("retired sections redirect inside the current mode; analytics points to the one real graph", async () => {
  const { getRetiredAdminSectionHref } = await import("../src/features/admin/lib/overview-navigation.ts");
  for (const section of ["catalog", "settings", "email", "monetization", "product"]) {
    assert.equal(getRetiredAdminSectionHref("live", section), "/admin/dashboard");
    assert.equal(getRetiredAdminSectionHref("demo", section), "/admin/demo");
  }
  assert.equal(getRetiredAdminSectionHref("live", "analytics"), "/admin/dashboard#admin-dynamics");
  assert.equal(getRetiredAdminSectionHref("demo", "analytics"), "/admin/demo#admin-dynamics");
  assert.equal(getRetiredAdminSectionHref("demo", ["settings"]), null);
});
