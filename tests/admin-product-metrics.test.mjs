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
  assert.deepEqual(report.current, {
    sites:2, drafts:1, published:1, answered:1, archived:0,
    withPhoto:0, withVenue:0, withGuests:1, withAccount:2, draftsMissingPhoto:1,
  });
  assert.equal(report.previous.archived, 1);
  assert.equal(report.previous.draftsMissingPhoto, 0);
  assert.equal(report.templates[0].name, "FOLK");
  assert.doesNotMatch(JSON.stringify(snapshot), /private-fixture/);
  await db.guest.update({ where:{ magicToken:secret + "1" }, data:{ respondedAt:today } });
  const updated = await getAdminProductMetrics(db, now);
  assert.equal(updated.totals.replies, 3, "an edited response does not double count");
  assert.equal(updated.daily.at(-1).replies, 3, "the current response moves to its latest day");

  await t.test("visits count first openings, with pauses attributed only to the last new step", async () => {
    const { getVisitReport } = await import("@/features/admin/server/visit-report");
    const previousDay = new Date(now.getTime() - 26 * 3600000);
    const draft = await db.weddingSite.create({ data:{
      userId:owner.id, slug:"visited", theme:"EDITORIAL", status:"DRAFT",
      createdAt:previousDay, updatedAt:previousDay,
    } });
    const first = { weddingSiteId:draft.id, step:"cover", createdAt:previousDay };
    await db.studioVisit.createMany({ skipDuplicates:true, data:[
      first, first, { ...first, step:"publish", createdAt:new Date(previousDay.getTime() + 3600000) },
      { ...first, step:"guests", createdAt:new Date(now.getTime() + 1000) },
    ] });
    const report = await getVisitReport(db, now);
    assert.deepEqual(report.sort((a,b) => a.step.localeCompare(b.step)), [
      { date:"2025-12-31", step:"cover", opened:1, paused:0 },
      { date:"2025-12-31", step:"publish", opened:1, paused:1 },
    ]);
    await db.weddingSite.delete({ where:{ id:draft.id } });
    assert.deepEqual(await getVisitReport(db, now), []);
  });

  await t.test("draft requirements, cover fallbacks and venue defaults match the editor", async () => {
    const anonymous = await db.user.create({ data:{ provider:"ANONYMOUS", createdAt:today } });
    const uploaded = "data:image/jpeg;base64,/9j/" + "A".repeat(60);
    const legacy = { version:1, previousPublishedTheme:"PEARL", previousPhotoFreeLegacy:true };
    const examples = [
      // theme, site fields, editor fields, expected photo / venue / missing mandatory photo
      ["EDITORIAL", { heroImageDesktop:"https://example.test/vowly/editorial-couple.webp?v=2" },
        { venueName:"\tМесто проведения ", venueAddress:" \r\n\u00a0" }, [0,0,1]],
      ["FIREBIRD", { heroImageMobile:uploaded }, { venueName:"Место проведения", venueAddress:secret }, [1,1,0]],
      ["CLASSIC", {}, { customContent:JSON.stringify({ coverPhoto:"/uploads/private-fixture.jpg" }) }, [1,0,0]],
      ["BOHO", { heroImageDesktop:"https://example.test/own.webp?x=1#crop" }, { venueName:secret }, [1,1,0]],
      ["CINEMA", { heroImageDesktop:"data:image/svg+xml;base64," + "A".repeat(60) },
        { customContent:"not-json" }, [0,0,1]],
      ["VILLA_TOSCANA", { heroImageDesktop:"/vowly/villa/portrait.webp" }, {}, [0,0,0]],
      ["WHISPER", {}, {}, [0,0,0]],
      ["BOTANICAL", { heroImageDesktop:uploaded }, {}, [0,0,0]],
      ["PEARL", { publishedSnapshot:legacy }, {}, [0,0,0]],
      ["MINIMAL", { publishedSnapshot:legacy }, {}, [0,0,1]],
      ["BLOSSOM", { status:"ARCHIVED" }, {}, [0,0,0]],
    ];
    for (const [theme, site, content] of examples) {
      await db.weddingSite.create({ data:{
        userId:anonymous.id, slug:"sample-" + theme, theme, createdAt:today, ...site,
        data:{ create:{ partnerOneName:secret, partnerTwoName:secret, weddingDate:today, ...content } },
      } });
    }
    const result = await getInvitationSnapshot(db, now);
    const rows = result.rows.filter(row => row.date === "2026-01-02");
    assert.equal(rows.length, examples.length);
    for (const [theme, , , expected] of examples) {
      const row = rows.find(item => item.theme === (theme === "EDITORIAL" ? "LEGACY" : theme));
      assert.deepEqual([row.withPhoto, row.withVenue, row.draftsMissingPhoto], expected, theme);
      assert.equal(row.withAccount, 0);
    }
    assert.doesNotMatch(JSON.stringify(result), /private-fixture|base64|example\.test/);
    for (const edition of ["FLASH", "SEA"]) {
      await db.weddingSite.create({ data:{
        userId:anonymous.id, slug:"design-" + edition.toLowerCase(), theme:"EDITORIAL", createdAt:today,
        data:{ create:{ partnerOneName:secret, partnerTwoName:secret, weddingDate:today,
          customContent:JSON.stringify({ photoComposer:{ edition } }) } },
      } });
    }
    const overview = await getAdminProductMetrics(db, now);
    const breakdown = await getInvitationSnapshot(db, now);
    for (const theme of ["FLASH", "SEA"]) {
      assert.equal(overview.templates.find(t=>t.theme === theme)?.sites, 1);
      assert.equal(breakdown.rows.find(t=>t.theme === theme)?.sites, 1);
    }
  });
});

