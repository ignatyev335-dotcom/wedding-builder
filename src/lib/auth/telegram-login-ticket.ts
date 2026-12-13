import { createHash, randomBytes } from "node:crypto";

export function createTelegramLoginToken() {
  return randomBytes(24).toString("base64url");
}

export function hashTelegramLoginToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizeTelegramBotUsername(value?: string | null) {
  return (value ?? "")
    .trim()
    .replace(/^@/, "")
    .replace(/^https?:\/\/t\.me\//i, "")
    .replace(/^t\.me\//i, "");
}

// Telegram's start payload has a 64-character limit. Use a short-lived,
// one-use capability in a separate namespace from authentication tickets.
export function createTelegramAlertToken(siteId: string) {
  if (!/^[a-zA-Z0-9_-]{1,34}$/.test(siteId)) return null;
  return "site_" + siteId + "_" + randomBytes(18).toString("base64url");
}

export function parseTelegramAlertToken(value: string) {
  const match = /^site_([a-zA-Z0-9_-]{1,34})_[a-zA-Z0-9_-]{24}$/.exec(value);
  return match ? {
    siteId: match[1],
    tokenHash: hashTelegramLoginToken("alerts:" + value),
  } : null;
}
