"use server";

import { Prisma } from "@prisma/client";
import { designBucket, hasPhoto } from "./product-metrics";
import { readPublicationState } from "@/features/wedding/server/publication";
import { venuePlaceholder } from "../lib/invitation-insights";
import { designName } from "../lib/design-name";
import { studioSteps, isStudioStep } from "@/features/studio/visits";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { safeAdminOwnerFilter } from "../lib/client-directory";

const date = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeZone: "Europe/Moscow" });
function pageOptions(page: number) {
  if (!Number.isInteger(page) || page < 0 || page > 100000) throw Error("Invalid page");
  return { skip: page * 25, take: 26, orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }] };
}
function terms(query: string) {
  return query.slice(0,120).trim().split(/\s+/).filter(Boolean).slice(0,8).map(term => ({
    contains: term.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const,
  }));
}

export async function projects(query = "", filter = "", page = 0, owner?: string) {
  if (!await getCurrentAdmin() || (owner !== undefined && !safeAdminOwnerFilter(owner))) throw Error("Forbidden");
  const now = Date.now();
  const yesterday = new Date(now - 86400000);
  const today = new Date(new Date(now + 3*3600000).toISOString().slice(0,10));
  const extra: Prisma.WeddingSiteWhereInput = {};
  switch (filter) {
    case "recent": extra.createdAt = { gte:new Date(now - 7*86400000) }; break;
    case "paused":
      extra.status = "DRAFT";
      extra.updatedAt = { lt:yesterday };
      extra.data = { updatedAt:{lt:yesterday} };
      extra.studioVisits = { none:{createdAt:{gte:yesterday}} };
      break;
    case "past": extra.data = { weddingDate:{lt:today} }; break;
    case "upcoming": extra.data = { weddingDate:{gte:today,lt:new Date(+today+30*86400000)} }; break;
    case "answered": extra.guests = { some:{respondedAt:{not:null}} }; break;
    case "unanswered": extra.status = "PUBLISHED"; extra.guests = { none:{respondedAt:{not:null}} }; break;
    case "empty": extra.guests = { none:{} }; break;
    case "telegram": extra.telegramAlerts = true; break;
  }
  const pagination = pageOptions(page);
  const words = terms(query.replace(/(\S)\s+и\s+(?=\S)/giu, "$1 "));
  if (filter === "noPhoto") {
    // Match the analytics definition and page the result in SQL, before loading detail rows.
    const conditions = [Prisma.sql`NOT (${hasPhoto})`];
    if (owner) conditions.push(Prisma.sql`w."userId" = ${owner}`);
    for (const { contains } of words) {
      const like = "%" + contains + "%";
      conditions.push(Prisma.sql`(w.slug ILIKE ${like} OR u.email ILIKE ${like} OR u.name ILIKE ${like}
        OR d."partnerOneName" ILIKE ${like} OR d."partnerTwoName" ILIKE ${like})`);
    }
    const missing = await prisma.$queryRaw<{ id: string }[]>`
      SELECT w.id FROM "WeddingSite" w
      JOIN "User" u ON u.id = w."userId"
      LEFT JOIN "WeddingData" d ON d."weddingSiteId" = w.id
      WHERE ${Prisma.join(conditions, " AND ")}
      ORDER BY w."createdAt" DESC, w.id DESC
      LIMIT ${pagination.take} OFFSET ${pagination.skip}`;
    extra.id = { in: missing.map(v => v.id) };
    pagination.skip = 0;
  }
  const rows = await prisma.weddingSite.findMany({
    ...pagination,
    where: {
      userId: owner,
      status: filter === "DRAFT" || filter === "ARCHIVED" || filter === "PUBLISHED" ? filter : undefined,
      ...extra,
      AND: filter === "noPhoto" ? undefined : words.map(term => ({ OR: [
        { slug: term }, { user: { email: term } }, { user: { name: term } },
        { data: { partnerOneName: term } }, { data: { partnerTwoName: term } },
      ] })),
    },
    select: {
      id: true, slug: true, updatedAt:true, publishedAt:true, personalLinks:true, rsvpEnabled:true, status: true, createdAt: true, telegramAlerts: true,
      user: { select: { email: true, name: true, provider: true } },
      data: { select: { partnerOneName: true, partnerTwoName: true, weddingDate: true, updatedAt:true, venueName:true, venueAddress:true } },
      studioVisits: { orderBy:{createdAt:"asc"}, select:{step:true,createdAt:true} },
      _count: { select: { guests: true } },
    },
  });
  const details = rows.length ? await prisma.$queryRaw<{id:string; theme:string; photo:boolean; answers:number}[]> `
    SELECT w.id, ${designBucket} AS theme, (${hasPhoto}) AS photo,
      (SELECT count(*)::int FROM "Guest" g WHERE g."weddingSiteId"=w.id AND g."respondedAt" IS NOT NULL) AS answers
    FROM "WeddingSite" w LEFT JOIN "WeddingData" d ON d."weddingSiteId"=w.id
    WHERE w.id IN (${Prisma.join(rows.map(r => r.id))})
  ` : [];
  return { more: rows.length > 25, rows: rows.slice(0,25).map(site => {
    const info = details.find(row => row.id === site.id);
    return {
    design: designName(info?.theme ?? "") || "Другое оформление",
    photo:info?.photo, answers:info?.answers, venue:!!(site.data?.venueAddress?.trim() || (site.data?.venueName?.trim() && site.data.venueName.trim()!==venuePlaceholder)),
    personal:site.personalLinks, rsvp:site.rsvpEnabled,
    updated: date.format(Math.max(+site.updatedAt, Number(site.data?.updatedAt ?? 0))),
    published:site.publishedAt && date.format(site.publishedAt),
    visits:site.studioVisits.map(v=>isStudioStep(v.step) ? studioSteps[v.step] + " · " + date.format(v.createdAt) : "").filter(Boolean),
    id: site.id, slug: site.slug, status: site.status, owner: site.user.provider === "ANONYMOUS" ? null : site.user.email || site.user.name,
    weddingDate: site.data?.weddingDate.toLocaleDateString("ru-RU", { timeZone: "UTC" }),
    couple: [site.data?.partnerOneName, site.data?.partnerTwoName].filter(Boolean).join(" и ") || site.slug,
    guestsCount: site._count.guests, createdAt: date.format(site.createdAt), telegram: site.telegramAlerts,
  }; }) };
}

