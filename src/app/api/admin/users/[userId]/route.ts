import { NextResponse } from "next/server";

import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { deleteWithoutOrders } from "@/features/admin/server/delete-without-orders";
import { getCurrentAdmin } from "@/lib/auth/admin-session";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Доступ запрещен." }, { status: 403 });
  }

  try {
    const { userId } = await params;
    const result = await deleteWithoutOrders({ userId });
    if (result === "missing") return NextResponse.json({ error: "Пользователь не найден." }, { status: 404 });
    if (result === "protected") {
      return NextResponse.json({
        code: "PROTECTED_ACCOUNT",
        error: "Учётные записи администраторов нельзя удалить из списка клиентов.",
      }, { status: 403 });
    }
    if (result === "orders") {
      return NextResponse.json({
        code: "ORDER_HISTORY",
        error: "У пользователя или его сайтов есть заказы. Удаление отменено, история заказов сохранена.",
      }, { status: 409 });
    }

    await writeAdminAuditLog({
      actor: admin,
      action: "user.delete",
      targetType: "User",
      targetId: userId,
      description: "Удален пользователь",
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("User delete failed", error);
    return NextResponse.json(
      { error: "Не удалось удалить пользователя." },
      { status: 500 },
    );
  }
}
