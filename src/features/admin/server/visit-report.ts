import { Prisma } from "@prisma/client";
import { createProductMetricDays, productMetricsTimeZone } from "@/features/admin/lib/product-metrics";
import type { VisitDay } from "@/features/studio/visits";
import { prisma } from "@/lib/prisma";

export async function getVisitReport(db: Pick<Prisma.TransactionClient, "$queryRaw"> = prisma, now = new Date()) {
  const start = createProductMetricDays(now)[0].date;
  const through = Prisma.sql`${now.toISOString()}::timestamptz AT TIME ZONE 'UTC'`;
  return db.$queryRaw<VisitDay[]>`
    WITH visits AS (
      SELECT to_char(w."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${productMetricsTimeZone}, 'YYYY-MM-DD') AS date,
        v.step, row_number() OVER (PARTITION BY w.id ORDER BY v."createdAt" DESC, v.step) AS ranking,
        w.status = 'DRAFT' AND greatest(w."updatedAt", d."updatedAt", v."createdAt")
          <= ${through} - interval '24 hours' AS paused
      FROM "StudioVisit" v
      JOIN "WeddingSite" w ON w.id = v."weddingSiteId"
      LEFT JOIN "WeddingData" d ON d."weddingSiteId" = w.id
      WHERE w."createdAt" >= (${start}::date::timestamp AT TIME ZONE ${productMetricsTimeZone} AT TIME ZONE 'UTC')
        AND w."createdAt" <= ${through} AND v."createdAt" <= ${through}
    )
    SELECT date, step, count(*)::int AS opened,
      (count(*) FILTER (WHERE ranking = 1 AND paused))::int AS paused
    FROM visits GROUP BY 1, 2
  `;
}
