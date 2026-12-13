import { NextResponse } from "next/server";

import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
} from "@/lib/auth/admin-session";
import { attachBrowserProjects } from "@/lib/auth/attach-projects";
import { getRequestSession, setSessionCookie } from "@/lib/auth/session";
import { hashTelegramLoginToken } from "@/lib/auth/telegram-login-ticket";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") ?? "";

  if (!token) {
    return NextResponse.json({ error: "Токен входа не найден." }, { status: 400 });
  }

  const ticket = await prisma.telegramLoginTicket.findUnique({
    where: { tokenHash: hashTelegramLoginToken(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          provider: true,
        },
      },
    },
  });

  if (!ticket) {
    return NextResponse.json({ status: "EXPIRED" }, { status: 404 });
  }

  if (ticket.expiresAt <= new Date() || ticket.status === "EXPIRED" || ticket.status === "USED" ||
      ticket.user?.provider === "ANONYMOUS") {
    return NextResponse.json({ status: "EXPIRED" }, { status: 410 });
  }
  if (ticket.status === "UNLINKED") {
    return NextResponse.json({
      status: "EXPIRED", error: "Этот Telegram не связан с существующим аккаунтом. Вы можете создать приглашение без входа.",
    }, { status: 410 });
  }
  if (ticket.status !== "CONFIRMED" || !ticket.user) {
    return NextResponse.json({ status: "PENDING" }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const consumed = await prisma.telegramLoginTicket.updateMany({
    where: { id: ticket.id, status: "CONFIRMED", expiresAt: { gt: new Date() } },
    data: { status: "USED" },
  });
  if (!consumed.count) return NextResponse.json({ status: "EXPIRED" }, { status: 410 });
  await attachBrowserProjects(getRequestSession(request)?.userId, ticket.user.id);
  const isAdmin = ticket.user.role === "ADMIN";
  const response = NextResponse.json({
    status: "CONFIRMED",
    redirectTo: isAdmin ? "/admin/dashboard" : "/dashboard",
  });

  setSessionCookie(response, ticket.user.id);

  if (isAdmin) {
    setAdminSessionCookie(response, {
      id: ticket.user.id,
      email: ticket.user.email ?? "admin@vowly.ru",
    });
  } else {
    clearAdminSessionCookie(response);
  }

  return response;
}
