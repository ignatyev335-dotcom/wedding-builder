import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { encryptSetting } from "@/lib/system-settings";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { postboxKey, postboxSchema, postboxTransport } from "@/features/notifications/server/postbox";

export async function POST(request: Request) {
  const actor = await getCurrentAdmin();
  if (!actor || request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return Response.json({ error: "Доступ запрещён." }, { status: 403 });
  }
  const input = postboxSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Проверьте идентификатор и секрет ключа." }, { status: 400 });
  try {
    await postboxTransport(input.data).verify();
  } catch {
    return Response.json({ error: "Нет подключения к Postbox. Проверьте ключ и права отправителя." }, { status: 422 });
  }
  const data = {
    value: encryptSetting(JSON.stringify(input.data)), isSecret: true,
    label: "Яндекс Postbox", category: "MAIL", updatedById: actor.id,
  };
  await prisma.systemSetting.upsert({
    where: { key: postboxKey }, create: { key: postboxKey, ...data }, update: data, select: { id: true },
  });
  await writeAdminAuditLog({ actor, action: "postbox.connect", targetType: "Postbox",
    description: "Проверено SMTP-подключение для входа по почте" });
  return Response.json({ connected: true });
}
