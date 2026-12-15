import type { Prisma } from "@prisma/client";
import { z } from "zod";

import {
  crewJson, crewMemberRoles, getCrewActor, lockCrewActor, newCrewInvitation, readAsCrewActor, readCrewJson,
} from "@/features/crew/server/access";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ siteId: string }> };
const memberFields = {
  id: true, name: true, role: true, createdAt: true, expiresAt: true, revokedAt: true,
} as const;
const newMember = z.strictObject({
  name: z.string().trim().min(1).max(80),
  role: z.enum(crewMemberRoles),
});
const revokeMember = z.strictObject({ memberId: z.string().min(1).max(128) });
const memberLimit = 120;
const denied = () => crewJson({ error: "Нет доступа к рабочему пространству." }, 403);
const unavailable = () => crewJson({ error: "Не удалось обновить команду. Попробуйте ещё раз." }, 503);

async function lockWorkspace(siteId: string, tx: Prisma.TransactionClient) {
  const rows = await tx.$queryRaw<{ weddingSiteId: string }[]>`
    SELECT "weddingSiteId" FROM "CrewWorkspace" WHERE "weddingSiteId" = ${siteId} FOR UPDATE
  `;
  return rows.length === 1;
}

export async function GET(request: Request, { params }: Context) {
  const { siteId } = await params;
  try {
    const directory = await readAsCrewActor(siteId, request, async (actor, tx) => {
      if (actor.role === "MEMBER") return null;
      const members = await tx.crewWorkspaceMember.findMany({
        where: { weddingSiteId: siteId, role: { in: [...crewMemberRoles] } },
        select: memberFields,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });
      return { actor: { role: actor.role, memberId: actor.memberId, name: actor.name }, members };
    });
    return directory ? crewJson(directory) : denied();
  } catch {
    return crewJson({ error: "Не удалось загрузить команду. Попробуйте ещё раз." }, 503);
  }
}

export async function POST(request: Request, { params }: Context) {
  const { siteId } = await params;
  const parsed = newMember.safeParse(await readCrewJson(request));
  if (!parsed.success) return crewJson({ error: "Проверьте имя и роль участника." }, 400);
  const { name, role } = parsed.data;
  try {
    const actor = await getCrewActor(siteId, request);
    if (!actor || actor.role === "MEMBER" || (actor.role === "ORGANIZER" && role !== "MEMBER")) return denied();
    const saved = await prisma.$transaction(async tx => {
      if (actor.role === "OWNER") {
        await tx.crewWorkspace.createMany({ data: [{ weddingSiteId: siteId }], skipDuplicates: true });
      }
      if (!await lockWorkspace(siteId, tx) || !await lockCrewActor(siteId, actor, tx)) return { status: 403 } as const;
      if (await tx.crewWorkspaceMember.count({ where: { weddingSiteId: siteId } }) >= memberLimit) {
        return { status: 409 } as const;
      }
      const { tokenHash, expiresAt, invitationPath } = newCrewInvitation(siteId);
      const member = await tx.crewWorkspaceMember.create({
        data: { weddingSiteId: siteId, name, role, tokenHash, expiresAt },
        select: memberFields,
      });
      return { status: 201, member, invitationPath } as const;
    });
    if (saved.status === 403) return denied();
    if (saved.status === 409) return crewJson({ error: "Для одного проекта можно создать не больше 120 ссылок для команды." }, 409);
    return crewJson({ member: saved.member, invitationPath: saved.invitationPath }, 201);
  } catch {
    return unavailable();
  }
}

export async function PATCH(request: Request, { params }: Context) {
  const { siteId } = await params;
  const parsed = revokeMember.safeParse(await readCrewJson(request));
  if (!parsed.success) return crewJson({ error: "Укажите участника команды." }, 400);
  try {
    const actor = await getCrewActor(siteId, request);
    if (!actor || actor.role === "MEMBER") return denied();
    const result = await prisma.$transaction(async tx => {
      if (!await lockWorkspace(siteId, tx)) return { status: 404 } as const;
      if (!await lockCrewActor(siteId, actor, tx)) return { status: 403 } as const;
      const where = { id: parsed.data.memberId, weddingSiteId: siteId };
      const current = await tx.crewWorkspaceMember.findUnique({ where, select: memberFields });
      if (!current) return { status: 404 } as const;
      if (actor.role !== "OWNER" && current.role !== "MEMBER") return { status: 403 } as const;
      const member = current.revokedAt ? current : await tx.crewWorkspaceMember.update({
        where, data: { revokedAt: new Date() }, select: memberFields,
      });
      return { status: 200, member } as const;
    });
    if (result.status === 403) return denied();
    if (result.status === 404) return crewJson({ error: "Участник не найден." }, 404);
    return crewJson({ member: result.member });
  } catch {
    return unavailable();
  }
}
