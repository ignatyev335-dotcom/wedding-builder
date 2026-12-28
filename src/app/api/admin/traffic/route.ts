import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { encryptSetting, getSystemSettingValue } from "@/lib/system-settings";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { analyticsRange, createProductMetricDays } from "@/features/admin/lib/product-metrics";
import { isGroup } from "@/features/admin/lib/traffic-groups";
import { getTraffic, getBreakdown } from "@/features/admin/server/traffic";
import { getAdminOverviewPeriod } from "@/features/admin/lib/overview-navigation";

const key = "YANDEX_METRICA_READ_TOKEN";
const headers = { "Cache-Control": "private, no-store" };
const fail = (error: string, status = 403) => Response.json({ error }, { status, headers });

function failed(error: unknown) {
  if (error instanceof Error && error.message === "access") return fail("Обновите доступ на чтение счётчика.", 422);
  if (error instanceof Error && error.message === "quota") return fail("Лимит запросов Яндекса исчерпан. Повторите позже.", 429);
  return fail("Не удалось получить отчёт Метрики. Попробуйте ещё раз.", 502);
}

export async function GET(request: Request) {
  if (!await getCurrentAdmin()) return fail("Доступ запрещён.");
  try {
    const token = await getSystemSettingValue(key);
    if (!token) return Response.json({ connected: false }, { headers });
    const params = new URL(request.url).searchParams;
    const days = getAdminOverviewPeriod(params.get("days") ?? undefined);
    const dates = createProductMetricDays(new Date(), 180).map(row => row.date);
    const custom = params.has("from") || params.has("to");
    const range = analyticsRange(dates, custom ? params.get("from") ?? "" : dates[dates.length - days],
      custom ? params.get("to") ?? "" : dates[dates.length - 1]);
    if (!range) return fail("Выберите даты за последние 90 дней.", 400);
    const group = params.get("group");
    if (group !== null) {
      if(!isGroup(group)) return fail("Неизвестный отчёт.",400);
      const detail = await getBreakdown(token,{date1:range.from,date2:range.to},group);
      return Response.json({connected:true,detail},{headers});
    }
    const compare = params.get("compare") === "1";
    const [report, previous] = await Promise.all([
      getTraffic(token, { date1:range.from, date2:range.to }),
      compare ? getTraffic(token, { date1:range.previousFrom, date2:range.previousTo }, new Date(), true)
        .catch(() => null) : undefined,
    ]);
    return Response.json({ connected: true, report, previous }, { headers });
  } catch (error) { return failed(error); }
}

export async function POST(request: Request) {
  const actor = await getCurrentAdmin();
  if (!actor || request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return fail("Доступ запрещён.");
  const input = z.strictObject({ token: z.string().trim().regex(/^[A-Za-z0-9._~-]{20,512}$/) })
    .safeParse(await request.json().catch(() => null));
  if (!input.success) return fail("Вставьте только токен приложения статистики.", 400);
  try {
    const token = input.data.token;
    // Never overwrite a working credential before verifying the specific report.
    await getTraffic(token, 7);
    const data = { value: encryptSetting(token), isSecret: true, label: "Яндекс Метрика", category: "ANALYTICS", updatedById: actor.id };
    await prisma.systemSetting.upsert({ where: { key }, create: { key, ...data }, update: data, select: { id: true } });
    await writeAdminAuditLog({ actor, action: "traffic.connect", targetType: "Analytics", description: "Подключено чтение отчётов Яндекс Метрики" });
    return Response.json({ connected: true }, { headers });
  } catch (error) { return failed(error); }
}
