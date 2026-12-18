import { createHmac, timingSafeEqual } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { z } from "zod";

export const pendingYandex = "parazovet-yandex";
export const pendingSeconds = 600;
const profile = z.object({
  id: z.string().regex(/^\d{1,40}$/),
  email: z.string().trim().email().max(200).transform(value => value.toLowerCase()),
});
const pending = profile.extend({ expires: z.number().int() });

function signature(data: string) {
  const key = process.env.AUTH_SECRET;
  if (!key) throw new Error("AUTH_SECRET required");
  return createHmac("sha256", key).update("yandex-registration:" + data).digest();
}

export function issuePendingYandex(input: unknown) {
  const parsed = profile.safeParse(input);
  if (!parsed.success) return null;
  const data = Buffer.from(JSON.stringify({
    ...parsed.data, expires: Date.now() + pendingSeconds * 1000,
  })).toString("base64url");
  return data + "." + signature(data).toString("base64url");
}

export function readPendingYandex(value?: string) {
  if (!value || value.length > 1500) return null;
  const [data, mac, extra] = value.split(".");
  if (!data || !mac || extra !== undefined) return null;
  const bytes = Buffer.from(mac, "base64url");
  if (bytes.length !== 32 || !timingSafeEqual(bytes, signature(data))) return null;
  const result = pending.safeParse(JSON.parse(Buffer.from(data, "base64url").toString()));
  return result.success && result.data.expires > Date.now() ? result.data : null;
}

export async function registerYandex(db: Prisma.TransactionClient, value: string | undefined, consent: boolean) {
  const identity = readPendingYandex(value);
  if (!identity || !consent || identity.email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) return null;
  // Never link accounts by matching email. A nested create also rolls back on concurrent signups.
  const existing = await db.user.findFirst({
    where: { email: { equals: identity.email, mode: "insensitive" } }, select: { id: true },
  });
  if (existing) return null;
  return db.user.create({
    data: {
      email: identity.email, provider: "YANDEX", role: "USER",
      accounts: { create: { type: "oauth", provider: "yandex", providerAccountId: identity.id } },
    },
    select: { id: true },
  });
}
