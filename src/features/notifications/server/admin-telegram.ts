import { randomBytes } from "node:crypto";
import { hashTelegramLoginToken, normalizeTelegramBotUsername } from "@/lib/auth/telegram-login-ticket";
import { decryptSetting, encryptSetting, getSystemSettingValue } from "@/lib/system-settings";
import { prisma } from "@/lib/prisma";
import { activeBot, telegram } from "@/features/notifications/server/telegram-bot";

const pending = "TELEGRAM_ADMIN_PENDING";
const destination = "TELEGRAM_ADMIN_CHAT";
export const adminResult = "TELEGRAM_ADMIN_RESULT";
const lifetime = 10 * 60 * 1000;

export const mutedKey="TELEGRAM_ADMIN_MUTED";
export async function mutedEvents(){
  const setting=await prisma.systemSetting.findUnique({where:{key:mutedKey},select:{value:true}});
  return setting?.value.split(",").filter(v=>["draft","published","support","failure"].includes(v)) ?? [];
}

const messages = {
  support: "Пара зовёт · Новое обращение в поддержку. Проверьте почту администратора.",
  draft: "Пара зовёт · Создан новый черновик приглашения.",
  published: "Пара зовёт · Опубликовано приглашение. Откройте раздел «Приглашения» в админке.",
  failure: "Пара зовёт · Не удалось доставить уведомление паре. Ответ гостя сохранён на сайте.",
  test: "Пара зовёт · Проверка связи. Уведомления администратора работают.",
};

// This installation has one service inbox. Never reuse an owner's Telegram login or RSVP chat.
export async function createAdminLink(adminId: string) {
  const name = normalizeTelegramBotUsername(await activeBot("service"));
  if (!/^\w{5,32}$/.test(name)) throw new Error("hook");
  if (await adminChatConnected()) throw new Error("linked");
  const token = "admin_" + randomBytes(24).toString("base64url");
  const data = { value:hashTelegramLoginToken("service:" + token), updatedById:adminId, isSecret:true };
  await prisma.systemSetting.upsert({
    where:{key:pending}, update:data,
    create:{ key:pending, label:"Привязка служебного чата", category:"TELEGRAM", ...data },
  });
  return "https://t.me/" + name + "?start=" + token;
}

export async function removeAdminChat() {
  await prisma.systemSetting.deleteMany({where:{key:{in:[pending,destination,adminResult]}}});
}

async function stillAdmin(id: string | null) {
  if (!id) return false;
  if (id === "vowly-admin") return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_EMAIL);
  const account = await prisma.user.findUnique({
    where:{id}, select:{role:true, provider:true, accounts:{where:{
      id:process.env.ADMIN_YANDEX_LINK_ID || "none", provider:"yandex",
    },select:{id:true}}},
  });
  return account?.role === "ADMIN" || (account?.provider === "YANDEX" &&
    Boolean(process.env.ADMIN_YANDEX_LINK_ID) && account.accounts.length === 1);
}

export async function acceptAdminLink(token: string, chatId: string) {
  const value = hashTelegramLoginToken("service:" + token);
  const ticket = await prisma.systemSetting.findUnique({where:{key:pending}});
  if (!ticket || ticket.value !== value || !await stillAdmin(ticket.updatedById)) return false;
  return prisma.$transaction(async tx => {
    const used = await tx.systemSetting.deleteMany({where:{
      key:pending, value, updatedAt:{gt:new Date(Date.now() - lifetime)},
    }});
    if (!used.count) return false;
    const data = { updatedById:ticket.updatedById, value:encryptSetting(chatId), isSecret:true };
    await tx.systemSetting.upsert({
      where:{key:destination}, update:data,
      create:{key:destination, label:"Служебный чат", category:"TELEGRAM", ...data},
    });
    return true;
  });
}

export async function adminChatConnected() {
  const chat = await prisma.systemSetting.findUnique({where:{key:destination},select:{updatedById:true}});
  return Boolean(chat && await stillAdmin(chat.updatedById));
}

export async function sendAdminAlert(event: keyof typeof messages) {
  const chat = await prisma.systemSetting.findUnique({where:{key:destination}});
  if (!chat || !await stillAdmin(chat.updatedById)) return false;
  if(event!=="test" && (await mutedEvents()).includes(event))return false;
  const token = await getSystemSettingValue("TELEGRAM_BOT_TOKEN");
  if (!token || await getSystemSettingValue("TELEGRAM_ALERTS_PAUSED") === "yes") return false;
  let value = "error";
  try {
    await telegram(token, "sendMessage", {chat_id:decryptSetting(chat.value), text:messages[event]});
    value = "ok";
  } catch {
    // A Telegram error can contain the bot URL. Record only the outcome.
  }
  await prisma.systemSetting.upsert({
    where:{key:adminResult}, update:{value},
    create:{key:adminResult, label:"Последнее служебное уведомление", category:"TELEGRAM", isSecret:false, value},
  });
  return value === "ok";
}
