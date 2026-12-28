import { NextResponse } from "next/server";

import { parseTelegramAlertToken } from "@/lib/auth/telegram-login-ticket";
import { acceptAdminLink } from "@/features/notifications/server/admin-telegram";
import { couplesEnabled, telegram } from "@/features/notifications/server/telegram-bot";
import { prisma } from "@/lib/prisma";
import { getSystemSettingValue } from "@/lib/system-settings";

type TelegramUpdate = {
  message?: {
    text?: string;
    chat?: { type?: string; id?: number };
    from?: { id?: number };
  };
};

export async function POST(request: Request) {
  const webhookSecret = await getSystemSettingValue("TELEGRAM_WEBHOOK_SECRET");
  if (
    !webhookSecret ||
    request.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret
  ) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const update = (await request.json()) as TelegramUpdate;
  const message = update.message;
  const chatId = message?.chat?.id;
  const telegramId = message?.from?.id;

  if (!chatId || chatId < 1 || !Number.isSafeInteger(chatId) || chatId !== telegramId ||
    message?.chat?.type !== "private" || typeof message.text !== "string") {
    return NextResponse.json({ ok: true });
  }

  const service = message.text.match(/^\/start\s+(admin_[A-Za-z0-9_-]{32})$/)?.[1];
  if (service) {
    if (await getSystemSettingValue("TELEGRAM_ALERTS_PAUSED") !== "yes" &&
        await acceptAdminLink(service, String(chatId))) {
      await sendTelegramMessage(String(chatId), "Служебные уведомления подключены. Отключить их можно в админке «Пара зовёт».");
    }
    return NextResponse.json({ok:true});
  }

  const payload = message?.text?.match(/^\/start\s+(site_[A-Za-z0-9_-]+)$/)?.[1];
  const alert = payload && parseTelegramAlertToken(payload);
  if (!alert) return NextResponse.json({ ok: true });

  if (!await couplesEnabled() || await getSystemSettingValue("TELEGRAM_ALERTS_PAUSED") === "yes") return NextResponse.json({ ok: true });
  const connected = await prisma.$transaction(async (tx) => {
    const ticket = await tx.telegramLoginTicket.findUnique({
      where: { tokenHash: alert.tokenHash },
      select: { id: true, status: true, userId: true, name: true, expiresAt: true },
    });
    if (!ticket?.userId || !ticket.name || ticket.status !== "ALERT_PENDING" || ticket.expiresAt <= new Date()) return false;
    const site = await tx.weddingSite.findFirst({
      where: { id: ticket.name, userId: ticket.userId },
      select: { user: { select: { telegramChatId: true } } },
    });
    // The destination is shared by this owner's projects. A second chat must
    // never silently redirect their notifications, or become a sign-in method.
    if (!site || (site.user.telegramChatId && site.user.telegramChatId !== String(chatId))) return false;
    const consumed = await tx.telegramLoginTicket.deleteMany({
      where: { id: ticket.id, status: "ALERT_PENDING", expiresAt: { gt: new Date() } },
    });
    if (!consumed.count) return false;
    const bound = await tx.user.updateMany({
      where: {
        id: ticket.userId,
        OR: [{ telegramChatId: null }, { telegramChatId: String(chatId) }],
      },
      data: { telegramChatId: String(chatId) },
    });
    if (!bound.count) return false;
    const enabled = await tx.weddingSite.updateMany({
      where: { id: ticket.name, userId: ticket.userId }, data: { telegramAlerts: true },
    });
    return enabled.count === 1;
  }).catch((error: unknown) => {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return false;
    throw error;
  });
  if (!connected) {
    await sendTelegramMessage(String(chatId), "Ссылка истекла или уже привязан другой чат. Откройте раздел «Публикация» и повторите подключение из своего аккаунта.");
    return NextResponse.json({ ok: true });
  }

  await sendTelegramMessage(
    String(chatId),
    "Готово! Пара зовёт будет присылать сюда новые ответы гостей.",
  );

  return NextResponse.json({ ok: true });
}

async function sendTelegramMessage(chatId: string, text: string) {
  const botToken = await getSystemSettingValue("TELEGRAM_BOT_TOKEN");
  if (!botToken) return;

  await telegram(botToken, "sendMessage", { chat_id:chatId, text }).catch(() => undefined);
}
