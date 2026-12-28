import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import {
  createTelegramAlertToken, normalizeTelegramBotUsername, parseTelegramAlertToken,
} from "@/lib/auth/telegram-login-ticket";
import { prisma } from "@/lib/prisma";
import { activeBot } from "@/features/notifications/server/telegram-bot";

type TelegramRouteProps = {
  params: Promise<{ siteId: string }>;
};

const headers = { "Cache-Control": "private, no-store" };
const denied = () => NextResponse.json({ error: "Недостаточно прав." }, { status: 403, headers });

async function ownSite(siteId: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  return prisma.weddingSite.findFirst({
    where: { id: siteId, userId: user.id },
    select: { id: true, userId: true, telegramAlerts: true, user: { select: { telegramChatId: true } } },
  });
}

export async function GET(_request: Request, { params }: TelegramRouteProps) {
  const site = await ownSite((await params).siteId);
  if (!site) return denied();
  return NextResponse.json({ connected: Boolean(site.telegramAlerts && site.user.telegramChatId) }, { headers });
}

export async function POST(request: Request, { params }: TelegramRouteProps) {
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return denied();
  }
  const site = await ownSite((await params).siteId);
  if (!site) return denied();
  const bot = normalizeTelegramBotUsername(await activeBot());
  const token = createTelegramAlertToken();
  const ticket = token && parseTelegramAlertToken(token);
  if (!ticket || !/^[a-zA-Z0-9_]{5,32}$/.test(bot)) {
    return NextResponse.json({ error: "Бот пока недоступен." }, { status: 503, headers });
  }
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await prisma.$transaction([
    prisma.telegramLoginTicket.deleteMany({
      where: { status: "ALERT_PENDING", OR: [{ expiresAt: { lte: new Date() } }, {userId:site.userId, name:site.id}] },
    }),
    prisma.telegramLoginTicket.create({
      data: { tokenHash: ticket.tokenHash, userId: site.userId, name: site.id, status: "ALERT_PENDING", expiresAt },
    }),
  ]);

  return NextResponse.json({ botUrl: "https://t.me/" + bot + "?start=" + token }, { headers });
}

export async function DELETE(request: Request, { params }: TelegramRouteProps) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return denied();
  const site = await ownSite((await params).siteId);
  if (!site) return denied();
  await prisma.$transaction([
    prisma.telegramLoginTicket.deleteMany({
      where: { userId:site.userId, status:"ALERT_PENDING", OR:[{name:site.id},{name:null}] },
    }),
    prisma.weddingSite.update({ where: { id:site.id, userId:site.userId }, data: { telegramAlerts:false } }),
  ]);
  return NextResponse.json({ connected:false }, {headers});
}
