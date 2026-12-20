import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AdminWorkspace, WorkspaceHeading } from "@/features/admin/ui/admin-workspace";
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
import { CatalogWorkspace } from "@/features/admin/ui/catalog-workspace";
import { ClientsDirectory } from "@/features/admin/ui/clients-directory";
import { ProductVisualEditor } from "@/features/admin/ui/product-visual-editor";
import { defaultProductVisualConfig, parseProductVisualConfig, productVisualSettingKey } from "@/features/platform-visual/config";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Управление Пара зовёт", robots: { index: false, follow: false } };

const statusLabels = { DRAFT: "Черновик", PUBLISHED: "Опубликован", ARCHIVED: "Архив" } as const;
const overviewLinks = getAdminOverviewLinks("live");
const formatter = new Intl.NumberFormat("ru-RU");
const stamp = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Moscow" });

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
    <AdminWorkspace active={active}>
      {active === "overview" && <Overview period={getAdminOverviewPeriod(period)} />}
      {active === "insights" && <Insights traffic={report === "traffic"} period={getAdminOverviewPeriod(period)}/>}
      {active === "projects" && <Projects ownerId={ownerId} filter={directoryFilter("projects", filter)} />}
      {active === "users" && <Clients filter={directoryFilter("users", filter)} />}
      {active === "catalog" && <Catalog />}
      {active === "product" && <Product />}
      {active === "telegram" && <>
        <WorkspaceHeading index="Платформа" title="Уведомления" description="Telegram сообщает парам о новых ответах гостей."/>
        <TelegramPanel initial={await telegramStatus()}/>
      </>}
      {active === "logs" && <Logs />}
    </AdminWorkspace>
  );
}

async function Insights({ traffic, period }: {traffic: boolean; period: ReturnType<typeof getAdminOverviewPeriod>}) {
  if (traffic) return <InvitationInsights key="traffic" traffic period={period} snapshot={null} visits={null}/>;
  const now = new Date();
  const [snapshot, visits] = await Promise.all([
    getInvitationSnapshot(prisma, now).catch(() => null),
    getVisitReport(prisma, now).catch(() => null),
  ]);
  return <InvitationInsights key="invitations" period={period} snapshot={snapshot} visits={visits} />;
}

async function Overview({ period }: {period: ReturnType<typeof getAdminOverviewPeriod>}) {
  const [productMetrics, serviceHealth, bot, recentSites] = await Promise.all([
    getAdminProductMetrics().catch(() => null),
    getAdminServiceHealth().catch(() => null),
    telegramStatus().catch(() => null),
    prisma.weddingSite.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        data: { select: { partnerOneName: true, partnerTwoName: true } },
        _count: { select: { guests: true } },
      },
      take: 5,
    }).catch(() => null),
  ]);

  return <>
    <AdminOverview {...overviewLinks} period={period} mode="live" heading="Обзор"
      telegram={!bot ? undefined : !bot.configured ? "Не подключён" : bot.paused ? "На паузе"
        : bot.latest?.ok === false ? "Ошибка отправки" : "Настроен"}
      metrics={productMetrics} health={serviceHealth} refreshHref={overviewLinks.periodHref[period]} />
    <section className={s.paper} aria-labelledby="projects-title">
      <header><div><h2 id="projects-title">Новые приглашения</h2></div>
        <Link href={workspaceHref("projects")} prefetch={false}>Все <ArrowRight size={15} aria-hidden="true"/></Link>
      </header>
      {recentSites === null && <p className={s.empty}>Список проектов сейчас недоступен. Обновите страницу позже.</p>}
      {recentSites?.length === 0 && <p className={s.empty}>Новые приглашения появятся здесь после создания.</p>}
      {recentSites?.map(site => (
        <Link className={s.ledgerRow} href={`/admin/visual-editor?siteId=${encodeURIComponent(site.id)}`} prefetch={false} key={site.id}>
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
    <WorkspaceHeading index="Рабочий стол" title="Клиенты"/>
    <ClientsDirectory key={filter} filter={filter} initial={await clients("", filter)}/>
  </>;
}

async function Catalog() {
  const templates = await prisma.invitationTemplate.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, title: true, category: true, content: true },
  });
  return <CatalogWorkspace templates={templates} />;
}

async function Product() {
  const item = await prisma.systemSetting.findUnique({ where: { key: productVisualSettingKey }, select: { value: true } });
  return <>
    <WorkspaceHeading index="Наполнение" title="Тексты сайта"
      description="Главная, создание приглашения и конструктор. Правки на этих экранах не меняют приглашения клиентов." />
    <ProductVisualEditor defaults={defaultProductVisualConfig} initialConfig={parseProductVisualConfig(item?.value)} />
  </>;
}

const sections: Record<string,string> = {
  Analytics:"Аналитика", Telegram:"Telegram", User:"Клиенты", WeddingSite:"Приглашения",
  InvitationTemplate:"Каталог", SystemSetting:"Тексты сайта",
};

async function Logs() {
  const logs = await prisma.adminAuditLog.findMany({
    orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, actorEmail: true, action: true, targetType: true, targetId: true, description: true, createdAt: true },
  });
  return <>
    <WorkspaceHeading index="Платформа" title="Журнал действий"
      description="Последние 100 изменений в панели управления." />
    <AuditLogPanel logs={logs.map(log => {
      const current = Object.hasOwn(sections, log.targetType) && !/^(?:user\.plan|promo(?:code)?\.|monetization\.|settings?\.|email_template\.|cms\.|track\.|theme\.|font\.|media\.)/i.test(log.action);
      return {
        id:log.id, actorEmail:log.actorEmail, createdAt:stamp.format(log.createdAt) + " МСК",
        targetType:current ? sections[log.targetType] : "Прежняя панель",
        targetId:current && log.targetType === "WeddingSite" ? log.targetId?.slice(-8) ?? null : null,
        description:current ? log.description || "Изменение в панели" : "Действие в прежней версии панели",
      };
    })} />
  </>;
}
