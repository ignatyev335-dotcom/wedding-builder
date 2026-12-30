import { isCrewRequest } from "@/features/crew/server/access";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

function reply(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff" },
  });
}

// The Android client uses the same session as the studio. Even administrators
// see only their own weddings here. Publication and guest access stay separate.
export async function GET(request: Request) {
  if (!isCrewRequest(request)) return reply({ error: "Запрос с другого сайта запрещён." }, 403);
  try {
    const user = await getCurrentUser();
    if (!user) return reply({ error: "Нет активного сеанса." }, 401);
    const sites = await prisma.weddingSite.findMany({
      where: { userId: user.id },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: {
        id: true, status: true,
        data: { select: { partnerOneName: true, partnerTwoName: true, weddingDate: true } },
      },
    });
    const projects = sites.map(({ id, status, data }) => ({
      id, status,
      names: [data?.partnerOneName, data?.partnerTwoName].filter(Boolean).join(" и ") || "Приглашение",
      date: data?.weddingDate.toISOString().slice(0, 10) ?? null,
    }));
    return reply({ owner: user.id, anonymous: user.provider === "ANONYMOUS", projects });
  } catch {
    return reply({ error: "Кабинет временно недоступен." }, 503);
  }
}
