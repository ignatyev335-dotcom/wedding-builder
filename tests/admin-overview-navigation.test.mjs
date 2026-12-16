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

test("retired sections redirect inside the current mode; analytics points to the one real graph", async () => {
  const { getRetiredAdminSectionHref } = await import("../src/features/admin/lib/overview-navigation.ts");
  for (const section of ["settings", "email", "monetization"]) {
    assert.equal(getRetiredAdminSectionHref("live", section), "/admin/dashboard");
    assert.equal(getRetiredAdminSectionHref("demo", section), "/admin/demo");
  }
  assert.equal(getRetiredAdminSectionHref("live", "analytics"), "/admin/dashboard#admin-dynamics");
  assert.equal(getRetiredAdminSectionHref("demo", "analytics"), "/admin/demo#admin-dynamics");
  assert.equal(getRetiredAdminSectionHref("demo", "catalog"), null);
  assert.equal(getRetiredAdminSectionHref("demo", ["settings"]), null);
  for (const mode of ["live", "demo"]) {
    const { quickLinks } = getAdminOverviewLinks(mode);
    assert.ok(quickLinks.length >= 5);
    assert.ok(quickLinks.every(({href}) => !/[?&]section=(analytics|settings|email|monetization)\b/.test(href)));
    assert.ok(quickLinks.every(({title,detail}) => !/тариф|скидк|промокод/i.test(title + detail)));
  }
});
