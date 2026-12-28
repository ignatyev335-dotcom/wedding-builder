import { after } from "next/server";
import { validCodeRequest } from "@/lib/auth/login-code";
import { supportRetryAfter } from "@/lib/auth/password-limit";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { topics, sendSupport, supportSchema } from "@/features/notifications/server/support";
import { sendAdminAlert } from "@/features/notifications/server/admin-telegram";

const limit = 16_384;
const fail = (status: number, error: string) => Response.json({ error }, { status });
const oversized = () => fail(413, "Сократите сообщение до 2 000 символов.");

export async function POST(request: Request) {
  if (!validCodeRequest(request) || !request.body) return fail(400, "Проверьте форму.");
  if (Number(request.headers.get("content-length")) > limit) return oversized();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((size += value.length) > limit) {
        await reader.cancel();
        return oversized();
      }
      chunks.push(value);
    }
    const input = supportSchema.safeParse(JSON.parse(Buffer.concat(chunks).toString()));
    if (!input.success) return fail(400, "Проверьте почту, текст и согласие на обработку данных.");
    if (supportRetryAfter(request)) return fail(429, "Слишком много обращений. Попробуйте через час.");
    const result = await sendSupport(input.data);
    if (result === "wait") return fail(429, "Можно написать раз в минуту, до трёх раз в сутки.");
    if (result === "full") return fail(429, "Лимит писем исчерпан. Обращение не отправлено.");
    await writeAdminAuditLog({targetType:"Support",targetId:result.receipt,action:"support.new",
      description:topics[input.data.topic]});
    after(async () => { await sendAdminAlert("support").catch(() => undefined); });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof SyntaxError) return fail(400, "Проверьте форму.");
    await writeAdminAuditLog({targetType:"Failure",action:"postbox.support",description:"Не удалось обработать обращение в поддержку"});
    return fail(503, "Не удалось отправить обращение. Повторите попытку позже.");
  }
}
