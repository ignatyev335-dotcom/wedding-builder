import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";

import { postboxLimit, postboxWindow } from "@/features/notifications/server/postbox";
import { sendLoginCodeMessage } from "@/features/notifications/server/send-login-code";
import { moveBrowserProjects } from "@/lib/auth/attach-projects";
import { prisma } from "@/lib/prisma";

const email = z.string().trim().max(200).email().toLowerCase();
const nonce = z.string().regex(/^[A-Za-z0-9_-]{32}$/);
export const requestSchema = z.strictObject({ identity: email });
export const verificationSchema = z.union([
  z.strictObject({ identity: email, challenge: nonce, code: z.string().regex(/^\d{6}$/) }),
  z.strictObject({ identity: email, challenge: nonce, ticket: nonce, acceptedTerms: z.literal(true) }),
]);

export function validCodeRequest(request: Request) {
  return request.headers.get("sec-fetch-site") !== "cross-site"
    && request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() === "application/json";
}

function digest(value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET required");
  return createHmac("sha256", secret).update("email-login:" + value).digest("hex");
}

const challengeId = (identity: string) => "mail:" + digest(identity) + ":";
const randomToken = () => randomBytes(24).toString("base64url");
const minute = 60_000;

export async function issueCode(identity: string, credentials: Parameters<typeof sendLoginCodeMessage>[0]) {
  const prefix = challengeId(identity);
  const challenge = randomToken();
  const id = prefix + challenge;
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const retry = await prisma.$transaction(async tx => {
    // One short reservation across workers. Never hold the database lock during SMTP.
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(726021, 1)`;
    const now = new Date();
    const cutoff = postboxWindow(now);
    const previous = await tx.loginCode.findMany({
      where: { id: { startsWith: prefix }, createdAt: { gt: new Date(+now - 60 * minute) } },
      select: { createdAt: true }, orderBy: { createdAt: "desc" },
    });
    const last = previous[0]?.createdAt;
    if (last && +now - +last < minute) return Math.ceil((+last + minute - +now) / 1000);
    if (previous.length >= 5) return Math.ceil((+previous[4].createdAt + 60 * minute - +now) / 1000);
    const mail = { startsWith: "mail:" };
    await tx.loginCode.deleteMany({ where: { id: mail, createdAt: { lt: cutoff } } });
    if (await tx.loginCode.count({ where: { id: mail } }) >= postboxLimit) return -1;
    // Keep anonymous usage receipts even after expiry, consumption and provider failures.
    await tx.loginCode.updateMany({
      where: { id: mail, codeHash: { not: "" }, OR: [{ id: { startsWith: prefix } }, { expiresAt: { lte: now } }] },
      data: { codeHash: "" },
    });
    await tx.loginCode.create({ data: {
      id, codeHash: "5:" + digest(id + ":code:" + code), createdAt: now, expiresAt: new Date(+now + 10 * minute),
    } });
    return 0;
  });
  if (retry) return { retry };
  try {
    await sendLoginCodeMessage(credentials, identity, code);
    return { challenge };
  } catch {
    await prisma.loginCode.updateMany({ where: { id }, data: { codeHash: "" } });
    await writeAdminAuditLog({targetType:"Failure",action:"postbox.code",description:"Не удалось отправить письмо с кодом входа"});
    return { failed: true };
  }
}

export async function redeemCode(input: z.infer<typeof verificationSchema>, previousId?: string) {
  const { identity } = input;
  const id = challengeId(identity) + input.challenge;
  return prisma.$transaction(async tx => {
    const [row] = await tx.$queryRaw<{ codeHash: string; expiresAt: Date }[]>`
      SELECT "codeHash", "expiresAt" FROM "LoginCode" WHERE id = ${id} FOR UPDATE`;
    if (!row?.codeHash || +row.expiresAt <= Date.now()) return null;
    const [remaining, hash] = row.codeHash.split(":");
    const confirming = "ticket" in input;
    if (confirming !== (remaining === "consent")) return null;
    const proof = confirming ? "ticket:" + input.ticket : "code:" + input.code;
    const valid = timingSafeEqual(Buffer.from(hash), Buffer.from(digest(id + ":" + proof)));
    const attempts = Number(remaining) - 1;
    await tx.loginCode.update({ where: { id }, data: {
      codeHash: !valid && attempts > 0 ? attempts + ":" + hash : "",
    } });
    if (!valid) return null;
    const reserved = (process.env.ADMIN_EMAIL ?? (process.env.NODE_ENV === "production" ? "" : "admin@vowly.ru"));
    if (identity === reserved.trim().toLowerCase()) return { conflict: true };
    const existing = await tx.user.findFirst({
      where: { email: { equals: identity, mode: "insensitive" } },
      select: { id: true, role: true, provider: true, passwordHash: true, emailVerified: true },
    });
    if (existing) {
      if (confirming || existing.role !== "USER" || existing.provider !== "EMAIL" ||
          existing.passwordHash || !existing.emailVerified) {
        return { conflict: true, yandex: existing.provider === "YANDEX" };
      }
      if (previousId) await moveBrowserProjects(tx, previousId, existing.id);
      return { userId: existing.id };
    }
    if (!confirming) {
      const ticket = randomToken();
      await tx.loginCode.update({ where: { id }, data: { codeHash: "consent:" + digest(id + ":ticket:" + ticket) } });
      return { ticket };
    }
    const user = await tx.user.create({
      data: { email: identity, emailVerified: new Date(), provider: "EMAIL", role: "USER" }, select: { id: true },
    });
    if (previousId) await moveBrowserProjects(tx, previousId, user.id);
    return { userId: user.id };
  });
}
