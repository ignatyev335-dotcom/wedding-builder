import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { z } from "zod";

import { crewJson, getCrewActor, isCrewMutation, lockCrewActor, readAsCrewActor, readCrewJson } from "@/features/crew/server/access";
import { prisma } from "@/lib/prisma";

const taskLimit = 60;
const taskCommentLimit = 50;
const boardCommentLimit = 300;
const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const revision = z.number().int().min(0).max(2_147_483_646);
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const description = z.string().trim().min(1).max(500);
const contactPerson = z.string().trim().max(200);
const status = z.enum(["TODO", "DOING", "DONE"]);
const body = z.string().trim().min(1).max(500);
const assigneeId = id.nullable();
const change = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("create"), revision, time, description, contactPerson: contactPerson.default(""), assigneeId: assigneeId.optional() }),
  z.strictObject({ action: z.literal("edit"), revision, taskId: id,
    time: time.optional(), description: description.optional(), contactPerson: contactPerson.optional(), assigneeId: assigneeId.optional() }),
  z.strictObject({ action: z.literal("delete"), revision, taskId: id }),
  z.strictObject({ action: z.literal("status"), revision, taskId: id, status }),
  z.strictObject({ action: z.literal("comment"), revision, taskId: id, body }),
]);
const comment = z.object({ id, author: z.string().max(120), body, createdAt: z.iso.datetime() });
type TaskProgress = { assigneeId: string | null; status: z.infer<typeof status>; comments: z.infer<typeof comment>[] };
type Actor = NonNullable<Awaited<ReturnType<typeof getCrewActor>>>;
type Context = { params: Promise<{ siteId: string }> };
type Db = Prisma.TransactionClient;

const taskFields = { id: true, time: true, description: true, contactPerson: true, sortOrder: true } as const;
const defaults = (): TaskProgress => ({ assigneeId: null, status: "TODO", comments: [] });
const stored = z.record(z.string(), z.unknown());
class BoardError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const denied = () => new BoardError(404, "Рабочее пространство недоступно.");
const conflict = () => new BoardError(409, "План уже изменился. Обновите его и повторите.", "CONFLICT");
const forbidden = () => new BoardError(403, "У вас нет прав на это действие.");

function fail(error: unknown) {
  if (error instanceof BoardError) return crewJson({ error: error.message, ...(error.code && { code: error.code }) }, error.status);
  if (error && typeof error === "object" && "code" in error && error.code === "P2034") return fail(conflict());
  return crewJson({ error: "Не удалось открыть рабочее пространство. Попробуйте ещё раз." }, 503);
}

function parseProgress(value: unknown): TaskProgress {
  const data = stored.safeParse(value);
  if (!data.success) return defaults();
  const entry = data.data;
  return {
    assigneeId: assigneeId.safeParse(entry.assigneeId).data ?? null,
    status: status.safeParse(entry.status).data ?? "TODO",
    comments: (Array.isArray(entry.comments) ? entry.comments.slice(0, taskCommentLimit) : [])
      .flatMap(value => { const parsed = comment.safeParse(value); return parsed.success ? [parsed.data] : []; }),
  };
}

