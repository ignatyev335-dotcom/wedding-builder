import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

registerHooks({
  resolve(name, context, next) {
    if (name === "@/lib/prisma") {
      return { shortCircuit: true, url: "data:text/javascript,export const prisma = undefined" };
    }
    if (name.startsWith("@/")) {
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    }
    return next(name, context);
  },
});

const now = new Date("2026-01-01T21:30:00.000Z"); // 00:30 on January 2 in Moscow.
const load = () => import("@/features/admin/server/product-metrics");

test("the shared empty calendar returns fresh, independent buckets for real and demo snapshots", async () => {
  const { createProductMetricDays } = await import("@/features/admin/lib/product-metrics");
  const first = createProductMetricDays(now);
  first[0].sites = 42;
  const second = createProductMetricDays(now);
  assert.equal(second.length, 90);
  assert.deepEqual(second[0], { date: "2025-10-05", accounts: 0, sites: 0, replies: 0 });
  assert.deepEqual(second.at(-1), { date: "2026-01-02", accounts: 0, sites: 0, replies: 0 });
  assert.equal(first[1].sites, 0);
});

test("admin metrics preserve calendar days, including quiet days and the new year in Moscow", async () => {
  const { getAdminProductMetrics } = await load();
  const { productMetricsDays } = await import("@/features/admin/lib/product-metrics");
  const metrics = await getAdminProductMetrics({ $queryRaw: async () => [
    { metric: "accounts", bucket: null, amount: 11n },
    { metric: "accounts", bucket: "2026-01-01", amount: 2n },
    { metric: "anonymous", bucket: null, amount: 9n },
    { metric: "sites", bucket: "2025-10-05", amount: 1n },
    { metric: "sites", bucket: "2026-01-02", amount: 5n },
    { metric: "status", bucket: "DRAFT", amount: 4n },
    { metric: "status", bucket: "PUBLISHED", amount: 2n },
    { metric: "theme", bucket: "WHISPER", amount: 2n },
    { metric: "theme", bucket: "FOLK", amount: 4n },
    { metric: "replies", bucket: "2026-01-02", amount: 3n },
  ] }, now);

  assert.equal(metrics.asOf, now.toISOString());
  assert.equal(metrics.timeZone, "Europe/Moscow");
  assert.deepEqual(metrics.totals, { accounts: 13, anonymousProfiles: 9, sites: 6, published: 2, drafts: 4, archived: 0, replies: 3 });
  assert.deepEqual(metrics.templates, [{theme:"FOLK", sites:4}, {theme:"WHISPER", sites:2}]);
  assert.equal(metrics.daily.length, 90);
  assert.equal(new Set(metrics.daily.map(point => point.date)).size, 90);
  assert.deepEqual(metrics.daily[0], {date:"2025-10-05", accounts:0, sites:1, replies:0});
  assert.deepEqual(metrics.daily.slice(-3), [
    {date:"2025-12-31", accounts:0, sites:0, replies:0},
    {date:"2026-01-01", accounts:2, sites:0, replies:0},
    {date:"2026-01-02", accounts:0, sites:5, replies:3},
  ]);
  assert.equal(productMetricsDays(metrics, 7)[0].date, "2025-12-27");
  assert.equal(productMetricsDays(metrics, 30)[0].date, "2025-12-04");
  assert.deepEqual(productMetricsDays(metrics, 90), metrics.daily);
  assert.doesNotThrow(() => JSON.stringify(metrics));
});

test("an empty database is zero activity; a failed query must not invent an empty platform", async () => {
  const { getAdminProductMetrics } = await load();
  const empty = await getAdminProductMetrics({ $queryRaw: async () => [] }, now);
  assert.deepEqual(empty.totals, { accounts: 0, anonymousProfiles: 0, sites: 0, published: 0, drafts: 0, archived: 0, replies: 0 });
  assert.equal(empty.daily.length, 90);
  assert.ok(empty.daily.every(day => !day.accounts && !day.sites && !day.replies));
  assert.deepEqual(empty.templates, []);
  await assert.rejects(getAdminProductMetrics({ $queryRaw: async () => { throw new Error("offline"); } }, now), /offline/);
});

