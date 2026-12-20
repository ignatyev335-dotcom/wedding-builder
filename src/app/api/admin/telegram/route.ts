import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { configureBot, telegramStatus } from "@/features/admin/server/telegram";

const input = z.object({
  action: z.enum(["connect","check","pause","resume"]),
  token: z.string().trim().max(120).optional(),
}).strict();
const errors: Record<string,string> = {
  token: "Проверьте токен в BotFather. Telegram не принял его.",
  domain: "На сервере не указан HTTPS-адрес сайта.",
  occupied: "Бот уже подключён к другому адресу. Создайте отдельного бота для сайта.",
  different: "Уже привязан другой бот. Обновить можно только токен этого же бота.",
  hook: "Приём команд не настроен. Подключите бота повторно.",
  api: "Telegram отклонил запрос. Повторите проверку позже.",
};
export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error:"Доступ запрещён." },{status:403});
  }
  const parsed = input.safeParse(await request.json().catch(()=>null));
  if (!parsed.success || (parsed.data.action === "connect") !== Boolean(parsed.data.token)) {
    return Response.json({ error:"Проверьте параметры." }, {status:400});
  }
  try {
    const message = await configureBot(parsed.data.action, parsed.data.token || "", admin);
    return Response.json({ message, state:await telegramStatus() }, {headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    // Network exceptions can contain the bot URL. Never return or log them.
    const reason = error instanceof Error ? error.message : "";
    const message = Object.hasOwn(errors,reason) ? errors[reason] :
      reason === "fetch failed" || (error instanceof Error && error.name === "TimeoutError")
      ? "Сервер не смог связаться с Telegram. Проверьте доступ к api.telegram.org с хостинга."
      : "Не удалось завершить настройку. Проверьте состояние подключения.";
    return Response.json({error:message},{status:502});
  }
}
