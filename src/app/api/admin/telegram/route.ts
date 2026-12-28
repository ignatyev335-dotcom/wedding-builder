import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { createAdminLink, removeAdminChat, sendAdminAlert } from "@/features/notifications/server/admin-telegram";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { saveMuted, configureBot, telegramStatus } from "@/features/admin/server/telegram";

const input = z.object({
  action: z.enum(["connect","check","pause","resume","link","unlink","test","enableCouples","disableCouples","notifications"]),
  muted:z.array(z.enum(["draft","published","support","failure"])).max(4).optional(),
  token: z.string().trim().max(120).optional(),
}).strict();
const errors: Record<string,string> = {
  token: "Проверьте токен в BotFather. Telegram не принял его.",
  domain: "На сервере не указан HTTPS-адрес сайта.",
  occupied: "Бот уже подключён к другому адресу. Создайте отдельного бота для сайта.",
  different: "Уже привязан другой бот. Обновить можно только токен этого же бота.",
  hook: "Приём команд не настроен. Подключите бота повторно.",
  linked: "Чат уже подключён. Чтобы выбрать другой, сначала отключите этот.",
  test: "Не удалось доставить сообщение. Проверьте связь и убедитесь, что бот не заблокирован.",
  api: "Telegram отклонил запрос. Повторите проверку позже.",
};
const headers = { "Cache-Control":"private, no-store" };
export async function GET() {
  if (!await getCurrentAdmin()) return Response.json({error:"Доступ запрещён."},{status:403,headers});
  return Response.json({state:await telegramStatus()},{headers});
}

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error:"Доступ запрещён." },{status:403});
  }
  const parsed = input.safeParse(await request.json().catch(()=>null));
  if (!parsed.success || (parsed.data.action==="notifications") !== Boolean(parsed.data.muted) || (parsed.data.action === "connect") !== Boolean(parsed.data.token)) {
    return Response.json({ error:"Проверьте параметры." }, {status:400});
  }
  try {
    const {action,token} = parsed.data;
    let message: string;
    if (action === "notifications") {
      await saveMuted([...new Set(parsed.data.muted)],admin);
      message="Настройки служебного чата сохранены.";
    } else if (action === "link") {
      const botUrl = await createAdminLink(admin.id);
      return Response.json({botUrl},{headers});
    } else if (action === "unlink") {
      await removeAdminChat();
      message = "Служебные уведомления отключены. Настройки пар сохранены.";
      await writeAdminAuditLog({actor:admin,action:"telegram.unlink",targetType:"Telegram",description:message});
    } else if (action === "test") {
      if (!await sendAdminAlert("test")) throw new Error("test");
      message = "Telegram принял проверочное сообщение.";
    } else {
      message = await configureBot(action, token || "", admin);
    }
    return Response.json({ message, state:await telegramStatus() }, {headers});
  } catch (error) {
    // Network exceptions can contain the bot URL. Never return or log them.
    const reason = error instanceof Error ? error.message : "";
    const message = Object.hasOwn(errors,reason) ? errors[reason] :
      reason === "fetch failed" || (error instanceof Error && error.name === "TimeoutError")
      ? "Сервер не смог связаться с Telegram. Проверьте доступ к api.telegram.org с хостинга."
      : "Не удалось завершить настройку. Проверьте состояние подключения.";
    await writeAdminAuditLog({actor:admin,action:"telegram.error",targetType:"Failure",description:message});
    return Response.json({error:message},{status:502});
  }
}
