import { isCrewRequest, readCrewJson } from "@/features/crew/server/access";
import { parsePlan } from "@/features/planning/server/validation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

function json(payload: unknown, status = 200) {
  return Response.json(payload, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff" },
  });
}

async function withAccount(request: Request, action: (userId: string) => Promise<Response>) {
  if (!isCrewRequest(request)) return json({ error: "Запрос с другого сайта запрещён." }, 403);
  try {
    const user = await getCurrentUser();
    if (!user || user.provider === "ANONYMOUS") return json({ error: "Войдите в аккаунт." }, 401);
    return await action(user.id);
  } catch {
    return json({ error: "Планировщик временно недоступен. Попробуйте ещё раз." }, 503);
  }
}

export async function GET(request: Request) {
  return withAccount(request, async userId => {
    const rows = await prisma.planningTool.findMany({
      where: { userId },
      select: { tool: true, values: true, revision: true },
    });
    const plans = Object.fromEntries(rows.map(({ tool, values, revision }) => [tool, { values, revision }]));
    return json({ plans, owner: userId });
  });
}

export async function PUT(request: Request) {
  return withAccount(request, async userId => {
    const input = parsePlan(await readCrewJson(request));
    if (!input) return json({ error: "Проверьте данные планировщика." }, 400);
    if (input.owner !== userId) return json({ error: "Аккаунт изменился. Обновите страницу." }, 403);

    const { tool, values, revision } = input;
    // Revision zero means no row. A reset keeps the row so stale tabs cannot recreate it.
    const result = revision === 0
      ? await prisma.planningTool.createMany({ data: [{ userId, tool, values }], skipDuplicates: true })
      : await prisma.planningTool.updateMany({
          where: { userId, tool, revision },
          data: { values, revision: { increment: 1 } },
        });
    if (!result.count) return json({ error: "План уже изменился. Обновите его и повторите.", code: "CONFLICT" }, 409);
    return json({ revision: revision + 1, values });
  });
}
