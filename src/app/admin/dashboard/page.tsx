import { ArrowRight, ArrowUpRight, BookOpen, Boxes, CalendarDays, CircleDollarSign, HeartHandshake, PanelsTopLeft, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminWorkspace, WorkspaceHeading } from "@/features/admin/ui/admin-workspace";
import { workspaceHref, workspaceSections } from "@/features/admin/ui/workspace-nav";
import s from "@/features/admin/ui/workspace.module.css";
import { AuditLogPanel } from "@/features/admin/ui/audit-log-panel";
import { AdminSitesPanel } from "@/features/admin/ui/admin-sites-panel";
import { CatalogWorkspace } from "@/features/admin/ui/catalog-workspace";
import { EmailTemplatesPanel } from "@/features/admin/ui/email-templates-panel";
import { MonetizationPanel } from "@/features/admin/ui/monetization-panel";
import {
  PlatformContentPanel,
  type PlatformContentDraft,
} from "@/features/admin/ui/platform-content-panel";
import { PromoCodesPanel } from "@/features/admin/ui/promo-codes-panel";
import { ProductAnalyticsPanel } from "@/features/admin/ui/product-analytics-panel";
import { ProductVisualEditor } from "@/features/admin/ui/product-visual-editor";
import { SystemSettingsPanel } from "@/features/admin/ui/system-settings-panel";
import { UserPlansPanel } from "@/features/admin/ui/user-plans-panel";
import { parseProductVisualConfig, productVisualSettingKey } from "@/features/platform-visual/config";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";

import { decryptSetting, maskSetting } from "@/lib/system-settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Управление Vowly", robots: { index: false, follow: false } };

const statusLabels = { DRAFT: "Черновик", PUBLISHED: "Опубликован", ARCHIVED: "Архив" } as const;

