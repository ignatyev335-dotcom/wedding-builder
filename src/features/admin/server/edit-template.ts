import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { command, saveWorkshop, validVariant } from "@/features/admin/server/template-layout";

const headers = { "Cache-Control": "private, no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers });

export async function editTemplate(request:Request, slug:string) {
  const actor = await getCurrentAdmin();
  if (!actor || request.headers.get("sec-fetch-site") === "cross-site") return fail("Нужен вход в админку.", 403);
  const theme = selectableEditorialThemes.find(t=>t.slug===slug);
  if (!theme) return fail("Шаблон не найден.",404);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail("Ожидается JSON.", 415);
  const body = await request.text();
  if (body.length > 128000) return fail("Слишком большой макет.", 413);
  let input;
  try { input = command.parse(JSON.parse(body)); }
  catch { return fail(body.includes('"demo"') ? "Проверьте заполнение полей демо, дату и время." : "Проверьте параметры слоёв.", 400); }
  if (!validVariant(slug,input)) return fail("Такой обложки у шаблона нет.",400);
  const state = await saveWorkshop(input,actor.id,slug);
  if (!state) return fail("В другой вкладке уже есть изменения. Обновите страницу для загрузки новой версии.", 409);
  await writeAdminAuditLog({
    actor, action: "template." + input.action, targetType: "Template", targetId: slug,
    description: (input.action.startsWith("publish") ? "Публикация" : "Сохранение")
      + ("demo" in input ? " демо" : " макета") + " «" + theme.name + "»",
  });
  return Response.json(state, { headers });
}
