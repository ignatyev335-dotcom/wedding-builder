import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { after, NextResponse } from "next/server";
import { sendAdminAlert } from "@/features/notifications/server/admin-telegram";
import { z } from "zod";

import { getWeddingBuilderData } from "@/features/constructor/server/get-wedding-builder-data";
import { getCurrentUser, isSiteOwnerOrAdmin } from "@/lib/auth/session";
import { changePublication } from "@/features/wedding/server/publication";

const statusSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  draftVersion: z.iso.datetime().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  const user = await getCurrentUser();

  if (!user || !(await isSiteOwnerOrAdmin(user, siteId))) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }

  const site = await getWeddingBuilderData(siteId);

  if (!site) {
    return NextResponse.json({ error: "Сайт не найден." }, { status: 404 });
  }

  return NextResponse.json(site, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  const user = await getCurrentUser();

  if (!user || !(await isSiteOwnerOrAdmin(user, siteId))) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }

  const parsed = statusSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректный статус." }, { status: 400 });
  }

  const conflict = () => NextResponse.json({
    code: "DRAFT_CONFLICT",
    error: "Черновик изменился. Обновите страницу и проверьте его перед публикацией.",
  }, { status: 409 });

  try {
    const result = await changePublication(siteId, user, parsed.data.status, parsed.data.draftVersion);
    if (result.error === "CONFLICT") return conflict();
    if (result.error === "PREMIUM_REQUIRED") {
      return NextResponse.json({
        code: result.error, error: "Для этого дизайна пока доступен только бесплатный предпросмотр.",
      }, { status: 403 });
    }
    if (result.error === "PHOTO_REQUIRED") {
      return NextResponse.json({
        code: "PHOTO_REQUIRED",
        error: "Для этой обложки нужна ваша фотография. Загрузите снимок или выберите шаблон без обязательного фото.",
      }, { status: 422 });
    }
    if (!result.site) {
      return NextResponse.json({ error: "Проект не найден." }, { status: 404 });
    }
    const { site } = result;
    const event=site.status==="PUBLISHED"
      ? result.opened ? ["open","Открыт доступ гостям"] : ["update","Обновлена публикация"]
      : site.status==="DRAFT" ? ["withdraw","Публикация снята"] : ["close","Отправлено в архив владельцем"];
    after(async()=>{
      await writeAdminAuditLog({targetType:"WeddingSite",targetId:site.id,action:"site."+event[0],description:event[1]});
      if(result.opened)await sendAdminAlert("published").catch(()=>undefined);
    });
    return NextResponse.json({
      ...site,
      publicUrl: site.status === "PUBLISHED"
        ? new URL(`/wedding/${encodeURIComponent(site.slug)}`, request.url).href
        : null,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2034") {
      return conflict();
    }
    await writeAdminAuditLog({targetType:"Failure",targetId:siteId,action:"site.error",description:"Ошибка смены статуса приглашения"});
    return NextResponse.json({
      error: "Не удалось изменить публикацию. Проверьте соединение и попробуйте ещё раз.",
    }, { status: 500 });
  }
}