export default async function AdminDashboardPage({ searchParams }: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  if (!await getCurrentAdmin()) redirect("/admin");
  const { section } = await searchParams;
  const active = workspaceSections.find(entry => entry.id === section)?.id ?? "overview";
  const overview = active === "overview";
  const analytics = active === "analytics";
  const catalog = active === "catalog";
  const finance = active === "monetization";
  const integrations = active === "settings";
  const [
    usersCount,
    sitesCount,
    publishedCount,
    guestsCount,
    ordersCount,
    paidOrdersCount,
    sites,
    settings,
    tracks,
    templates,
    designThemes,
    customFonts,
    platformContent,
    managedUsers,
    monetizationFeatures,
    promoCodes,
    mediaAssets,
    emailTemplates,
    auditLogs,
    productVisualSetting,
    trackCount,
    templateCount,
    themeCount,
  ] = await Promise.all([
    overview || analytics ? prisma.user.count() : 0,
    overview || analytics ? prisma.weddingSite.count() : 0,
    overview || analytics ? prisma.weddingSite.count({ where: { status: "PUBLISHED" } }) : 0,
    overview || analytics ? prisma.guest.count() : 0,
    overview || analytics ? prisma.order.count() : 0,
    overview || analytics ? prisma.order.count({ where: { status: "PAID" } }) : 0,
    overview || active === "projects" ? prisma.weddingSite.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true, name: true } },
        data: {
          select: {
            partnerOneName: true,
            partnerTwoName: true,
            weddingDate: true,
          },
        },
        _count: { select: { guests: true } },
      },
      take: overview ? 5 : 100,
    }) : [],
    integrations ? prisma.systemSetting.findMany({ orderBy: { updatedAt: "desc" } }) : [],
    catalog ? prisma.audioTrack.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: { id: true, title: true, artist: true, fileUrl: true },
    }) : [],
    catalog ? prisma.invitationTemplate.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: { id: true, title: true, category: true, content: true },
    }) : [],
    catalog ? prisma.designTheme.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        backgroundColor: true,
        primaryColor: true,
        textColor: true,
        gradientCss: true,
        fontFamily: true,
        customFont: {
          select: {
            id: true,
            name: true,
            family: true,
            fileUrl: true,
            format: true,
          },
        },
      },
    }) : [],
    catalog ? prisma.customFont.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        family: true,
        fileUrl: true,
        format: true,
      },
    }) : [],
    integrations ? prisma.platformContent.findUnique({ where: { id: "global" } }) : null,
    active === "users" ? prisma.user.findMany({
      where: { role: "USER" },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        name: true,
        email: true,
        subscriptionPlan: true,
        _count: { select: { weddingSites: true } },
      },
    }) : [],
    finance ? prisma.monetizationFeature.findMany({
      orderBy: [{ plan: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        code: true,
        title: true,
        description: true,
        plan: true,
        sortOrder: true,
        isActive: true,
      },
    }) : [],
    finance ? prisma.promoCode.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        code: true,
        description: true,
        discountPercent: true,
        targetPlan: true,
        maxRedemptions: true,
        usedCount: true,
        expiresAt: true,
        isActive: true,
        createdAt: true,
      },
    }) : [],
    catalog ? prisma.mediaAsset.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        type: true,
        url: true,
      },
    }) : [],
    active === "email" ? prisma.emailTemplate.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        key: true,
        title: true,
        subject: true,
        previewText: true,
        bodyHtml: true,
        bodyText: true,
        isActive: true,
        updatedAt: true,
      },
    }) : [],
    active === "logs" ? prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        actorEmail: true,
        action: true,
        targetType: true,
        targetId: true,
        description: true,
        createdAt: true,
      },
    }) : [],
    active === "product" ? prisma.systemSetting.findUnique({
      where: { key: productVisualSettingKey },
      select: { value: true },
    }) : null,
    analytics ? prisma.audioTrack.count() : 0,
    analytics ? prisma.invitationTemplate.count() : 0,
    analytics ? prisma.designTheme.count() : 0,
  ]);

  const initialSettings = settings.map((setting) => {
    let readableValue = setting.value;
    if (setting.isSecret) {
      try {
        readableValue = decryptSetting(setting.value);
      } catch {
        readableValue = "";
      }
    }
    return {
      key: setting.key,
      label: setting.label,
      category: setting.category,
      maskedValue: setting.isSecret ? maskSetting(readableValue) : readableValue,
      isSecret: setting.isSecret,
      updatedAt: setting.updatedAt.toISOString(),
    };
  });

  const share = sitesCount ? Math.round((publishedCount / sitesCount) * 100) : 0;
  const date = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long", timeZone: "Europe/Moscow" }).format(new Date());

  return (
    <AdminWorkspace active={active}>
      {overview && <>
        <WorkspaceHeading index="01 / Рабочий стол" title="Обзор Vowly" description="Приглашения, гости и заказы по данным платформы.">
          <div className={s.date}><CalendarDays size={16} aria-hidden="true"/>{date}</div>
        </WorkspaceHeading>

        <div className={s.overviewGrid}>
          <section className={s.publication} aria-labelledby="publication-title">
            <div>
              <span className={s.folio}>Публикации</span>
              <h2 id="publication-title">Свадебные<br/>сайты</h2>
              <p>{number(publishedCount)} опубликовано из {number(sitesCount)} созданных.</p>
              <Link href={workspaceHref("projects")} prefetch={false}>
                К приглашениям <ArrowRight size={16} aria-hidden="true"/>
              </Link>
            </div>
            <div className={s.seal} aria-label={sitesCount ? `Доля опубликованных: ${share}%` : "Сайтов пока нет"}>
              <svg aria-hidden="true" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" stroke="currentColor" strokeOpacity=".20" strokeDasharray="1 3" fill="none"/>
                <circle cx="60" cy="60" r="48" stroke="currentColor" strokeOpacity=".18" fill="none"/>
                {share > 0 && <circle cx="60" cy="60" r="48" pathLength="100" stroke="currentColor" strokeWidth="2" strokeDasharray={`${share} 100`} transform="rotate(-90 60 60)" fill="none"/>}
              </svg>
              <div><strong>{sitesCount ? <>{share}<small>%</small></> : "·"}</strong><span>{sitesCount ? "опубликовано" : "нет сайтов"}</span></div>
            </div>
          </section>
          <section className={s.metrics} aria-label="Сводка по платформе">
            <Metric icon={Users} label="Профили" value={usersCount} detail="С анонимными профилями" />
            <Metric icon={HeartHandshake} label="Записи гостей" value={guestsCount} detail="С ожидающими ответа" />
            <Metric icon={CircleDollarSign} label="Оплаченные заказы" value={paidOrdersCount} detail={`Всего заказов: ${number(ordersCount)}`} />
          </section>
        </div>

        <div className={s.bottomGrid}>
          <section className={s.paper} aria-labelledby="projects-title">
            <header><div><span className={s.folio}>Приглашения</span><h2 id="projects-title">Последние проекты</h2></div>
              <Link href={workspaceHref("projects")} prefetch={false}>Все проекты <ArrowRight size={15} aria-hidden="true"/></Link>
            </header>
            {sites.length === 0 && <p className={s.empty}>Новые приглашения появятся здесь после создания.</p>}
            {sites.map(site => (
              <Link className={s.ledgerRow} href={`/admin/visual-editor?siteId=${encodeURIComponent(site.id)}`} prefetch={false} key={site.id}>
                <span className={s.ledgerIcon}><BookOpen size={16} aria-hidden="true"/></span>
                <span className={s.ledgerLabel}>
                  <strong>{site.data?.partnerOneName ?? "Пара"} &amp; {site.data?.partnerTwoName ?? "Vowly"}</strong>
                  <small>{number(site._count.guests)} записей гостей</small>
                </span>
                <span className={s.status} data-state={site.status}>{statusLabels[site.status]}</span>
                <ArrowUpRight size={15} aria-hidden="true"/>
              </Link>
            ))}
          </section>
          <section className={s.paper} aria-labelledby="tools-title">
            <header><div><span className={s.folio}>Быстрый доступ</span><h2 id="tools-title">Рабочие инструменты</h2></div></header>
            <QuickLink href="/admin/visual-editor" icon={PanelsTopLeft} title="Редактор приглашений" detail="Правки черновика и предпросмотр" />
            <QuickLink href={workspaceHref("catalog")} icon={Boxes} title="Каталог студии" detail="Тексты, музыка, шрифты и медиа" />
            <QuickLink href={workspaceHref("product")} icon={ArrowUpRight} title="Витрина продукта" detail="Главная и экраны конструктора" />
          </section>
        </div>
      </>}
      {active === "product" && <>
        <WorkspaceHeading index="06 / Управление" title="Рабочая витрина" description="Измените доступные тексты, проверьте результат в предпросмотре и сохраните настройки." />
        <ProductVisualEditor initialConfig={parseProductVisualConfig(productVisualSetting?.value)} />
      </>}

      {active === "catalog" && <>
        <WorkspaceHeading index="05 / Управление" title="Материалы студии" description="Музыка, тексты, шрифты и темы для редактора. Медиафайлы хранятся отдельно, их нельзя выбрать в студии." />
        <CatalogWorkspace
          tracks={tracks}
          templates={templates}
          designThemes={designThemes}
          customFonts={customFonts}
          mediaAssets={mediaAssets}
        />
      </>}

      {active === "monetization" && <>
        <WorkspaceHeading index="07 / Управление" title="Тарифы и промокоды" description="Матрица тарифов и промокоды сохраняются в базе. Приём оплаты и применение скидок не подключены." />
        <PromoCodesPanel
          initialPromoCodes={promoCodes.map((promo) => ({
            ...promo,
            expiresAt: promo.expiresAt?.toISOString() ?? null,
          }))}
        />
        <MonetizationPanel initialFeatures={monetizationFeatures} />
      </>}

      {active === "email" && <>
        <WorkspaceHeading index="08 / Управление" title="Письма платформы" description="Редактирование шаблонов не запускает рассылку. Тестовое письмо можно отправить в разделе «Интеграции»." />
        <EmailTemplatesPanel
          initialTemplates={emailTemplates.map((template) => ({
            ...template,
            updatedAt: template.updatedAt.toISOString(),
          }))}
        />
      </>}

      {active === "analytics" && <>
        <WorkspaceHeading index="04 / Управление" title="Аналитика" description="Данные на момент открытия страницы. Обновите её, чтобы увидеть изменения." />
        <ProductAnalyticsPanel
          usersCount={usersCount}
          sitesCount={sitesCount}
          publishedCount={publishedCount}
          guestsCount={guestsCount}
          ordersCount={ordersCount}
          paidOrdersCount={paidOrdersCount}
          templatesCount={templateCount}
          tracksCount={trackCount}
          themesCount={themeCount}
        />
      </>}

      {active === "users" && <>
        <WorkspaceHeading index="03 / Управление" title="Клиенты" description="Здесь до 100 последних профилей клиентов. Тариф можно изменить вручную. Профили с заказами защищены от удаления." />
        <UserPlansPanel
          initialUsers={managedUsers.map((user) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            subscriptionPlan: user.subscriptionPlan,
            sitesCount: user._count.weddingSites,
          }))}
        />
      </>}

      {active === "projects" && <>
        <WorkspaceHeading index="02 / Управление" title="Приглашения" description="Поиск по 100 последним проектам. Можно открыть проект, изменить статус или удалить сайт без заказов." />
        <AdminSitesPanel
          initialSites={sites.map((site) => ({
            id: site.id,
            slug: site.slug,
            ownerEmail: site.user.email,
            ownerName: site.user.name,
            partnerOneName: site.data?.partnerOneName ?? null,
            partnerTwoName: site.data?.partnerTwoName ?? null,
            status: site.status,
            guestsCount: site._count.guests,
            createdAt: site.createdAt.toLocaleDateString("ru-RU"),
          }))}
          statusLabels={statusLabels}
        />
      </>}

      {active === "settings" && <>
        <WorkspaceHeading index="09 / Управление" title="Интеграции" description="Проверяйте доступ к сервисам и настраивайте общие тексты приглашений. Сохранение ключа не подтверждает работу сервиса." />
        <SystemSettingsPanel
          initialSettings={initialSettings}
        />
        <PlatformContentPanel
          initialContent={
            (platformContent ?? {
              greetingEnabled: true,
              timelineEnabled: true,
              dressCodeEnabled: true,
              mapEnabled: true,
              rsvpEnabled: true,
              primaryButtonText: "Отправить ответ",
              footerText: "Создано на Vowly",
              errorText: "Что-то пошло не так. Попробуйте еще раз.",
            }) satisfies PlatformContentDraft
          }
        />
      </>}

      {active === "logs" && <>
        <WorkspaceHeading index="10 / Управление" title="Журнал действий" description="Последние 100 записей журнала. Здесь отражаются не все действия администраторов." />
        <AuditLogPanel
          logs={auditLogs.map((log) => ({
            ...log,
            createdAt: log.createdAt.toLocaleString("ru-RU"),
          }))}
        />
      </>}
    </AdminWorkspace>
  );
}

function number(value: number) { return new Intl.NumberFormat("ru-RU").format(value); }

function Metric({ icon: Icon, label, value, detail }: {
  icon: typeof Users; label: string; value: number; detail: string;
}) {
  return <article>
    <div><Icon size={17} aria-hidden="true"/><h3>{label}</h3></div>
    <strong>{number(value)}</strong><small>{detail}</small>
  </article>;
}

function QuickLink({ href, icon: Icon, title, detail }: {
  href: string; icon: typeof Users; title: string; detail: string;
}) {
  return <Link href={href} className={s.quickLink} prefetch={false}>
    <Icon size={17} aria-hidden="true"/><span><strong>{title}</strong><small>{detail}</small></span>
    <ArrowRight size={15} aria-hidden="true"/>
  </Link>;
}
