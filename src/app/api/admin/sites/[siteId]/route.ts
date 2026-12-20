import { NextResponse } from "next/server";
import { z } from "zod";

import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { deleteWithoutOrders } from "@/features/admin/server/delete-without-orders";
import { changePublication } from "@/features/wedding/server/publication";
import { getCurrentAdmin } from "@/lib/auth/admin-session";

const updateSchema = z.object({ active: z.boolean() });

async function requireAdmin() {
  return getCurrentAdmin();
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректный статус." }, { status: 400 });
  }
  const { siteId } = await params;
  const result = await changePublication(siteId, admin, parsed.data.active ? "DRAFT" : "ARCHIVED");
  if (!result.site) return NextResponse.json({ error: "Проект не найден." }, { status: 404 });
  await writeAdminAuditLog({actor:admin, action:parsed.data.active ? "site.restore" : "site.archive",
    targetType:"WeddingSite", targetId:siteId,
    description:parsed.data.active ? "Приглашение возвращено в черновики" : "Приглашение перенесено в архив"});
  return NextResponse.json({ id: result.site.id, status: result.site.status });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }
  const { siteId } = await params;
  const result = await deleteWithoutOrders({ siteId });
  if (result === "missing") return NextResponse.json({ error: "Проект не найден." }, { status: 404 });
  if (result === "orders") {
    return NextResponse.json({
      code: "ORDER_HISTORY",
      error: "У сайта есть заказы. Его можно отправить в архив, но нельзя удалить.",
    }, { status: 409 });
  }
  await writeAdminAuditLog({actor:admin, action:"site.delete", targetType:"WeddingSite", targetId:siteId, description:"Приглашение удалено"});
  return NextResponse.json({ ok: true });
}
