import type { Prisma, SiteModule } from "@prisma/client";
import { optionalModules, type BuilderModule } from "@/entities/wedding/model";

// Both editors change visibility only. Retain row IDs, settings, order and
// unrelated modules; an absent optional row already means "disabled".
export async function updateModuleVisibility(
  tx: Prisma.TransactionClient,
  siteId: string,
  current: Pick<SiteModule, "type" | "isEnabled" | "sortOrder">[],
  visibility: Record<BuilderModule, boolean>,
) {
  const modules = new Map(current.map((m) => [m.type, m]));
  for (const isEnabled of [false, true]) {
    const types = optionalModules.filter((type) =>
      modules.has(type) && visibility[type] === isEnabled &&
      modules.get(type)?.isEnabled !== isEnabled,
    );
    if (types.length) {
      await tx.siteModule.updateMany({
        where: { weddingSiteId: siteId, type: { in: types } },
        data: { isEnabled },
      });
    }
  }
  const missing = optionalModules.filter((type) => !modules.has(type) && visibility[type]);
  if (missing.length) {
    const lastOrder = Math.max(-1, ...current.map((m) => m.sortOrder));
    await tx.siteModule.createMany({
      data: missing.map((type, index) => ({
        weddingSiteId: siteId, type, isEnabled: true, sortOrder: lastOrder + 1 + index,
      })),
    });
  }
}
