import { SupportQueue } from "@/features/admin/ui/support-queue";
import { events } from "@/features/admin/server/operations";
import { HealthReport, ContentStats, Weddings, Templates } from "@/features/admin/ui/reports";
import { Preferences } from "@/features/admin/ui/command-bar";
import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AdminWorkspace, WorkspaceHeading } from "@/features/admin/ui/admin-workspace";
import { PostboxPanel } from "@/features/admin/ui/postbox-panel";
import { postboxStatus } from "@/features/notifications/server/postbox";
import { TelegramPanel } from "@/features/admin/ui/telegram-panel";
import { telegramStatus } from "@/features/admin/server/telegram";
import { getVisitReport } from "@/features/admin/server/visit-report";
import { InvitationInsights } from "@/features/admin/ui/invitation-insights";
import { getInvitationSnapshot } from "@/features/admin/server/product-metrics";
import { AdminOverview } from "@/features/admin/ui/admin-overview";
import { directoryFilter, getAdminOverviewLinks, getAdminOverviewPeriod, getRetiredAdminSectionHref } from "@/features/admin/lib/overview-navigation";
import { safeAdminOwnerFilter } from "@/features/admin/lib/client-directory";
import { getAdminProductMetrics } from "@/features/admin/server/product-metrics";
import { getAdminServiceHealth } from "@/features/admin/server/service-health";
import { workspaceHref, workspaceSections } from "@/features/admin/ui/workspace-nav";
import s from "@/features/admin/ui/workspace.module.css";
import { AuditLogPanel } from "@/features/admin/ui/audit-log-panel";
import { projects, clients } from "@/features/admin/server/directory";
import { AdminSitesPanel } from "@/features/admin/ui/admin-sites-panel";
import { ClientsDirectory } from "@/features/admin/ui/clients-directory";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Управление Пара зовёт", robots: { index: false, follow: false } };

const statusLabels = { DRAFT: "Черновик", PUBLISHED: "Опубликован", ARCHIVED: "Архив" } as const;
const overviewLinks = getAdminOverviewLinks("live");
const formatter = new Intl.NumberFormat("ru-RU");


export default async function AdminDashboardPage({ searchParams }: {
  searchParams: Promise<{ section?: string | string[]; period?: string | string[]; owner?: string | string[]; filter?: string | string[]; report?: string | string[] }>;
}) {
  if (!await getCurrentAdmin()) redirect("/admin");
  const { section, period, owner, filter, report } = await searchParams;
  const retired = getRetiredAdminSectionHref("live", section);
  if (retired) redirect(retired);

  const active = workspaceSections.find(entry => entry.id === section)?.id ?? "overview";
  const ownerId = safeAdminOwnerFilter(owner);
  if (active === "projects" && owner !== undefined && !ownerId) notFound();
  return (
    <AdminWorkspace active={active === "insights" && report === "traffic" ? "traffic" : active}>
      {active === "overview" && <Overview period={getAdminOverviewPeriod(period)} />}
      {(active === "insights" || active === "traffic") && <Insights traffic={active === "traffic" || report === "traffic"} period={getAdminOverviewPeriod(period)}/>}
      {active === "projects" && <Projects ownerId={ownerId} filter={directoryFilter("projects", filter)} />}
      {active === "users" && <Clients filter={directoryFilter("users", filter)} />}
      {active === "postbox" && <>
        <WorkspaceHeading index="Платформа" title="Почта" description="Одноразовые коды для входа в личный кабинет."/>
        <PostboxPanel initial={await postboxStatus()}/>
      </>}
      {active === "telegram" && <>
        <WorkspaceHeading index="Платформа" title="Telegram" description="Один бот для сервиса. Отдельные уведомления для вас и для каждой пары."/>
        <TelegramPanel initial={await telegramStatus()}/>
      </>}
      {active === "templates" && <Templates/>}
      {active === "weddings" && <Weddings/>}
      {active === "health" && <HealthReport/>}
      {(active === "articles" || active === "tools") && <ContentStats journal={active==="articles"} period={getAdminOverviewPeriod(period)}/>}
      {active === "preferences" && <><WorkspaceHeading index="Система" title="Настройки"/><Preferences/></>}
      {active === "support" && <SupportQueue filter={typeof filter==="string"?filter:""}/>}
      {active === "errors" && <><WorkspaceHeading index="Система" title="Ошибки" description="Сбои публикации, отправки кодов входа, обработки обращений и настройки Telegram. Данные собираются с запуска журнала."/>
        <AuditLogPanel scope="Failure" initial={await events(0,"Failure")}/></>}
      {active === "logs" && <Logs />}
    </AdminWorkspace>
  );
}

