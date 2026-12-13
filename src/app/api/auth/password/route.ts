import { NextResponse } from "next/server";
import { z } from "zod";

import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
} from "@/lib/auth/admin-session";
import { parseLoginIdentity } from "@/lib/auth/identity";
import { verifyPassword } from "@/lib/auth/password";
import { attachBrowserProjects } from "@/lib/auth/attach-projects";
import { getRequestSession, setSessionCookie } from "@/lib/auth/session";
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
  if (input && typeof input === "object" && "mode" in input && input.mode === "register") {
    return NextResponse.json({ error: "Новые аккаунты временно недоступны. Создайте приглашение без входа." }, { status: 403 });
  }
  const parsed = passwordSchema.safeParse(input);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Введите почту или телефон и пароль не короче 8 символов." },
      { status: 400 },
    );
  }

  const identity = parseLoginIdentity(parsed.data.identity);

  if (!identity) {
    return NextResponse.json(
      { error: "Введите корректную почту или российский номер телефона." },
      { status: 400 },
    );
  }

  const { password } = parsed.data;
  const adminEmail = (
    process.env.ADMIN_EMAIL ??
    (process.env.NODE_ENV !== "production" ? "admin@vowly.ru" : "")
  )
    .trim()
    .toLowerCase();
  const adminPassword =
    process.env.ADMIN_PASSWORD ?? "";
  const isAdminBootstrap =
    identity.kind === "email" &&
    Boolean(adminEmail && adminPassword) &&
    identity.value === adminEmail &&
    password === adminPassword;

  let user = await prisma.user.findUnique({
    where:
      identity.kind === "email"
        ? { email: identity.value }
        : { phone: identity.value },
  });

  // A configured administrator can still enter the admin area without
  // creating a public account or transferring this browser's guest projects.
  if (!user && isAdminBootstrap) {
    const response = NextResponse.json({ role: "ADMIN", redirectTo: "/admin/dashboard" });
    setAdminSessionCookie(response, { id: "vowly-admin", email: adminEmail });
    return response;
  }

  if (!user || user.provider === "ANONYMOUS"
    || (user.passwordHash ? !(await verifyPassword(password, user.passwordHash)) : !isAdminBootstrap)) {
    return NextResponse.json({ error: "Проверьте логин или пароль." }, { status: 401 });
  }

  if (isAdminBootstrap && user.role !== "ADMIN") {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
    });
  }

  await attachBrowserProjects(getRequestSession(request)?.userId, user.id);

  const isAdmin = user.role === "ADMIN" || isAdminBootstrap;
  const redirectTo = isAdmin ? "/admin/dashboard" : "/dashboard";
  const response = NextResponse.json({
    role: isAdmin ? "ADMIN" : user.role,
    redirectTo,
  });

  setSessionCookie(response, user.id);

  if (isAdmin) {
    setAdminSessionCookie(response, {
      id: user.id,
      email: user.email ?? adminEmail,
    });
  } else {
    clearAdminSessionCookie(response);
  }

  return response;
}
