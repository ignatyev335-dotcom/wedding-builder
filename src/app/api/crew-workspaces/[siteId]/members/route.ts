import type { Prisma } from "@prisma/client";
import { z } from "zod";

import {
  crewJson, crewMemberRoles, getCrewActor, lockCrewActor, newCrewInvitation, readAsCrewActor, readCrewJson,
} from "@/features/crew/server/access";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ siteId: string }> };
const memberFields = {
  id: true, name: true, role: true, jobTitle: true, responsibility: true,
  createdAt: true, expiresAt: true, revokedAt: true,
} as const;
const field = (max: number) => z.string().trim().max(max).refine(value => !value.includes("\0"));
const profile = z.strictObject({
  name: field(80).refine(value => value.length > 0),
  jobTitle: field(80),
  responsibility: field(300),
});
const newMember = z.strictObject({
  name: profile.shape.name,
  role: z.enum(crewMemberRoles),
  jobTitle: profile.shape.jobTitle.default(""),
  responsibility: profile.shape.responsibility.default(""),
});
const memberId = z.string().min(1).max(128);
// A partial or malformed edit must never turn into a revocation. Keep the
// existing exactly-one-key revoke contract for links issued by older clients.
const updateMember = z.union([
  z.strictObject({ memberId }),
  z.strictObject({ memberId, ...profile.shape, previous: profile.optional() }),
]);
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
  if (!parsed.success) return crewJson({ error: "Проверьте имя, специальность и обязанности участника." }, 400);
  const { name, role, jobTitle, responsibility } = parsed.data;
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
        data: { weddingSiteId: siteId, name, role, jobTitle, responsibility, tokenHash, expiresAt },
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
  const parsed = updateMember.safeParse(await readCrewJson(request));
  if (!parsed.success) return crewJson({ error: "Проверьте данные участника команды." }, 400);
  const input = parsed.data;
  try {
    const actor = await getCrewActor(siteId, request);
    if (!actor || actor.role === "MEMBER") return denied();
    const result = await prisma.$transaction(async tx => {
      if (!await lockWorkspace(siteId, tx)) return { status: 404 } as const;
      if (!await lockCrewActor(siteId, actor, tx)) return { status: 403 } as const;
      const where = { id: input.memberId, weddingSiteId: siteId };
      const current = await tx.crewWorkspaceMember.findUnique({ where, select: memberFields });
      if (!current || (current.role !== "MEMBER" && current.role !== "ORGANIZER")) return { status: 404 } as const;
      if (actor.role !== "OWNER" && current.role !== "MEMBER") return { status: 403 } as const;
      if ("name" in input) {
        if (current.revokedAt || current.expiresAt <= new Date()) return { status: 409, code: "INACTIVE" } as const;
        const { name, jobTitle, responsibility, previous } = input;
        if (previous && (previous.name !== current.name || previous.jobTitle !== current.jobTitle ||
            previous.responsibility !== current.responsibility)) {
          return { status: 409, code: "CONFLICT" } as const;
        }
        // Access roles, credentials, expiry and task assignments are not profile data.
        const member = await tx.crewWorkspaceMember.update({
          where, data: { name, jobTitle, responsibility }, select: memberFields,
        });
        return { status: 200, member } as const;
      }
      const member = current.revokedAt ? current : await tx.crewWorkspaceMember.update({
        where, data: { revokedAt: new Date() }, select: memberFields,
      });
      return { status: 200, member } as const;
    });
    if (result.status === 403) return denied();
    if (result.status === 404) return crewJson({ error: "Участник не найден." }, 404);
    if (result.status === 409) return crewJson({
      code: result.code,
      error: result.code === "CONFLICT"
        ? "Карточка уже изменилась. Откройте её заново и проверьте данные."
        : "Срок ссылки истёк или доступ уже отозван.",
    }, 409);
    return crewJson({ member: result.member });
  } catch {
    return unavailable();
  }
}
