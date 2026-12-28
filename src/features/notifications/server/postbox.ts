import nodemailer from "nodemailer";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getSystemSettingValue } from "@/lib/system-settings";

export const postboxKey = "POSTBOX_CREDENTIALS";
export const postboxSender = "noreply@parazovet.ru";
export const postboxLimit = 1800;
export const supportLimit = 100;
export const postboxSchema = z.strictObject({
  keyId: z.string().trim().regex(/^[A-Za-z0-9_-]{12,64}$/),
  secret: z.string().trim().regex(/^[!-~]{20,512}$/),
});
type Credentials = z.infer<typeof postboxSchema>;

export async function postboxCredentials(): Promise<Credentials | null> {
  const raw = await getSystemSettingValue(postboxKey);
  if (!raw) return null;
  try {
    return postboxSchema.parse(JSON.parse(raw));
  } catch {
    throw new Error("Invalid Postbox settings");
  }
}

export function postboxTransport({ keyId, secret }: Credentials) {
  return nodemailer.createTransport({
    host: "postbox.cloud.yandex.net", port: 465, secure: true,
    auth: { user: keyId, pass: secret },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
    disableFileAccess: true, disableUrlAccess: true,
  });
}

// Cover both a rolling 30-day window and a full 31-day billing month (Moscow).
export function postboxWindow(now: Date) {
  const offset = 3 * 3600_000;
  const local = new Date(now.getTime() + offset);
  const month = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - offset;
  return new Date(Math.min(month, now.getTime() - 30 * 86400_000));
}

export async function postboxStatus() {
  const used = await prisma.loginCode.count({
    where: { id: { startsWith: "mail:" }, createdAt: { gte: postboxWindow(new Date()) } },
  });
  return { connected: !!await postboxCredentials(), sender: postboxSender, used, limit: postboxLimit };
}
