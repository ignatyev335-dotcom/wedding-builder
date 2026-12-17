import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Called only after proving control of the destination account. The source ID
// must come from the server-verified session, never a body, query or return URL.
export async function attachBrowserProjects(previousId: string | undefined, targetId: string) {
  if (!previousId || previousId === targetId) return;
  await prisma.$transaction(tx => moveBrowserProjects(tx, previousId, targetId));
}

export async function moveBrowserProjects(tx: Prisma.TransactionClient, previousId: string, targetId: string) {
  const guest = await tx.user.findFirst({
    where: {
      id: previousId, provider: "ANONYMOUS", role: "USER",
      passwordHash: null, email: null, phone: null, accounts: { none: {} },
    },
    select: { id: true },
  });
  if (!guest) return;
  const target = await tx.user.findFirst({
    where: { id: targetId, role: "USER", provider: { not: "ANONYMOUS" } },
    select: { id: true },
  });
  if (!target) return;
  // Never redirect guest RSVP notices to a different account's chat.
  // The owner can reconnect notifications after the transfer.
  await tx.user.update({ where: { id: guest.id }, data: { telegramChatId: null } });
  await tx.telegramLoginTicket.deleteMany({ where: { userId: guest.id, status: "ALERT_PENDING" } });
  await tx.weddingSite.updateMany({
    where: { userId: guest.id }, data: { userId: target.id, telegramAlerts: false },
  });
  await tx.order.updateMany({ where: { userId: guest.id }, data: { userId: target.id } });
}
