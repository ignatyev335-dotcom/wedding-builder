import { createHmac, timingSafeEqual } from "node:crypto";

export const weddingAccessLifetimeSeconds = 60 * 60 * 24 * 30;

function signingKey() {
  const secret = process.env.WEDDING_ACCESS_SECRET || process.env.AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV !== "production") return "vowly-local-private-access";
  throw new Error("Configure WEDDING_ACCESS_SECRET or AUTH_SECRET before using private invitations.");
}

export function weddingAccessCookieName(siteId: string) {
  return `vowly_access_${siteId}`;
}

function signature(siteId: string, pinCode: string, expiresAt: number) {
  return createHmac("sha256", signingKey())
    .update(`wedding-access:v2:${siteId}:${pinCode}:${expiresAt}`)
    .digest("hex");
}

export function createWeddingAccessToken(siteId: string, pinCode: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + weddingAccessLifetimeSeconds;
  return `${expiresAt}.${signature(siteId, pinCode, expiresAt)}`;
}

export function hasValidWeddingAccess(
  siteId: string, pinCode: string, value: string | undefined,
) {
  if (!value || !/^\d{10}\.[0-9a-f]{64}$/.test(value)) return false;
  const [expires, token] = value.split(".");
  const expiresAt = Number(expires);
  if (expiresAt <= Math.floor(Date.now() / 1000)) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(signature(siteId, pinCode, expiresAt)));
}
