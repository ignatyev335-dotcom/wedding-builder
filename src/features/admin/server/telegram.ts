import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { encryptSetting, getSystemSettingValue } from "@/lib/system-settings";
import { couplesEnabled, inspectBot, telegram } from "@/features/notifications/server/telegram-bot";
import { probeTelegram, readTelegramSamples } from "@/features/notifications/server/telegram-monitor";
import { mutedKey, mutedEvents, adminChatConnected, adminResult } from "@/features/notifications/server/admin-telegram";
import { writeAdminAuditLog } from "./audit-log";

const tokenKey = "TELEGRAM_BOT_TOKEN";
const pauseKey = "TELEGRAM_ALERTS_PAUSED";
const nameKey = "NEXT_PUBLIC_TELEGRAM_BOT_USERNAME";
const secretKey = "TELEGRAM_WEBHOOK_SECRET";

function setting(key: string, value: string, privateValue: boolean, adminId: string) {
  const data = { value: privateValue ? encryptSetting(value) : value, isSecret: privateValue,
    category: "TELEGRAM", updatedById: adminId, label: key };
  return prisma.systemSetting.upsert({ where:{key}, update:data, create:{key,...data}, select:{id:true} });
}

export async function telegramStatus() {
  const [name, token, secret, paused, sites, latest, adminConnected, service, enabled, samples] = await Promise.all([
    getSystemSettingValue(nameKey), getSystemSettingValue(tokenKey), getSystemSettingValue(secretKey),
    getSystemSettingValue(pauseKey),
    prisma.weddingSite.count({ where: { telegramAlerts:true, user:{ telegramChatId:{not:null} } } }),
    prisma.systemSetting.findUnique({ where: {key:"TELEGRAM_RSVP_RESULT"}, select:{value:true, updatedAt:true} }),
    adminChatConnected(),
    prisma.systemSetting.findUnique({ where: {key:adminResult}, select:{value:true, updatedAt:true} }),
    couplesEnabled(),
    readTelegramSamples(),
  ]);
  return { name, samples, muted:await mutedEvents(), adminConnected, couplesEnabled:enabled, service: service ? { ok: service.value === "ok", at:service.updatedAt.toISOString() } : null,
    configured: Boolean(name && token && secret), paused: paused === "yes", sites,
    latest: latest ? { ok: latest.value === "ok", at: latest.updatedAt.toISOString() } : null };
}

export async function saveMuted(muted:string[],actor:{id:string;email:string}){
  await setting(mutedKey,muted.join(","),false,actor.id);
  await writeAdminAuditLog({actor,action:"telegram.notifications",targetType:"Telegram",
    description:"Служебные уведомления · выключено типов: "+muted.length});
}

export async function configureBot(action: "connect"|"check"|"pause"|"resume"|"enableCouples"|"disableCouples", input: string, actor: { id: string; email: string }) {
  const current = await getSystemSettingValue(tokenKey);
  const token = input || current;
  if (action === "check" && !token) {
    if (!await probeTelegram()) throw new Error("api");
    return "Сервер видит Telegram. Теперь подключите бота.";
  }
  if (!token || !/^\d{5,16}:[\w-]{25,100}$/.test(token)) throw new Error("token");
  if (action === "enableCouples" || action === "disableCouples") {
    const enable = action === "enableCouples";
    if (enable && (!await getSystemSettingValue(secretKey) || await getSystemSettingValue(pauseKey) === "yes")) throw new Error("hook");
    const save = setting("TELEGRAM_COUPLES_ENABLED", enable ? "yes" : "no", false, actor.id);
    if (enable) await save;
    else await prisma.$transaction([save,prisma.telegramLoginTicket.deleteMany({where:{status:"ALERT_PENDING"}})]);
    const description = enable ? "Пары могут подключить уведомления в разделе «Публикация»." : "Уведомления для пар выключены. Служебный чат продолжит работать.";
    await writeAdminAuditLog({actor,action:"telegram." + action,targetType:"Telegram",description});
    return description;
  }
  if (action === "pause") {
    await setting(pauseKey, "yes", false, actor.id);
    await writeAdminAuditLog({actor, action:"telegram.pause", targetType:"Telegram", description:"Отправка уведомлений приостановлена"});
    return "Отправка приостановлена для всех. Привязки сохранены.";
  }
  const origin = new URL(process.env.AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost");
  if (origin.protocol !== "https:") throw new Error("domain");
  const url = new URL("/api/telegram/webhook", origin).href;
  const bot = await inspectBot(token, url);
  if (action === "check") {
    const name = await getSystemSettingValue(nameKey);
    if (!bot.connected || !await getSystemSettingValue(secretKey) || name !== bot.name) throw new Error("hook");
    return "Бот @" + bot.name + " отвечает. Адрес приёма верный. В очереди: " + bot.pending +
      (bot.lastError ? ". Последний сбой приёма: " + new Date(bot.lastError).toLocaleString("ru-RU",{timeZone:"Europe/Moscow"}) + " МСК." : ".");
  }
  if (current && current.split(":")[0] !== token.split(":")[0]) throw new Error("different");
  const secret = await getSystemSettingValue(secretKey) || randomBytes(32).toString("base64url");
  const changes = [
    setting(tokenKey, token, true, actor.id), setting(secretKey, secret, true, actor.id),
    setting(nameKey, bot.name, false, actor.id), setting(pauseKey, "no", false, actor.id),
  ];
  const accepted = await telegram<boolean>(token, "setWebhook", { url, secret_token:secret, allowed_updates:["message"] });
  if (!accepted) throw new Error("hook");
  await prisma.$transaction(changes);
  await writeAdminAuditLog({actor, action:"telegram." + action, targetType:"Telegram", description:"Подключены уведомления через @" + bot.name});
  return "Бот @" + bot.name + " подключён. Проверьте настройки уведомлений.";
}