async function Insights({ traffic, period }: {traffic: boolean; period: ReturnType<typeof getAdminOverviewPeriod>}) {
  if (traffic) return <InvitationInsights key="traffic" traffic asOf={new Date().toISOString()} period={period} snapshot={null} visits={null}/>;
  const now = new Date();
  const [snapshot, visits] = await Promise.all([
    getInvitationSnapshot(prisma, now).catch(() => null),
    getVisitReport(prisma, now).catch(() => null),
  ]);
  return <InvitationInsights key="invitations" period={period} snapshot={snapshot} visits={visits} />;
}

async function Overview({ period }: {period: ReturnType<typeof getAdminOverviewPeriod>}) {
  const asOf = new Date();
  const [productMetrics, serviceHealth, bot, recentSites, mail, failures, openTickets] = await Promise.all([
    getAdminProductMetrics(prisma, asOf).catch(() => null),
    getAdminServiceHealth().catch(() => null),
    telegramStatus().catch(() => null),
    prisma.weddingSite.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true, slug: true,
        status: true,
        data: { select: { partnerOneName: true, partnerTwoName: true } },
        _count: { select: { guests: true } },
      },
      take: 5,
    }).catch(() => null),
    postboxStatus().catch(()=>null),
    prisma.adminAuditLog.count({where:{targetType:"Failure",createdAt:{gte:new Date(+asOf-86400000),lte:asOf}}}).catch(()=>null),
    prisma.$queryRaw<{n:number}[]>`SELECT count(*)::int AS n FROM (
      SELECT DISTINCT ON ("targetId") action FROM "AdminAuditLog" WHERE "targetType"='Support'
      ORDER BY "targetId","createdAt" DESC,id DESC
    ) latest WHERE action='support.new'`.then(rows=>rows[0].n).catch(()=>null),
  ]);

  return <>
    <AdminOverview {...overviewLinks} period={period} mode="live" heading="Обзор"
      telegram={!bot ? undefined : !bot.configured ? "Не подключён" : bot.paused ? "На паузе"
        : bot.latest?.ok === false || bot.service?.ok === false ? "Ошибка отправки" : "Настроен"}
      attention={{failures,openTickets,mail:mail?Math.floor(mail.used/mail.limit*100):null}}
      metrics={productMetrics} health={serviceHealth} refreshHref={overviewLinks.periodHref[period]}>
      <section className={s.paper} aria-labelledby="projects-title">
        <header><div><h2 id="projects-title">Новые приглашения</h2></div>
          <Link href={workspaceHref("projects")} prefetch={false}>Все <ArrowRight size={15} aria-hidden="true"/></Link>
        </header>
        {recentSites === null && <p className={s.empty}>Список проектов сейчас недоступен. Обновите страницу позже.</p>}
        {recentSites?.length === 0 && <p className={s.empty}>Новые приглашения появятся здесь после создания.</p>}
        {recentSites?.map(site => (
          <Link className={s.ledgerRow} href={`/wedding/${encodeURIComponent(site.slug)}?preview=1`} prefetch={false} key={site.id}>
            <span className={s.ledgerIcon}><BookOpen size={16} aria-hidden="true"/></span>
            <span className={s.ledgerLabel}>
              <strong>{[site.data?.partnerOneName, site.data?.partnerTwoName].filter(Boolean).join(" и ") || "Без имён"}</strong>
              <small>Записей гостей: {formatter.format(site._count.guests)}</small>
            </span>
            <span className={s.status} data-state={site.status}>{statusLabels[site.status]}</span>
            <ArrowUpRight size={15} aria-hidden="true"/>
          </Link>
        ))}
      </section>
    </AdminOverview>
  </>;
}

async function Projects({ ownerId, filter }: {ownerId?: string; filter:string}) {
  return <>
    <WorkspaceHeading index="Рабочий стол" title={ownerId ? "Приглашения клиента" : "Приглашения"}>
      {ownerId && <Link className={s.editorLink} href={workspaceHref("projects")} prefetch={false}>Все приглашения</Link>}
    </WorkspaceHeading>
    <AdminSitesPanel key={(ownerId ?? "all") + ":" + filter} filter={filter} owner={ownerId} initial={await projects("", filter, 0, ownerId)} statusLabels={statusLabels}/>
  </>;
}

async function Clients({ filter }: {filter:string}) {
  return <>
    <WorkspaceHeading index="Рабочий стол" title="Клиенты" description="Найдите владельца по имени или почте и откройте его приглашения."/>
    <ClientsDirectory key={filter} filter={filter} initial={await clients("", filter)}/>
  </>;
}

async function Logs() {
  return <>
    <WorkspaceHeading index="Система" title="Журнал действий" description="История операций по московскому времени. В каждой выборке по 50 записей на страницу."/>
    <AuditLogPanel initial={await events()}/>
  </>;
}
