import { NextResponse } from "next/server";
import { z } from "zod";

import { parseLoginIdentity } from "@/lib/auth/identity";
import { attachBrowserProjects } from "@/lib/auth/attach-projects";
import { hashLoginCode } from "@/lib/auth/login-code";
import { clearAdminSessionCookie } from "@/lib/auth/admin-session";
import { getRequestSession, setSessionCookie } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const verifyCodeSchema = z.object({
  identity: z.string().trim().min(3).max(200),
  code: z.string().trim().regex(/^\d{6}$/),
});

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || !request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Неверный формат запроса." }, { status: 400 });
  }
  const parsed = verifyCodeSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Введите почту или телефон и шестизначный код." },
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

  const codeHash = hashLoginCode(identity.value, parsed.data.code);
  const identityKey = identity.kind === "email" ? { email: identity.value } : { phone: identity.value };
  const user = await prisma.$transaction(async (tx) => {
    const account = await tx.user.findFirst({
      where: { ...identityKey, provider: { not: "ANONYMOUS" }, role: "USER", passwordHash: null },
      select: { id: true },
    });
    if (!account) return null;
    const consumed = await tx.loginCode.deleteMany({
      where: { ...identityKey, codeHash, expiresAt: { gt: new Date() } },
    });
    if (!consumed.count) return null;
    if (identity.kind === "email") {
      await tx.user.update({ where: { id: account.id }, data: { emailVerified: new Date() } });
    }
    return account;
  });
  if (!user) {
    return NextResponse.json({ error: "Код неверный или уже истёк." }, { status: 401 });
  }

  await attachBrowserProjects(getRequestSession(request)?.userId, user.id);
  const response = NextResponse.json({
    displayValue: identity.displayValue,
    role: "USER",
    redirectTo: "/dashboard",
  });
  setSessionCookie(response, user.id);
  clearAdminSessionCookie(response);
  return response;
}
