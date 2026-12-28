import { issueCode, requestSchema, validCodeRequest } from "@/lib/auth/login-code";
import { mailRetryAfter } from "@/lib/auth/password-limit";
import { postboxCredentials } from "@/features/notifications/server/postbox";

function limited(seconds: number) {
  const error = seconds < 0 ? "Отправка кодов временно недоступна. Войдите через Яндекс или с паролем."
    : seconds <= 60 ? "Подождите немного перед повторной отправкой." : "Слишком много запросов. Попробуйте позже.";
  return Response.json({ error }, { status: 429, headers: seconds > 0 ? { "Retry-After": String(seconds) } : {} });
}

export async function POST(request: Request) {
  const parsed = validCodeRequest(request) && requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed || !parsed.success) return Response.json({ error: "Проверьте адрес почты." }, { status: 400 });
  const { identity } = parsed.data;
  const retry = mailRetryAfter(request);
  if (retry) return limited(retry);
  const credentials = await postboxCredentials();
  if (credentials) {
    const result = await issueCode(identity, credentials);
    if (result.retry) return limited(result.retry);
    if (result.challenge) return Response.json({ challenge: result.challenge }, { headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ error: "Не удалось отправить код. Попробуйте позже или войдите другим способом." }, { status: 503 });
}
