import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AdminWorkspace, WorkspaceHeading } from "@/features/admin/ui/admin-workspace";
import { getVisitReport } from "@/features/admin/server/visit-report";
import { InvitationInsights } from "@/features/admin/ui/invitation-insights";
import { getInvitationSnapshot } from "@/features/admin/server/product-metrics";
import { AdminOverview } from "@/features/admin/ui/admin-overview";
import { getAdminOverviewLinks, getAdminOverviewPeriod, getRetiredAdminSectionHref } from "@/features/admin/lib/overview-navigation";
import { safeAdminOwnerFilter } from "@/features/admin/lib/client-directory";
import { getAdminProductMetrics } from "@/features/admin/server/product-metrics";
import { getAdminServiceHealth } from "@/features/admin/server/service-health";
import { workspaceHref, workspaceSections } from "@/features/admin/ui/workspace-nav";
import s from "@/features/admin/ui/workspace.module.css";
import { AuditLogPanel } from "@/features/admin/ui/audit-log-panel";
import { AdminSitesPanel } from "@/features/admin/ui/admin-sites-panel";
import { CatalogWorkspace } from "@/features/admin/ui/catalog-workspace";
import { ClientsDirectory } from "@/features/admin/ui/clients-directory";
import { ProductVisualEditor } from "@/features/admin/ui/product-visual-editor";
import { parseProductVisualConfig, productVisualSettingKey } from "@/features/platform-visual/config";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Управление Пара зовёт", robots: { index: false, follow: false } };

const statusLabels = { DRAFT: "Черновик", PUBLISHED: "Опубликован", ARCHIVED: "Архив" } as const;
const overviewLinks = getAdminOverviewLinks("live");
const formatter = new Intl.NumberFormat("ru-RU");
const date = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeZone: "Europe/Moscow" });
const stamp = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Moscow" });

export default async function AdminDashboardPage({ searchParams }: {
  searchParams: Promise<{ section?: string | string[]; period?: string | string[]; owner?: string | string[] }>;
}) {
  if (!await getCurrentAdmin()) redirect("/admin");
  const { section, period, owner } = await searchParams;
  const retired = getRetiredAdminSectionHref("live", section);
  if (retired) redirect(retired);

  const active = workspaceSections.find(entry => entry.id === section)?.id ?? "overview";
  const ownerId = safeAdminOwnerFilter(owner);
  if (active === "projects" && owner !== undefined && !ownerId) notFound();
  return (
    <AdminWorkspace active={active}>
      {active === "overview" && <Overview period={getAdminOverviewPeriod(period)} />}
      {active === "insights" && <Insights />}
      {active === "projects" && <Projects ownerId={ownerId} />}
      {active === "users" && <Clients />}
      {active === "catalog" && <Catalog />}
      {active === "product" && <Product />}
      {active === "logs" && <Logs />}
    </AdminWorkspace>
  );
}

async function Insights() {
  const now = new Date();
  const [snapshot, visits] = await Promise.all([
    getInvitationSnapshot(prisma, now).catch(() => null),
    getVisitReport(prisma, now).catch(() => null),
  ]);
  return <InvitationInsights snapshot={snapshot} visits={visits} />;
}

