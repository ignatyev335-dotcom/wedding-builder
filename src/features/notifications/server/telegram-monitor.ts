import { prisma } from "@/lib/prisma";

const key = "TELEGRAM_AVAILABILITY";
const interval = 5 * 60_000;
type Sample = { at: number; ok: boolean };

export async function readTelegramSamples(now = Date.now()): Promise<Sample[]> {
  const row = await prisma.systemSetting.findUnique({ where: { key }, select: { value: true } });
  if (!row) return [];
  try {
    const data: Sample[] = JSON.parse(row.value);
    return data.filter(item => Number.isSafeInteger(item.at) && typeof item.ok === "boolean"
      && item.at > now - 86400_000 && item.at <= now).slice(-288);
  } catch { return []; }
}

export async function probeTelegram() {
  const response = await fetch("https://api.telegram.org/", {
    method: "HEAD", cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(5500),
  });
  return response.status >= 200 && response.status < 400;
}

export async function sampleTelegram(now = Date.now()) {
  const history = await readTelegramSamples(now);
  const last = history.at(-1);
  if (last && now - last.at < interval - 1000) return;
  const ok = await probeTelegram().catch(() => false);
  const value = JSON.stringify([...history, { at: now, ok }].slice(-288));
  await prisma.systemSetting.upsert({
    where: { key }, update: { value },
    create: { key, value, label: "Доступность Telegram за сутки", category: "TELEGRAM", isSecret: false },
  });
}

export function monitorTelegram() {
  const tick = () => sampleTelegram().catch(() => console.warn("Не удалось сохранить проверку связи с Telegram."));
  void tick();
  setInterval(tick, interval).unref();
}
