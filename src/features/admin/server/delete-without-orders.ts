import { guestToolKeys, planPrefix } from "@/features/planning/guest-plan";
import { prisma } from "@/lib/prisma";

type Target = { userId: string } | { siteId: string };

// Order.weddingSiteId cascades on deletion. Lock the FK parents before checking history,
// so concurrent orders either commit first and are seen, or wait until deletion finishes.
export function deleteWithoutOrders(target: Target) {
  return prisma.$transaction(async tx => {
    if ("userId" in target) {
      const [owner] = await tx.$queryRaw<{ role: string }[]>`
        SELECT role::text AS role FROM "User" WHERE id = ${target.userId} FOR UPDATE`;
      if (!owner) return "missing";
      // Guard the target role under the same lock as deletion.
      if (owner.role !== "USER") return "protected";
      const linkId = process.env.ADMIN_YANDEX_LINK_ID;
      if (linkId && await tx.account.findFirst({
        where: { id: linkId, userId: target.userId, provider: "yandex" }, select: { id: true },
      })) return "protected";
      await tx.$queryRaw`
        SELECT id FROM "WeddingSite" WHERE "userId" = ${target.userId} ORDER BY id FOR UPDATE`;
    } else {
      const project = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "WeddingSite" WHERE id = ${target.siteId} FOR UPDATE`;
      if (!project.length) return "missing";
    }

    // A project may have a different owner from the original payer.
    const order = await tx.order.findFirst({
      where: "userId" in target
        ? { OR: [{ userId: target.userId }, { weddingSite: { userId: target.userId } }] }
        : { weddingSiteId: target.siteId },
      select: { id: true },
    });
    if (order) return "orders";

    if ("userId" in target) {
      await tx.user.delete({ where: { id: target.userId }, select: { id: true } });
    } else {
      const keys = guestToolKeys.map(tool => planPrefix(target.siteId) + tool);
      await tx.planningTool.deleteMany({ where: { tool: { in: keys } } });
      await tx.weddingSite.delete({ where: { id: target.siteId }, select: { id: true } });
    }
    return "deleted";
  }, { isolationLevel: "ReadCommitted" });
}
