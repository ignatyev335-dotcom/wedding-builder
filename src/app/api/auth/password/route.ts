import { NextResponse } from "next/server";
import { postboxCredentials } from "@/features/notifications/server/postbox";
import { z } from "zod";

import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
} from "@/lib/auth/admin-session";
import { registrationSchema, registerAccount } from "@/lib/auth/account";
import { passwordRetryAfter } from "@/lib/auth/password-limit";
import { parseLoginIdentity } from "@/lib/auth/identity";
import { verifyPassword } from "@/lib/auth/password";
import { attachBrowserProjects } from "@/lib/auth/attach-projects";
import { getCurrentUser, getRequestSession, setSessionCookie } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const passwordSchema = z.object({
  identity: z.string().trim().min(3).max(200),
  password: z.string().min(8).max(200),
  mode: z.literal("login").default("login"),
});

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || !request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Неверный формат запроса." }, { status: 400 });
  }
  const input: unknown = await request.json().catch(() => null);
  const registering = input && typeof input === "object" && "mode" in input && input.mode === "register";
  const parsed = registering ? registrationSchema.safeParse(input) : passwordSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json({ error: registering
      ? "Укажите почту, пароль от 8 символов и подтвердите согласие."
      : "Введите почту или телефон и пароль от 8 символов." }, { status: 400 });
  }
  const identity = parseLoginIdentity(parsed.data.identity);
  if (!identity) return NextResponse.json({ error: "Проверьте почту или телефон." }, { status: 400 });
  const retry = passwordRetryAfter(request, identity.value);
  if (retry) return NextResponse.json({ error: "Слишком много попыток. Попробуйте через минуту." },
    { status: 429, headers: { "Retry-After": String(retry) } });

  if (parsed.data.mode === "register") {
    if (await postboxCredentials()) {
      return NextResponse.json({ error: "Для регистрации подтвердите почту кодом. Обновите страницу входа." }, { status: 409 });
    }
    const current = await getCurrentUser();
    if (current && current.provider !== "ANONYMOUS") {
      return NextResponse.json({ error: "Вы уже вошли. Для создания другого аккаунта сначала выйдите." }, { status: 409 });
    }
    const user = await registerAccount(prisma, parsed.data, current?.id).catch(error => {
      if (error?.code === "P2002") return null;
      throw error;
    });
    if (!user) return NextResponse.json(
      { error: "Нельзя создать аккаунт с этой почтой. Попробуйте войти или укажите другую почту." }, { status: 409 },
    );
    const response = NextResponse.json({ role: "USER", redirectTo: "/dashboard" }, { status: 201 });
    clearAdminSessionCookie(response);
    setSessionCookie(response, user.id);
    return response;
  }

  const user = await prisma.user.findUnique({
    where: identity.kind === "email" ? { email: identity.value } : { phone: identity.value },
    select: { id: true, role: true, email: true, passwordHash: true, provider: true },
  });
  if (!user?.passwordHash || user.provider === "ANONYMOUS" || !await verifyPassword(parsed.data.password, user.passwordHash)) {
    return NextResponse.json({ error: "Проверьте логин или пароль." }, { status: 401 });
  }
  const isAdmin = user.role === "ADMIN";
  if (!isAdmin) await attachBrowserProjects(getRequestSession(request)?.userId, user.id);
  const response = NextResponse.json({
    role: user.role, redirectTo: isAdmin ? "/admin/dashboard" : "/dashboard",
  });
  if (isAdmin) setAdminSessionCookie(response, { id: user.id, email: user.email ?? identity.value });
  else {
    clearAdminSessionCookie(response);
    setSessionCookie(response, user.id);
  }
  return response;
}
