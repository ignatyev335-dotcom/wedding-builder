import assert from "node:assert/strict";
import test from "node:test";

const { getAdminOverviewPeriod, getAdminOverviewLinks } =
  await import("../src/features/admin/lib/overview-navigation.ts");

test("admin overview only accepts a supported, scalar period", () => {
  for (const [input, expected] of [["7", 7], ["30", 30], ["90", 90], [undefined, 30], [["7", "90"], 30], ["007", 30], ["180", 30]]) {
    assert.equal(getAdminOverviewPeriod(input), expected);
  }
});

test("period and action links never bridge demo into live admin", () => {
  const demo = getAdminOverviewLinks("demo");
  const live = getAdminOverviewLinks("live");
  assert.deepEqual(demo.periodHref, { 7: "/admin/demo?period=7", 30: "/admin/demo?period=30", 90: "/admin/demo?period=90" });
  assert.deepEqual(live.periodHref, { 7: "/admin/dashboard?period=7", 30: "/admin/dashboard?period=30", 90: "/admin/dashboard?period=90" });
  assert.ok(demo.quickLinks.length >= 5);
  assert.ok(demo.quickLinks.every(({href}) => href.startsWith("/admin/demo?section=")));
  assert.ok(live.quickLinks.some(({href}) => href === "/admin/visual-editor"));
});