test("single aggregate snapshot counts accounts, current status, project designs and last dated RSVP without personal fields", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const { getAdminProductMetrics } = await load();
  const db = isolatedDatabase(t);
  const old = new Date("2024-12-01T15:00:00Z");
  const future = new Date("2026-01-01T21:30:00.001Z");
  const yesterday = new Date("2026-01-01T20:59:59.999Z");
  const today = new Date("2026-01-01T21:00:00.000Z");
  const firstDay = new Date("2025-10-04T21:00:00.000Z");
  const before = new Date("2025-10-04T20:59:59.999Z");
  const secret = "private-fixture";
  const owner = await db.user.create({ data:{ provider:"EMAIL", email:secret + "@example.test", createdAt:today } });
  await db.user.createMany({ data:[
    { provider:"YANDEX", createdAt:old },
    { provider:"GOOGLE", createdAt:yesterday },
    { provider:"TELEGRAM", createdAt:future },
    { provider:"ANONYMOUS", createdAt:today },
    { provider:"ANONYMOUS", createdAt:old },
    { provider:"ANONYMOUS", createdAt:future },
    { role:"ADMIN", provider:"ANONYMOUS", createdAt:today },
    { role:"ADMIN", provider:"EMAIL", createdAt:today },
  ] });
  const first = await db.weddingSite.create({ data:{
    userId:owner.id, slug:secret, theme:"FOLK", status:"PUBLISHED", createdAt:firstDay,
    publishedAt:now, publishedSnapshot:{ private: secret },
  } });
  await db.weddingSite.createMany({ data:[
    {userId:owner.id, slug:"old", theme:"WHISPER", status:"ARCHIVED", createdAt:before},
    {userId:owner.id, slug:"recent", theme:"FOLK", status:"DRAFT", createdAt:yesterday},
    {userId:owner.id, slug:"future", theme:"WHISPER", status:"DRAFT", createdAt:future},
  ] });
  const guest = { siteId:first.id, name:secret, phone:secret, createdAt:old };
  await db.guest.createMany({ data:[
    {...guest, magicToken:secret + "1", status:"ACCEPTED", respondedAt:old},
    {...guest, magicToken:secret + "2", status:"DECLINED", respondedAt:today},
    {...guest, magicToken:secret + "3", status:"PENDING"},
    {...guest, magicToken:secret + "4", status:"ACCEPTED", respondedAt:future},
    {...guest, magicToken:secret + "5", status:"ACCEPTED", respondedAt:now, isCouple:true},
  ] });
  const data = await db.$transaction(async tx => {
    await tx.$executeRaw`SET LOCAL TIME ZONE 'America/New_York'`;
    return getAdminProductMetrics(tx, now);
  });
  assert.deepEqual(data.totals, { accounts: 3, anonymousProfiles: 2, sites: 3, published: 1, drafts: 1, archived: 1, replies: 3 });
  assert.equal(data.daily[0].sites, 1);
  assert.deepEqual(data.daily.slice(-2), [
    {date:"2026-01-01", accounts:1, sites:1, replies:0},
    {date:"2026-01-02", accounts:1, sites:0, replies:2},
  ]);
  assert.deepEqual(data.templates, [{theme:"FOLK",sites:2},{theme:"WHISPER",sites:1}]);
  assert.doesNotMatch(JSON.stringify(data), /private-fixture/);
  const { getInvitationSnapshot } = await load();
  const { invitationReport } = await import("@/features/admin/lib/invitation-insights");
  const snapshot = await getInvitationSnapshot(db, now);
  const report = invitationReport(snapshot, 90, code => code);
  assert.deepEqual(report.current, { sites:2, drafts:1, published:1, answered:1, archived:0 });
  assert.equal(report.previous.archived, 1);
  assert.equal(report.templates[0].name, "FOLK");
  assert.doesNotMatch(JSON.stringify(snapshot), /private-fixture/);
  await db.guest.update({ where:{ magicToken:secret + "1" }, data:{ respondedAt:today } });
  const updated = await getAdminProductMetrics(db, now);
  assert.equal(updated.totals.replies, 3, "an edited response does not double count");
  assert.equal(updated.daily.at(-1).replies, 3, "the current response moves to its latest day");
});

test("creation cohorts cover non-overlapping Moscow dates, including templates only seen last period", async () => {
  const { invitationReport, invitationCsv } = await import("@/features/admin/lib/invitation-insights");
  const { getInvitationSnapshot } = await load();
  const snapshot = await getInvitationSnapshot({ $queryRaw: async () => [] }, now);
  const draft = { sites:1, published:0, drafts:1, archived:0, answered:0 };
  for (const days of [7, 30, 90]) {
    const { dates } = snapshot;
    const rows = [
      { ...draft, theme:"A", date:dates.at(-days) },
      { ...draft, theme:"B", date:dates.at(-days - 1) },
      { ...draft, theme:"B", date:dates.at(-days * 2) },
      { ...draft, theme:"A", date:"2026-01-03" },
    ];
    const report = invitationReport({ ...snapshot, rows }, days, code => code);
    assert.deepEqual(report.current, draft);
    assert.equal(report.previous.sites, 2);
    assert.equal(report.templates[1].current.sites, 0);
    assert.equal(report.end, "2026-01-02");
    assert.equal(invitationCsv(report).split("\r\n").length, 5);
  }
});