async function loadBoard(db: Db, siteId: string) {
  const [project, workspace, tasks, members] = await Promise.all([
    db.weddingData.findUnique({ where: { weddingSiteId: siteId }, select: { partnerOneName: true, partnerTwoName: true, updatedAt: true } }),
    db.crewWorkspace.findUnique({ where: { weddingSiteId: siteId }, select: { revision: true, progress: true } }),
    db.crewTiming.findMany({ where: { weddingSiteId: siteId }, select: taskFields, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }),
    db.crewWorkspaceMember.findMany({
      where: { weddingSiteId: siteId, expiresAt: { gt: new Date() }, revokedAt: null },
      select: { id: true, name: true, role: true, jobTitle: true, responsibility: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
  ]);
  if (!project) throw denied();
  const raw = stored.safeParse(workspace?.progress).data;
  // Only keep progress for actual tasks in this wedding. IDs never index a prototype.
  const progress = new Map(tasks.map(task => [task.id, parseProgress(raw && Object.hasOwn(raw, task.id) ? raw[task.id] : undefined)]));
  return {
    projectName: [project.partnerOneName, project.partnerTwoName].filter(Boolean).join(" и ") || "Свадьба",
    revision: workspace?.revision ?? 0,
    draftVersion: project.updatedAt.toISOString(),
    progress,
    tasks,
    members: members.filter(member => member.role === "ORGANIZER" || member.role === "MEMBER"),
  };
}

function view(board: Awaited<ReturnType<typeof loadBoard>>, actor: Actor) {
  const roster = new Set(board.members.map(member => member.id));
  return {
    role: actor.role,
    memberId: actor.memberId,
    name: actor.name,
    projectName: board.projectName,
    revision: board.revision,
    ...(actor.role === "OWNER" && { draftVersion: board.draftVersion }),
    tasks: board.tasks.map(({ id, time, description, contactPerson }) => {
      const progress = board.progress.get(id) ?? defaults();
      return {
        id, time, description, contactPerson,
        assigneeId: progress.assigneeId && roster.has(progress.assigneeId) ? progress.assigneeId : null,
        status: progress.status,
        comments: progress.comments,
      };
    }),
    members: board.members,
  };
}

export async function GET(request: Request, { params }: Context) {
  const { siteId } = await params;
  try {
    if (!id.safeParse(siteId).success) throw denied();
    const board = await readAsCrewActor(siteId, request, async (actor, tx) => {
      const current = await loadBoard(tx, siteId);
      if (actor.role !== "OWNER" && !current.members.some(member => member.id === actor.memberId && member.role === actor.role)) {
        throw denied();
      }
      return view(current, actor);
    });
    if (!board) throw denied();
    return crewJson(board);
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  const { siteId } = await params;
  if (!isCrewMutation(request)) return fail(forbidden());
  const parsed = change.safeParse(await readCrewJson(request));
  if (!parsed.success) return crewJson({ error: "Проверьте поля и время задачи." }, 400);
  const input = parsed.data;
  try {
    if (!id.safeParse(siteId).success) throw denied();
    const actor = await getCrewActor(siteId, request);
    if (!actor) throw denied();
    const board = await prisma.$transaction(async tx => {
      const editsTask = input.action === "create" || input.action === "edit" || input.action === "delete";
      if (editsTask && actor.role === "MEMBER") throw forbidden();
      const timingFieldsSubmitted = input.action === "edit" &&
        (input.time !== undefined || input.description !== undefined || input.contactPerson !== undefined);
      const editsTiming = input.action === "create" || input.action === "delete" || timingFieldsSubmitted;
      if (editsTiming) {
        // Same lock order as the owner editor: first the draft version, then
        // the workspace, then timing rows. A failed board write rolls both back.
        const draft = await tx.weddingData.findUnique({ where: { weddingSiteId: siteId }, select: { updatedAt: true } });
        if (!draft) throw denied();
        const bumped = await tx.weddingData.updateMany({
          where: { weddingSiteId: siteId, updatedAt: draft.updatedAt },
          data: { updatedAt: new Date(Math.max(Date.now(), draft.updatedAt.getTime() + 1)) },
        });
        if (!bumped.count) throw conflict();
      }

      if (input.revision === 0 && actor.role === "OWNER") {
        await tx.crewWorkspace.createMany({ data: [{ weddingSiteId: siteId }], skipDuplicates: true });
      }
      const reserved = await tx.crewWorkspace.updateMany({
        where: { weddingSiteId: siteId, revision: input.revision }, data: { revision: { increment: 1 } },
      });
      if (!reserved.count) throw conflict();
      if (!(await lockCrewActor(siteId, actor, tx))) throw denied();

      const current = await loadBoard(tx, siteId);
      if ((input.action === "create" || input.action === "edit") && input.assigneeId &&
          !current.members.some(member => member.id === input.assigneeId)) {
        throw new BoardError(400, "Выберите действующего участника этой команды.");
      }
      if (input.action === "create") {
        if (current.tasks.length >= taskLimit) throw new BoardError(400, `Добавьте не больше ${taskLimit} задач.`);
        const task = await tx.crewTiming.create({
          data: { weddingSiteId: siteId, time: input.time, description: input.description, contactPerson: input.contactPerson,
            sortOrder: Math.max(-1, ...current.tasks.map(task => task.sortOrder)) + 1 },
          select: taskFields,
        });
        current.tasks.push(task);
        current.progress.set(task.id, { ...defaults(), assigneeId: input.assigneeId ?? null });
      } else {
        const task = current.tasks.find(task => task.id === input.taskId);
        if (!task) throw new BoardError(404, "Задача не найдена.");
        const entry = current.progress.get(task.id)!;
        const where = { id: task.id, weddingSiteId: siteId };
        switch (input.action) {
          case "edit": {
            const timing = {
              ...(input.time === undefined ? {} : { time: input.time }),
              ...(input.description === undefined ? {} : { description: input.description }),
              ...(input.contactPerson === undefined ? {} : { contactPerson: input.contactPerson }),
            };
            if (!timingFieldsSubmitted && input.assigneeId === undefined) throw new BoardError(400, "Укажите изменение задачи.");
            if (timingFieldsSubmitted) {
              const updated = await tx.crewTiming.updateMany({ where, data: timing });
              if (!updated.count) throw conflict();
              Object.assign(task, timing);
            }
            if (input.assigneeId !== undefined) entry.assigneeId = input.assigneeId;
            break;
          }
          case "delete": {
            const deleted = await tx.crewTiming.deleteMany({ where });
            if (!deleted.count) throw conflict();
            current.tasks = current.tasks.filter(row => row.id !== task.id);
            current.progress.delete(task.id);
            break;
          }
          case "status":
            if (actor.role === "MEMBER" && (!actor.memberId || actor.memberId !== entry.assigneeId)) throw forbidden();
            entry.status = input.status;
            break;
          case "comment": {
            const total = [...current.progress.values()].reduce((sum, task) => sum + task.comments.length, 0);
            if (entry.comments.length >= taskCommentLimit || total >= boardCommentLimit) {
              throw new BoardError(400, "Достигнут предел комментариев.");
            }
            entry.comments.push({ id: randomUUID(), author: actor.name.slice(0, 120), body: input.body, createdAt: new Date().toISOString() });
            break;
          }
        }
      }
      await tx.crewWorkspace.update({
        where: { weddingSiteId: siteId },
        data: { progress: Object.fromEntries(current.progress) },
      });
      return view(current, actor);
    });
    return crewJson(board);
  } catch (error) {
    return fail(error);
  }
}