export async function clients(query = "", filter = "", page = 0) {
  if (!await getCurrentAdmin()) throw Error("Forbidden");
  const extra: Prisma.UserWhereInput = {};
  switch (filter) {
    case "published": extra.weddingSites = { some:{status:"PUBLISHED"} }; break;
    case "draft": extra.weddingSites = { some:{status:"DRAFT"},none:{status:"PUBLISHED"} }; break;
    case "none": extra.weddingSites = { none:{} }; break;
    case "tools": extra.planningTools = { some:{} }; break;
    case "recent": extra.createdAt = {gte:new Date(Date.now()-7*86400000)}; break;
  }
  const rows = await prisma.user.findMany({
    ...pageOptions(page),
    where: {
      role: "USER", ...extra,
      provider: filter === "anonymous" ? "ANONYMOUS" : filter === "accounts" ? { not: "ANONYMOUS" } : undefined,
      AND: terms(query).map(term => ({ OR: [{ name: term }, { email: term }] })),
    },
    select: {
      id: true, name: true, email: true, provider: true, createdAt:true, _count: { select: { weddingSites: true, planningTools:true } },
      weddingSites:{orderBy:{updatedAt:"desc"},take:1,select:{updatedAt:true}},
      accounts: { where: { id: process.env.ADMIN_YANDEX_LINK_ID || "none", provider:"yandex" }, select: { provider:true } },
    },
  });
  return { more: rows.length > 25, rows: rows.slice(0,25).map(c => ({
    id: c.id, name: c.name, email: c.email, anonymous: c.provider === "ANONYMOUS",
    created:date.format(c.createdAt), tools:c._count.planningTools,
    changed:c.weddingSites[0] && date.format(c.weddingSites[0].updatedAt),
    sitesCount: c._count.weddingSites, protected: c.accounts.length > 0,
  })) };
}

export async function inspectProject(id:string){
  const actor=await getCurrentAdmin();
  if(!actor || !safeAdminOwnerFilter(id)) throw Error("Forbidden");
  const [state,history]=await Promise.all([
    readPublicationState(id,actor),
    prisma.adminAuditLog.findMany({where:{targetType:"WeddingSite",targetId:id,action:{in:[
      "site.archive","site.restore","site.open","site.update","site.withdraw","site.close",
    ]}},orderBy:{createdAt:"desc"},take:12,select:{description:true,createdAt:true}}),
  ]);
  if(!state)return null;
  const stamp=new Intl.DateTimeFormat("ru-RU",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Moscow"});
  return {
    message:state.coverRequired?"Для публикации нужна фотография обложки.":
      state.premiumLocked?"Для этого дизайна доступен только предпросмотр.":
      state.hasUnpublishedChanges?"У пары есть правки, которые гости пока не видят.":
      state.status==="PUBLISHED"?"Черновик и опубликованная версия совпадают.":"По данным проекта препятствий для публикации не найдено.",
    history:history.map(row=>stamp.format(row.createdAt)+" МСК · "+row.description),
  };
}
