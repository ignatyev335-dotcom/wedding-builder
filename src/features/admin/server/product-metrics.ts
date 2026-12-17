import { Prisma } from "@prisma/client";

import {
  createProductMetricDays, productMetricsTimeZone as timeZone, type AdminProductMetrics,
} from "@/features/admin/lib/product-metrics";
import type { InvitationSnapshot, TemplateDay } from "@/features/admin/lib/invitation-insights";
import { prisma } from "@/lib/prisma";

type Database = Pick<Prisma.TransactionClient, "$queryRaw">;
type Aggregate = {
  metric: "accounts" | "anonymous" | "sites" | "replies" | "theme" | "status";
  bucket: string | null;
  amount: bigint;
};

/**
 * For an authenticated admin only. One read-only statement for a consistent
 * snapshot. The database sends back bounded counts, never individual records.
 * Failures intentionally propagate: offline is not the same as zero activity.
 */
export async function getAdminProductMetrics(
  db: Database = prisma, now = new Date(),
): Promise<AdminProductMetrics> {
  const daily = createProductMetricDays(now);
  const asOf = now.toISOString();
  // Prisma stores these fields as UTC timestamp without time zone. Convert
  // explicitly so pooled sessions and the app server need not share a time zone.
  const through = Prisma.sql`${asOf}::timestamptz AT TIME ZONE 'UTC'`;
  const since = Prisma.sql`${daily[0].date}::date::timestamp AT TIME ZONE ${timeZone} AT TIME ZONE 'UTC'`;
  // Dates outside the chart collapse to one bucket per metric for lifetime totals.
  const day = (field: Prisma.Sql) => Prisma.sql`CASE WHEN ${field} >= ${since} THEN
    to_char(${field} AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') END`;
  const created = day(Prisma.sql`"createdAt"`);

  // A republish replaces publishedAt and an edit replaces respondedAt. Count
  // current published status and latest dated responses, not historical events.
  const rows = await db.$queryRaw<Aggregate[]>`
    SELECT CASE WHEN provider = 'ANONYMOUS' THEN 'anonymous' ELSE 'accounts' END AS metric,
           CASE WHEN provider <> 'ANONYMOUS' THEN ${created} END AS bucket, count(*) AS amount
    FROM "User"
    WHERE role = 'USER' AND "createdAt" <= ${through}
    GROUP BY 1, 2
    UNION ALL
    SELECT 'replies', ${day(Prisma.sql`"respondedAt"`)}, count(*)
    FROM "Guest"
    WHERE "respondedAt" <= ${through}
    GROUP BY 2
    UNION ALL
    SELECT CASE WHEN status IS NOT NULL THEN 'status'
                WHEN theme IS NOT NULL THEN 'theme' ELSE 'sites' END,
           coalesce(status, theme, created), count(*)
    FROM (
      SELECT status::text, theme::text, ${created} AS created
      FROM "WeddingSite" WHERE "createdAt" <= ${through}
    ) projects
    GROUP BY GROUPING SETS ((status), (theme), (created))
  `;

  const totals = { accounts: 0, anonymousProfiles: 0, sites: 0, published: 0, drafts: 0, archived: 0, replies: 0 };
  const templates: AdminProductMetrics["templates"] = [];
  const byDate = new Map(daily.map(point => [point.date, point]));
  for (const { metric, bucket, amount } of rows) {
    const count = Number(amount);
    if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid product metric count");
    if (metric === "status") {
      if (bucket === "PUBLISHED") totals.published = count;
      if (bucket === "ARCHIVED") totals.archived = count;
      if (bucket === "DRAFT") totals.drafts = count;
    } else if (metric === "theme") {
      if (bucket) templates.push({ theme: bucket, sites: count });
    } else if (metric === "anonymous") {
      totals.anonymousProfiles = count;
    } else {
      totals[metric] += count;
      if (bucket !== null) {
        const point = byDate.get(bucket);
        if (!point) throw new Error("Invalid product metric date");
        point[metric] = count;
      }
    }
  }
  templates.sort((a, b) => b.sites - a.sites || a.theme.localeCompare(b.theme));
  return { asOf, timeZone, totals, daily, templates };
}

// Compare creation cohorts by current state. Re-publishing or editing an RSVP
// must not inflate either count. No guest or owner data leaves the database.
export async function getInvitationSnapshot(db: Database = prisma, now = new Date()): Promise<InvitationSnapshot> {
  const dates = createProductMetricDays(now, 180).map(point => point.date);
  const asOf = now.toISOString();
  const through = Prisma.sql`${asOf}::timestamptz AT TIME ZONE 'UTC'`;
  const rows = await db.$queryRaw<TemplateDay[]>`
    SELECT to_char(w."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS date,
      w.theme::text AS theme, count(*)::int AS sites,
      (count(*) FILTER (WHERE w.status = 'PUBLISHED'))::int AS published,
      (count(*) FILTER (WHERE w.status = 'DRAFT'))::int AS drafts,
      (count(*) FILTER (WHERE w.status = 'ARCHIVED'))::int AS archived,
      (count(*) FILTER (WHERE w.status = 'PUBLISHED' AND EXISTS (
        SELECT 1 FROM "Guest" g WHERE g."weddingSiteId" = w.id AND g."respondedAt" <= ${through}
      )))::int AS answered
    FROM "WeddingSite" w
    WHERE w."createdAt" >= (${dates[0]}::date::timestamp AT TIME ZONE ${timeZone} AT TIME ZONE 'UTC')
      AND w."createdAt" <= ${through}
    GROUP BY 1, 2
  `;
  return { asOf, dates, rows };
}
