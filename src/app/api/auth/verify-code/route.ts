import { postboxCredentials } from "@/features/notifications/server/postbox";
import { redeemCode, validCodeRequest, verificationSchema } from "@/lib/auth/login-code";
import { clearAdminSessionCookie } from "@/lib/auth/admin-session";
import { getCurrentUser, setSessionCookie } from "@/lib/auth/session";

export async function POST(request: Request) {
  const parsed = validCodeRequest(request) && verificationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed || !parsed.success) return Response.json({ error: "Проверьте код и подтверждение." }, { status: 400 });
  if (!await postboxCredentials()) return Response.json({ error: "Вход по коду недоступен." }, { status: 503 });
  const current = await getCurrentUser();
  if (current && current.provider !== "ANONYMOUS") {
    return Response.json({ error: "Вы уже вошли. Откройте кабинет или выйдите из аккаунта." }, { status: 409 });
  }
  const result = await redeemCode(parsed.data, current?.id).catch(error => {
    if (error?.code === "P2002") return null;
    throw error;
  });
  if (!result) return Response.json({ error: "Код неверный или истёк. Проверьте последнее письмо или запросите новый код." }, { status: 401 });
  if (result.conflict) return Response.json({ error: result.yandex
    ? "Для этого адреса выберите «Продолжить с Яндекс ID»."
    : "Войдите прежним способом или укажите другую почту." }, { status: 409 });
  const headers = { "Cache-Control": "no-store" };
  if (result.ticket) return Response.json({ ticket: result.ticket }, { headers });
  if (!result.userId) return Response.json({ error: "Не удалось открыть кабинет." }, { status: 409 });
  const response = Response.json({ redirectTo: "/dashboard" }, { headers });
  clearAdminSessionCookie(response);
  setSessionCookie(response, result.userId);
  return response;
}