const draft = {
  sites:1, published:0, drafts:1, archived:0, answered:0,
  withPhoto:0, withVenue:0, withGuests:0, withAccount:0, draftsMissingPhoto:1,
};

test("creation cohorts cover non-overlapping Moscow dates, including templates only seen last period", async () => {
  const { invitationReport, invitationCsv } = await import("@/features/admin/lib/invitation-insights");
  const { getInvitationSnapshot } = await load();
  const snapshot = await getInvitationSnapshot({ $queryRaw: async () => [] }, now);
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
    assert.equal(report.previous.draftsMissingPhoto, 2);
    assert.equal(report.templates[1].current.sites, 0);
    assert.equal(report.end, "2026-01-02");
    assert.equal(invitationCsv(report).split("\r\n").length, 5);
  }
});

test("stage shares use all projects, with independent template and period denominators in CSV", async () => {
  const { invitationReport, invitationCsv, invitationShare } = await import("@/features/admin/lib/invitation-insights");
  const { getInvitationSnapshot } = await load();
  const snapshot = await getInvitationSnapshot({ $queryRaw: async () => [] }, now);
  const { dates } = snapshot;
  snapshot.rows = [
    { ...draft, theme:"A", date:dates.at(-2), withVenue:1 },
    { ...draft, theme:"A", date:dates.at(-1), sites:2, published:2, drafts:0, answered:1,
      withPhoto:2, withGuests:1, withVenue:2, withAccount:1, draftsMissingPhoto:0 },
    { ...draft, theme:"B", date:dates.at(-1), withGuests:1, draftsMissingPhoto:0 },
    { ...draft, theme:"A", date:dates.at(-8), withAccount:1 },
  ];
  const report = invitationReport(snapshot, 7, code => code);
  assert.deepEqual(report.current, {
    sites:4, published:2, drafts:2, archived:0, answered:1,
    withPhoto:2, withVenue:3, withGuests:2, withAccount:1, draftsMissingPhoto:1,
  });
  assert.deepEqual(report.previous, { ...draft, withAccount:1 });
  assert.match(invitationShare(report.current.answered, report.current.sites), /^25\s*%$/);
  assert.equal(invitationShare(0, 0), "");
  const [header, current, previous, , empty] = invitationCsv(report).split("\r\n");
  assert.match(header, /"С фото обложки";"С площадкой";"С гостями";"С аккаунтом";"Черновики без обязательного фото"/);
  assert.match(current, /"A";"3";"1";"0";"2";"1";"2";"3";"1";"1";"1";"100%";"66,7%";"100%";"33,3%";"33,3%";"66,7%";"33,3%"$/);
  assert.match(previous, /"100%";"0%";"0%";"0%";"100%";"0%";"0%"$/);
  assert.match(empty, /(;""){7}$/);
});

test("custom invitation dates compare equal intervals and filter both cohorts and CSV by design", async () => {
  const { invitationReport, invitationCsv } = await import("@/features/admin/lib/invitation-insights");
  const dates = ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"];
  const rows = dates.flatMap(date => ["A","B"].map(theme => ({ ...draft, theme, date })));
  const report = invitationReport({ dates, rows, asOf: now.toISOString() }, 2, code => code, dates[3], "A");
  assert.deepEqual([report.start, report.end, report.previousStart, report.previousEnd], [dates[2],dates[3],dates[0],dates[1]]);
  assert.equal(report.current.sites, 2);
  assert.equal(report.previous.sites, 2);
  assert.equal(report.templates.length, 1);
  assert.ok(!invitationCsv(report).includes(";B;"));
});
