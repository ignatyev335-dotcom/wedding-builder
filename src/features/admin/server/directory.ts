"use server";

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
  const rows = await prisma.weddingSite.findMany({
    ...pageOptions(page),
    where: {
      userId: owner,
      status: filter === "DRAFT" || filter === "ARCHIVED" || filter === "PUBLISHED" ? filter : undefined,
      AND: terms(query).map(term => ({ OR: [
        { slug: term }, { user: { email: term } }, { user: { name: term } },
        { data: { partnerOneName: term } }, { data: { partnerTwoName: term } },
      ] })),
    },
    select: {
      id: true, slug: true, status: true, createdAt: true, telegramAlerts: true,
      user: { select: { email: true, name: true, provider: true } },
      data: { select: { partnerOneName: true, partnerTwoName: true, weddingDate: true } },
      _count: { select: { guests: true } },
    },
  });
  return { more: rows.length > 25, rows: rows.slice(0,25).map(site => ({
    id: site.id, slug: site.slug, status: site.status, owner: site.user.provider === "ANONYMOUS" ? null : site.user.email || site.user.name,
    weddingDate: site.data?.weddingDate.toLocaleDateString("ru-RU", { timeZone: "UTC" }),
    couple: [site.data?.partnerOneName, site.data?.partnerTwoName].filter(Boolean).join(" и ") || site.slug,
    guestsCount: site._count.guests, createdAt: date.format(site.createdAt), telegram: site.telegramAlerts,
  })) };
}

export async function clients(query = "", filter = "", page = 0) {
  if (!await getCurrentAdmin()) throw Error("Forbidden");
  const rows = await prisma.user.findMany({
    ...pageOptions(page),
    where: {
      role: "USER",
      provider: filter === "anonymous" ? "ANONYMOUS" : filter === "accounts" ? { not: "ANONYMOUS" } : undefined,
      AND: terms(query).map(term => ({ OR: [{ name: term }, { email: term }] })),
    },
    select: {
      id: true, name: true, email: true, provider: true, _count: { select: { weddingSites: true } },
      accounts: { where: { id: process.env.ADMIN_YANDEX_LINK_ID || "none", provider:"yandex" }, select: { provider:true } },
    },
  });
  return { more: rows.length > 25, rows: rows.slice(0,25).map(c => ({
    id: c.id, name: c.name, email: c.email, anonymous: c.provider === "ANONYMOUS",
    sitesCount: c._count.weddingSites, protected: c.accounts.length > 0,
  })) };
}
