import type { Guest, User, WeddingSite } from "@prisma/client";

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
  if (!botToken) return;

  // The actual RSVP stays in the organizer's dashboard.
  const text = "Получен ответ на приглашение. Откройте список гостей в «Пара зовёт».";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  try {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: controller.signal,
    });
    if (!response.ok) console.warn("Telegram не принял уведомление RSVP:", response.status);
  } catch {
    // Transport errors can include the bot URL. Do not log request details.
    console.warn("Не удалось доставить уведомление RSVP в Telegram.");
  } finally {
    clearTimeout(timeout);
  }
}
