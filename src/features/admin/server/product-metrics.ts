import { Prisma } from "@prisma/client";

import {
  createProductMetricDays, productMetricsTimeZone as timeZone, type AdminProductMetrics,
} from "@/features/admin/lib/product-metrics";
import { venuePlaceholder, type InvitationSnapshot, type TemplateDay } from "@/features/admin/lib/invitation-insights";
import { demoPortraits } from "@/features/onboarding/lib/demo-portraits";
import { editorialThemes, isPhotoTheme, requiresCoverPhoto } from "@/features/onboarding/lib/editorial-themes";
import { prisma } from "@/lib/prisma";

// WeddingData stores editor options as text; legacy rows may not be valid JSON.
export const designBucket = Prisma.sql`CASE WHEN w.theme = 'EDITORIAL' THEN
  CASE WHEN d."customContent" IS JSON OBJECT THEN
    coalesce(d."customContent"::json #>> '{photoComposer,edition}', 'LEGACY')
  ELSE 'LEGACY' END
  ELSE w.theme::text END`;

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
      SELECT w.status::text, ${designBucket} AS theme, ${day(Prisma.sql`w."createdAt"`)} AS created
      FROM "WeddingSite" w LEFT JOIN "WeddingData" d ON d."weddingSiteId" = w.id
      WHERE w."createdAt" <= ${through}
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

const illustrated = editorialThemes.filter(theme => !isPhotoTheme(theme.code)).map(theme => theme.code);
const optionalPhoto = editorialThemes.filter(theme => !requiresCoverPhoto(theme.code)).map(theme => theme.code);
const venueWhitespace = " \t\n\r\u00a0";

// Match cover-photo.ts inside PostgreSQL: inspect only the signature of inline
// images, and strip the host, query and fragment before checking catalog paths.
// Legacy customContent is nullable text, not guaranteed to be valid JSON.
export const hasPhoto = Prisma.sql`w.theme::text NOT IN (${Prisma.join(illustrated)}) AND EXISTS (
  SELECT 1 FROM (VALUES
    (w."heroImageDesktop"),
    (w."heroImageMobile"),
    (CASE WHEN (coalesce(w."heroImageDesktop", '') = '' OR coalesce(w."heroImageMobile", '') = '')
            AND d."customContent" LIKE '%"coverPhoto"%'
      THEN substring(d."customContent" FROM '"coverPhoto"[[:space:]]*:[[:space:]]*"([^"]+)"') END)
  ) cover(src)
  CROSS JOIN LATERAL (
    SELECT substring(src FROM '(?i)^(?:https?://[^/?#]+)?(/[^/?#][^?#]*)') AS path
  ) image
  WHERE CASE WHEN substring(src, 1, 5) = 'data:' THEN
      octet_length(src) > 50 AND substring(src, 1, 51) ~
        '^data:image/(jpe?g;base64,/9j/|png;base64,iVBORw0KGgo|webp;base64,UklGR[A-Za-z0-9+/]{6}XRUJQ)'
    ELSE path ~* '[.](jpe?g|png|webp)$'
      AND path NOT IN (${Prisma.join(Object.values(demoPortraits))})
      AND path !~* '^/vowly/(demo-|collection/|whisper/|folk(-bloom|-frost|-linen)?/demo/)'
      AND path !~* '^/vowly/villa/(portrait|courtyard|narrative/arch(-mobile)?)[.]webp$'
      AND path !~* '/demo-(couple|venue|horizontal)[.]jpe?g$'
  END
)`;

// Compare creation cohorts by current state. Re-publishing or editing an RSVP
// must not inflate either count. No guest or owner data leaves the database.
export async function getInvitationSnapshot(db: Database = prisma, now = new Date()): Promise<InvitationSnapshot> {
  const dates = createProductMetricDays(now, 180).map(point => point.date);
  const asOf = now.toISOString();
  const through = Prisma.sql`${asOf}::timestamptz AT TIME ZONE 'UTC'`;
  const rows = await db.$queryRaw<TemplateDay[]>`
    WITH projects AS MATERIALIZED (
      SELECT to_char(w."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS date,
        ${designBucket} AS theme, w.status,
        ${hasPhoto} AS photo,
        CASE WHEN w.status = 'DRAFT' AND w.theme::text NOT IN (${Prisma.join(optionalPhoto)})
          THEN (w."publishedSnapshot" @> jsonb_build_object(
            'version', 1, 'previousPublishedTheme', w.theme, 'previousPhotoFreeLegacy', true
          )) IS NOT TRUE ELSE false END AS needs_photo,
        (btrim(d."venueName", ${venueWhitespace}) NOT IN ('', ${venuePlaceholder})
          OR btrim(d."venueAddress", ${venueWhitespace}) <> '') AS venue,
        u.role = 'USER' AND u.provider <> 'ANONYMOUS' AS account,
        EXISTS (SELECT 1 FROM "Guest" g WHERE g."weddingSiteId" = w.id AND g."createdAt" <= ${through}) AS guests,
        w.status = 'PUBLISHED' AND EXISTS (
          SELECT 1 FROM "Guest" g WHERE g."weddingSiteId" = w.id AND g."respondedAt" <= ${through}
        ) AS answered
      FROM "WeddingSite" w
      JOIN "User" u ON u.id = w."userId"
      LEFT JOIN "WeddingData" d ON d."weddingSiteId" = w.id
      WHERE w."createdAt" >= (${dates[0]}::date::timestamp AT TIME ZONE ${timeZone} AT TIME ZONE 'UTC')
        AND w."createdAt" <= ${through}
    )
    SELECT date, theme, count(*)::int AS sites,
      (count(*) FILTER (WHERE photo))::int AS "withPhoto",
      (count(*) FILTER (WHERE venue))::int AS "withVenue",
      (count(*) FILTER (WHERE guests))::int AS "withGuests",
      (count(*) FILTER (WHERE account))::int AS "withAccount",
      (count(*) FILTER (WHERE needs_photo AND NOT photo))::int AS "draftsMissingPhoto",
      (count(*) FILTER (WHERE status = 'PUBLISHED'))::int AS published,
      (count(*) FILTER (WHERE status = 'DRAFT'))::int AS drafts,
      (count(*) FILTER (WHERE status = 'ARCHIVED'))::int AS archived,
      (count(*) FILTER (WHERE answered))::int AS answered
    FROM projects
    GROUP BY 1, 2
  `;
  return { asOf, dates, rows };
}
