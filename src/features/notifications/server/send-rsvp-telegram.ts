import type { Guest, User, WeddingSite } from "@prisma/client";

import { couplesEnabled, telegram } from "@/features/notifications/server/telegram-bot";
import { getSystemSettingValue } from "@/lib/system-settings";

type TelegramWeddingSite = Pick<WeddingSite, "telegramAlerts"> & {
  user: Pick<User, "telegramChatId">;
};

export async function sendRsvpTelegramNotification(
  site: TelegramWeddingSite,
  guest: Pick<Guest, "status">,
) {
  const chatId = site.user.telegramChatId;
  if (!site.telegramAlerts || !chatId || guest.status === "PENDING") return;
  const botToken = await getSystemSettingValue("TELEGRAM_BOT_TOKEN");
  if (!botToken || !await couplesEnabled() || await getSystemSettingValue("TELEGRAM_ALERTS_PAUSED") === "yes") return;

  // The actual RSVP stays in the organizer's dashboard.
  const text = "Получен ответ на приглашение. Откройте список гостей в «Пара зовёт».";
  try {
    await telegram(botToken, "sendMessage", { chat_id:chatId, text });
    return "ok" as const;
  } catch {
    console.warn("Не удалось отправить уведомление RSVP в Telegram.");
    return "error" as const;
  }
}
