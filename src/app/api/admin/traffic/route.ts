import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { encryptSetting, getSystemSettingValue } from "@/lib/system-settings";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { getTraffic } from "@/features/admin/server/traffic";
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
    const days = getAdminOverviewPeriod(new URL(request.url).searchParams.get("days") ?? undefined);
    return Response.json({ connected: true, report: await getTraffic(token, days) }, { headers });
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
