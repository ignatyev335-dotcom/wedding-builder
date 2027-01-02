import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import {
  hasValidWeddingAccess, weddingAccessCookieName,
} from "@/features/wedding/server/private-access";
import { crewView, publishedView, teamVenue } from "@/features/wedding/server/publication-policy";
import { PrivateWeddingGate } from "@/features/wedding/ui/private-wedding-gate";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { CrewLink } from "./crew-link";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false, noarchive: true },
};

async function teamView(slug: string, key: string) {
  if (!/^[\w-]{43}$/.test(key)) notFound();
  const site = await prisma.weddingSite.findUnique({
    where: { slug, status: "PUBLISHED", crewShareKey: key },
    select: { id: true, pinCode: true, theme: true, publishedSnapshot: true },
  });
  if (!site) notFound();
  if (site.pinCode) {
    const access = (await cookies()).get(weddingAccessCookieName(site.id))?.value;
    if (!hasValidWeddingAccess(site.id, site.pinCode, access)) {
      return { gate: site.theme, pinLength: site.pinCode.length === 6 ? 6 : 4 } as const;
    }
  }
  const doc = publishedView(site.publishedSnapshot);
  if (!doc) notFound();
  return {
    data: { ...doc, ...teamVenue(site.publishedSnapshot) },
    items: crewView(site.publishedSnapshot),
    owner: false, path: null,
  } as const;
}

async function organizerView(id: string) {
  const admin = await getCurrentAdmin();
  const user = admin ?? await getCurrentUser();
  if (!user) notFound();
  const site = await prisma.weddingSite.findUnique({
    where: { id, ...(user.role === "ADMIN" ? {} : { userId: user.id }) },
    select: {
      slug: true, status: true, crewShareKey: true,
      data: { select: {
        partnerOneName: true, partnerTwoName: true, weddingDate: true,
        venueName: true, venueAddress: true,
      } },
      crewTimings: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, time: true, description: true, contactPerson: true },
      },
    },
  });
  if (!site?.data) notFound();
  const path = site.status === "PUBLISHED" && site.crewShareKey
    ? `/wedding/${encodeURIComponent(site.slug)}/crew?key=${encodeURIComponent(site.crewShareKey)}`
    : null;
  return { data: site.data, items: site.crewTimings, owner: true, path } as const;
}

export default async function CrewPage({
  params, searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ key?: string | string[] }>;
}) {
  const { slug } = await params;
  const { key } = await searchParams;
  if (Array.isArray(key)) notFound();
  // Old editor links contain an internal ID. They now always require owner access.
  const view = key === undefined ? await organizerView(slug) : await teamView(slug, key);
  if ("gate" in view && view.gate) {
    return <PrivateWeddingGate crew slug={slug} theme={view.gate} pinLength={view.pinLength} />;
  }
  const { data, items, owner, path } = view;

  return (
    <main className="crew-page">
      {owner && (path ? <CrewLink path={path} /> : (
        <p>Это черновик для организатора. Опубликуйте проект, чтобы получить отдельную ссылку для команды.</p>
      ))}
      <header>
        <div>
          <span>ПЛАН КОМАНДЫ</span>
          <h1>{data.partnerOneName} / {data.partnerTwoName}</h1>
        </div>
        <dl>
          <div>
            <dt>Дата</dt>
            <dd>{new Intl.DateTimeFormat("ru-RU", { timeZone: "UTC" }).format(new Date(data.weddingDate))}</dd>
          </div>
          <div><dt>Площадка</dt><dd>{data.venueName || "Не указана"}</dd></div>
          <div><dt>Адрес</dt><dd>{data.venueAddress || "Не указан"}</dd></div>
        </dl>
      </header>
      <section>
        <div className="crew-table-head">
          <span>Время</span><span>Задача</span><span>Контакт</span>
        </div>
        {items.length ? items.map((item) => (
          <article key={item.id}>
            <time>{item.time}</time>
            <strong>{item.description}</strong>
            <span>{item.contactPerson}</span>
          </article>
        )) : <p className="crew-empty">Технический план пока не заполнен.</p>}
      </section>
      <footer><span>Только для подрядчиков и команды проекта</span></footer>
    </main>
  );
}
