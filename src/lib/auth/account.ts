import type { PrismaClient } from "@prisma/client";
import { z } from "zod";

import { moveBrowserProjects } from "./attach-projects";
import { hashPassword } from "./password";

export const registrationSchema = z.object({
  mode: z.literal("register"),
  identity: z.string().trim().email().max(200).transform(value => value.toLowerCase()),
  password: z.string().min(8).max(200).refine(value => value.trim().length >= 8),
  acceptedTerms: z.literal(true),
}).strict();

export async function registerAccount(
  db: PrismaClient, input: z.infer<typeof registrationSchema>, previousId?: string,
) {
  const adminEmail = (process.env.ADMIN_EMAIL ??
    (process.env.NODE_ENV !== "production" ? "admin@vowly.ru" : "")).trim().toLowerCase();
  if (input.identity === adminEmail) return null;
  const passwordHash = await hashPassword(input.password);
  // A new ID means that an old anonymous cookie never grants account access.
  // Creation and transfer either both commit or both roll back.
  return db.$transaction(async tx => {
    const existing = await tx.user.findFirst({
      where: { email: { equals: input.identity, mode: "insensitive" } }, select: { id: true },
    });
    if (existing) return null;
    const user = await tx.user.create({
      data: { email: input.identity, passwordHash, provider: "EMAIL", role: "USER" },
      select: { id: true },
    });
    if (previousId) await moveBrowserProjects(tx, previousId, user.id);
    return user;
  });
}
