import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { command, saveWorkshop } from "@/features/admin/server/template-layout";

const headers = { "Cache-Control": "private, no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers });

export async function PATCH(request: Request) {
  const actor = await getCurrentAdmin();
  if (!actor || request.headers.get("sec-fetch-site") === "cross-site") return fail("Нужен вход в админку.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail("Ожидается JSON.", 415);
  const body = await request.text();
  if (body.length > 24000) return fail("Слишком большой макет.", 413);
  let input;
  try { input = command.parse(JSON.parse(body)); }
  catch { return fail("Проверьте параметры слоёв.", 400); }
  const state = await saveWorkshop(input, actor.id);
  if (!state) return fail("В другой вкладке уже есть изменения. Обновите страницу для загрузки новой версии.", 409);
  await writeAdminAuditLog({
    actor, action: "template." + input.action, targetType: "Template", targetId: "eshche-kadr",
    description: input.action === "save" ? "Сохранён черновик обложки «Ещё кадр»"
      : "Опубликована обложка «Ещё кадр» №" + state.releases[0].number,
  });
  return Response.json(state, { headers });
}
