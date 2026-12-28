import { getSystemSettingValue } from "@/lib/system-settings";

export async function couplesEnabled() {
  return (await getSystemSettingValue("TELEGRAM_COUPLES_ENABLED")) === "yes";
}

export async function activeBot(audience: "couples" | "service" = "couples") {
  if (audience === "couples" && !await couplesEnabled()) return null;
  const [name, paused, token, secret] = await Promise.all([
    "NEXT_PUBLIC_TELEGRAM_BOT_USERNAME", "TELEGRAM_ALERTS_PAUSED", "TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET",
  ].map(getSystemSettingValue));
  return token && secret && paused !== "yes" ? name : null;
}

type Method = "getMe" | "getWebhookInfo" | "setWebhook" | "sendMessage";
export async function telegram<T>(token: string, method: Method, body: object = {}) {
  const response = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5500),
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const result = await response.json() as { ok?: boolean; result: T };
  if (!response.ok || !result.ok) throw new Error(response.status === 401 || response.status === 404 ? "token" : "api");
  return result.result;
}

export async function inspectBot(token: string, url: string) {
  const me = await telegram<{ is_bot: boolean; username: string }>(token, "getMe");
  if (!me.is_bot || !/^[a-z0-9_]{5,32}$/i.test(me.username)) throw new Error("token");
  const hook = await telegram<{ url: string; pending_update_count: number; last_error_date?: number }>(token, "getWebhookInfo");
  if (hook.url && hook.url !== url) throw new Error("occupied");
  return { name: me.username, connected: hook.url === url, pending: hook.pending_update_count,
    lastError: hook.last_error_date ? new Date(hook.last_error_date * 1000).toISOString() : null };
}
