import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";
import { z } from "zod";

import { passwordRetryAfter } from "@/lib/auth/password-limit";
import { setAdminSessionCookie } from "@/lib/auth/admin-session";

const loginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(200),
});

function secureEquals(value: string, expected: string) {
  const valueBuffer = Buffer.from(value);
  const expectedBuffer = Buffer.from(expected);
  return (
    valueBuffer.length === expectedBuffer.length &&
    timingSafeEqual(valueBuffer, expectedBuffer)
  );
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || !request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Неверный формат запроса." }, { status: 400 });
  }
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  const retry = parsed.success && passwordRetryAfter(request, "admin:" + parsed.data.email);
  if (retry) return NextResponse.json({ error: "Повторите вход через минуту." },
    { status: 429, headers: { "Retry-After": String(retry) } });
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!parsed.success || !adminEmail || !adminPassword ||
      !secureEquals(parsed.data.email, adminEmail) ||
      !secureEquals(parsed.data.password, adminPassword)) {
    return NextResponse.json(
      { error: "Неверный логин или пароль администратора." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({
    ok: true,
    role: "ADMIN",
    redirectTo: "/admin/dashboard",
  });

  await writeAdminAuditLog({actor:{id:"vowly-admin",email:adminEmail},action:"access.login",targetType:"Access",description:"Вход по паролю администратора"});
  setAdminSessionCookie(response, {
    id: "vowly-admin",
    email: adminEmail,
  });

  return response;
}
