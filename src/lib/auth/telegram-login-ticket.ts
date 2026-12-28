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

// The site and owner stay in the local ticket, never in the link sent to Telegram.
export function createTelegramAlertToken() {
  return "site_" + randomBytes(24).toString("base64url");
}

export function parseTelegramAlertToken(value: string) {
  return /^site_[a-zA-Z0-9_-]{32}$/.test(value)
    ? { tokenHash: hashTelegramLoginToken("alerts:" + value) }
    : null;
}