async function Overview({ period }: {period: ReturnType<typeof getAdminOverviewPeriod>}) {
  const [productMetrics, serviceHealth, recentSites] = await Promise.all([
    getAdminProductMetrics().catch(() => null),
    getAdminServiceHealth().catch(() => null),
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
    <AdminOverview {...overviewLinks} period={period} mode="live"
      metrics={productMetrics} health={serviceHealth} refreshHref={overviewLinks.periodHref[period]} />
    <section className={s.paper} aria-labelledby="projects-title">
      <header><div><span className={s.folio}>Приглашения</span><h2 id="projects-title">Последние проекты</h2></div>
        <Link href={workspaceHref("projects")} prefetch={false}>Все проекты <ArrowRight size={15} aria-hidden="true"/></Link>
      </header>
      {recentSites === null && <p className={s.empty}>Список проектов сейчас недоступен. Обновите страницу позже.</p>}
      {recentSites?.length === 0 && <p className={s.empty}>Новые приглашения появятся здесь после создания.</p>}
      {recentSites?.map(site => (
        <Link className={s.ledgerRow} href={`/admin/visual-editor?siteId=${encodeURIComponent(site.id)}`} prefetch={false} key={site.id}>
          <span className={s.ledgerIcon}><BookOpen size={16} aria-hidden="true"/></span>
          <span className={s.ledgerLabel}>
            <strong>{site.data?.partnerOneName ?? "Пара"} &amp; {site.data?.partnerTwoName ?? "Пара зовёт"}</strong>
            <small>{formatter.format(site._count.guests)} записей гостей</small>
          </span>
          <span className={s.status} data-state={site.status}>{statusLabels[site.status]}</span>
          <ArrowUpRight size={15} aria-hidden="true"/>
        </Link>
      ))}
    </section>
  </>;
}

async function Projects({ ownerId }: {ownerId?: string}) {
  const sites = await prisma.weddingSite.findMany({
    where: ownerId ? { userId: ownerId } : undefined,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true, slug: true, status: true, createdAt: true,
      user: { select: { email: true, name: true } },
      data: { select: { partnerOneName: true, partnerTwoName: true } },
      _count: { select: { guests: true } },
    },
    take: 100,
  });
  return <>
    <WorkspaceHeading index="Рабочий стол" title={ownerId ? "Приглашения клиента" : "Приглашения"}
      description={ownerId ? "До 100 последних приглашений выбранного профиля." : "Поиск по 100 последним проектам. Откройте черновик или управляйте статусом публикации."}>
      {ownerId && <Link className={s.editorLink} href={workspaceHref("projects")} prefetch={false}>Все приглашения</Link>}
    </WorkspaceHeading>
    <AdminSitesPanel
      key={ownerId ?? "all"}
      initialSites={sites.map(site => ({
        id: site.id, slug: site.slug, status: site.status,
        ownerEmail: site.user.email, ownerName: site.user.name,
        partnerOneName: site.data?.partnerOneName ?? null, partnerTwoName: site.data?.partnerTwoName ?? null,
        guestsCount: site._count.guests, createdAt: date.format(site.createdAt),
      }))}
      statusLabels={statusLabels}
    />
  </>;
}

async function Clients() {
  const clients = await prisma.user.findMany({
    where: { role: "USER" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 100,
    select: { id: true, name: true, email: true, provider: true, _count: { select: { weddingSites: true } } },
  });
  return <>
    <WorkspaceHeading index="Рабочий стол" title="Клиенты"
      description="До 100 последних профилей. Найдите аккаунт или профиль без регистрации и откройте его приглашения." />
    <ClientsDirectory initialClients={clients.map(client => ({
      id: client.id, name: client.name, email: client.email, anonymous: client.provider === "ANONYMOUS",
      sitesCount: client._count.weddingSites,
    }))} />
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
    <WorkspaceHeading index="Наполнение" title="Тексты сервиса"
      description="Главная, создание приглашения и конструктор. Правки на этих экранах не меняют приглашения клиентов." />
    <ProductVisualEditor initialConfig={parseProductVisualConfig(item?.value)} />
  </>;
}

async function Logs() {
  const logs = await prisma.adminAuditLog.findMany({
    orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, actorEmail: true, action: true, targetType: true, targetId: true, description: true, createdAt: true },
  });
  return <>
    <WorkspaceHeading index="Платформа" title="Журнал действий"
      description="До 100 последних зафиксированных действий. Журнал не отслеживает всё, что происходит в панели." />
    <AuditLogPanel logs={logs.map(log => ({ ...log, createdAt: stamp.format(log.createdAt) + " МСК" }))} />
  </>;
}
