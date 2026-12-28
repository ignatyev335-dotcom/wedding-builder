import { createHmac, randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { postboxCredentials, postboxLimit, postboxSender, postboxTransport, postboxWindow, supportLimit } from "./postbox";

const address = z.string().trim().max(200).email().toLowerCase();
export const supportSchema = z.strictObject({
  email: address,
  topic: z.enum(["login", "editor", "guests", "other"]),
  message: z.string().trim().min(5).max(2000),
  consent: z.literal(true),
});
export const topics = { login: "Вход", editor: "Редактор", guests: "Гости и ответы", other: "Другой вопрос" };

async function inbox() {
  const id = process.env.ADMIN_YANDEX_LINK_ID;
  if (!id) return process.env.ADMIN_PASSWORD ? process.env.ADMIN_EMAIL : null;
  const link = await prisma.account.findUnique({
    where: { id }, select: { provider: true, user: { select: { email: true, provider: true } } },
  });
  return link?.provider === "yandex" && link.user.provider === "YANDEX" ? link.user.email : null;
}

async function reserve(email: string) {
  const key = process.env.AUTH_SECRET;
  if (!key) throw new Error("Missing mail configuration");
  const prefix = "mail:support:";
  const sender = prefix + createHmac("sha256", key).update(prefix + email).digest("hex") + ":";
  return prisma.$transaction(async tx => {
    // Same lock and receipts as login codes. No correspondence is stored in this table.
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(726021, 1)`;
    const now = new Date();
    const createdAt = { gte: postboxWindow(now) };
    const count = (startsWith: string) => tx.loginCode.count({ where: { id: { startsWith }, createdAt } });
    if (await count("mail:") >= postboxLimit || await count(prefix) >= supportLimit) return "full";
    const recent = await tx.loginCode.findMany({
      where: { id: { startsWith: sender }, createdAt: { gte: new Date(+now - 86400_000) } },
      select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 3,
    });
    if (recent.length >= 3 || (recent[0] && +now - +recent[0].createdAt < 60_000)) return "wait";
    await tx.loginCode.deleteMany({ where: { id: { startsWith: prefix }, createdAt: { lt: createdAt.gte } } });
    await tx.loginCode.create({ data: { id: sender + randomUUID(), codeHash: "", createdAt: now, expiresAt: now } });
    return "ok";
  });
}

export async function sendSupport(input: z.infer<typeof supportSchema>) {
  const credentials = await postboxCredentials();
  const destination = address.safeParse(await inbox());
  if (!credentials || !destination.success) throw new Error("Support unavailable");
  const slot = await reserve(input.email);
  if (slot !== "ok") return slot;
  const receipt = randomUUID().slice(0, 8).toUpperCase();
  const result = await postboxTransport(credentials).sendMail({
    from: { name: "Пара зовёт · Поддержка", address: postboxSender },
    to: destination.data, replyTo: input.email,
    subject: "Обращение " + receipt + " · " + topics[input.topic],
    text: "Сообщение с сайта. Обратный адрес не проверен: " + input.email + "\n\n" + input.message,
  });
  if (!result.accepted.length) throw new Error("Mail rejected");
  return { receipt };
}
