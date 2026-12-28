import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { guestFields, guestSummary } from "@/features/planning/guest-answers";
import { guestToolKeys, planPrefix, sourceFor } from "@/features/planning/guest-plan";
import type { Saved, Values } from "@/features/planning/plan";

export async function ownerPlan(project: unknown, requested: unknown) {
  const tool = guestToolKeys.find(key => key === requested);
  if (!tool || typeof project !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(project)) return null;
  const user = await getCurrentUser();
  if (!user || user.role !== "USER") return null;
  const site = await prisma.weddingSite.findFirst({
    where: { id: project, userId: user.id, status: { not: "ARCHIVED" } },
    select: {
      id: true,
      data: { select: { partnerOneName: true, partnerTwoName: true, weddingDate: true } },
      guests: { select: guestFields, orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
    },
  });
  if (!site) return null;
  const read = (key: string) => prisma.planningTool.findUnique({
    where: { userId_tool: { userId: user.id, tool: key } }, select: { values: true, revision: true },
  });
  const signedIn = user.provider !== "ANONYMOUS";
  const [global, saved] = signedIn ? await Promise.all([read(tool), read(planPrefix(project) + tool)]) : [];
  const cloud = signedIn ? { owner: user.id, plan: (saved as Saved | null) ?? { revision: 0, values: {} } } : undefined;
  const name = [site.data?.partnerOneName, site.data?.partnerTwoName].filter(Boolean).join(" и ");
  const date = site.data?.weddingDate.toLocaleDateString("ru-RU", { timeZone: "UTC" });
  return {
    project: site.id, cloud, title: [name || "Приглашение", date].filter(Boolean).join(" · "),
    source: sourceFor(tool, guestSummary(site.guests)), account: global?.values as Values | undefined,
  };
}
