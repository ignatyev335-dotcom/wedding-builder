"use client";

import { Activity, ArrowRight, BookOpen, FlaskConical, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { requiresCoverPhoto } from "@/features/onboarding/lib/editorial-themes";
import { venuePlaceholder } from "../lib/invitation-insights";
import { InvitationInsights } from "../ui/invitation-insights";
import { AdminOverview } from "../ui/admin-overview";
import { getAdminOverviewLinks, type AdminOverviewPeriod } from "../lib/overview-navigation";
import { createProductMetricDays, productMetricsTimeZone, type AdminProductMetrics } from "../lib/product-metrics";
import { demoHref, type WorkspaceSection } from "../ui/workspace-nav";
import s from "../ui/workspace.module.css";
import { DemoCatalog } from "./catalog";
import { DemoProduct } from "./product";
import { DemoClients, DemoEditor, DemoProjects, demoClients, demoProjects } from "./projects";
import { emptyActions, resetDemoState, useDemoResetRevision, useDemoState } from "./state";

export function DemoNotice() {
  const [reset, setReset] = useState(false);
  return (
    <aside className={s.demoNotice} aria-label="Тестовый режим">
      <div>
        <FlaskConical size={17} aria-hidden="true"/>
        <span><strong>Тестовый режим</strong> Вымышленные данные. Изменения хранятся только в этом браузере. Настоящие проекты не меняются.</span>
      </div>
      <button type="button" onClick={() => {
        if (!window.confirm("Вернуть тестовые данные к исходному состоянию? Изменения в демо будут удалены.")) return;
        resetDemoState();
        setReset(true);
      }}><RotateCcw size={14} aria-hidden="true"/> Сбросить демо</button>
      {reset && <p role="status">Исходные тестовые данные восстановлены.</p>}
    </aside>
  );
}

type DemoContentProps = {
  active: WorkspaceSection | "editor";
  projectId?: string;
  ownerId?: string;
  period: AdminOverviewPeriod;
  sampleAsOf: string;
};

export function DemoContent(props: DemoContentProps) {
  // The reset revision is part of the demo's client store, not an admin session.
  const revision = useDemoResetRevision();
  return <DemoSection key={revision} {...props} />;
}

function DemoSection({ active, projectId, ownerId, period, sampleAsOf }: DemoContentProps) {
  switch (active) {
    case "insights": return <DemoInsights sampleAsOf={sampleAsOf} />;
    case "projects": return <DemoProjects ownerId={ownerId} />;
    case "users": return <DemoClients />;
    case "editor": return <DemoEditor projectId={projectId} />;
    case "catalog": return <DemoCatalog />;
    case "product": return <DemoProduct />;
    case "logs": return <DemoLog />;
    default: return <DemoOverview period={period} sampleAsOf={sampleAsOf} />;
  }
}

const sampleDays = [2, 6, 14, 23, 38, 53, 65, 78, 89];

function DemoInsights({ sampleAsOf }: { sampleAsOf: string }) {
  const [projects] = useDemoState("projects", demoProjects);
  const [clients] = useDemoState("clients", demoClients);
  const dates = createProductMetricDays(new Date(sampleAsOf), 180).map(point => point.date);
  const rows = projects.map((project, index) => {
    // The local editor has no design or upload fields. Keep examples stable when a new project is prepended.
    const theme = project.id === "p2" ? "FIREBIRD" : project.id === "p3" ? "VILLA_TOSCANA" : "EDITORIAL";
    const published = project.status === "PUBLISHED" ? 1 : 0;
    const drafts = project.status === "DRAFT" ? 1 : 0;
    const withPhoto = project.id === "p1" || (published && requiresCoverPhoto(theme)) ? 1 : 0;
    const venue = project.venueName.trim();
    return {
      date: dates[dates.length - 1 - sampleDays[index % sampleDays.length]],
      theme, sites: 1, published, drafts, withPhoto,
      withVenue: venue && venue !== venuePlaceholder ? 1 : 0,
      withGuests: project.guestsCount > 0 ? 1 : 0,
      withAccount: clients.some(client => client.id === project.ownerId) ? 1 : 0,
      draftsMissingPhoto: drafts && requiresCoverPhoto(theme) && !withPhoto ? 1 : 0,
      answered: published && project.guestsCount >= 2 ? 1 : 0,
      archived: project.status === "ARCHIVED" ? 1 : 0,
    };
  });
  const visits = rows.flatMap(row => {
    const common = { date:row.date, opened:1, paused:0 };
    return [
      { ...common, step:"content" as const },
      { ...common, step:"templates" as const },
      { ...common, step:"cover" as const, paused:row.drafts },
      ...(row.published ? [{ ...common, step:"publish" as const }] : []),
    ];
  });
  return <InvitationInsights demo snapshot={{ asOf: sampleAsOf, dates, rows }} visits={visits} />;
}

function DemoOverview({ period, sampleAsOf }: {
  period: AdminOverviewPeriod; sampleAsOf: string;
}) {
  const [projects] = useDemoState("projects", demoProjects);
  const [clients] = useDemoState("clients", demoClients);
  const live = projects.filter(project => project.status === "PUBLISHED").length;
  const drafts = projects.filter(project => project.status === "DRAFT").length;

  // Example history only: the demo's browser-local fixtures have no analytics event log.
  const daily = createProductMetricDays(new Date(sampleAsOf));
  const sampleBucket = (index: number) => daily[89 - sampleDays[index % sampleDays.length]];
  clients.forEach((_, index) => { sampleBucket(index).accounts++; });
  let replies = 0;
  projects.forEach((project, index) => {
    sampleBucket(index).sites++;
    const sampleReplies = project.status === "PUBLISHED" ? Math.floor(project.guestsCount / 2) : 0;
    sampleBucket(Math.max(0, index - 1)).replies += sampleReplies;
    replies += sampleReplies;
  });
  const metrics: AdminProductMetrics = {
    asOf: sampleAsOf, timeZone: productMetricsTimeZone, daily,
    totals: { accounts: clients.length, anonymousProfiles: 0, sites: projects.length, published: live, drafts,
      archived: projects.length - live - drafts, replies },
    templates: [],
  };
  return <>
    <AdminOverview {...getAdminOverviewLinks("demo")} mode="demo" period={period} health={null} metrics={metrics} />
    <section className={s.paper} aria-labelledby="sample-projects-title">
      <header><div><span className={s.folio}>Приглашения</span><h2 id="sample-projects-title">Тестовые проекты</h2></div>
        <Link href={demoHref("projects")} prefetch={false}>Все проекты <ArrowRight size={15} aria-hidden="true"/></Link></header>
      {projects.length === 0 && <p className={s.empty}>Нет проектов. Создай черновик или сбрось демо.</p>}
      {projects.slice(0, 5).map(project => (
        <Link className={s.quickLink} key={project.id} href={`${demoHref("editor")}&project=${encodeURIComponent(project.id)}`} prefetch={false}>
          <BookOpen size={16} aria-hidden="true"/><span><strong>{project.partnerOneName} и {project.partnerTwoName}</strong>
            <small>{project.guestsCount} записей гостей</small></span><ArrowRight size={15} aria-hidden="true"/>
        </Link>
      ))}
    </section>
  </>;
}

function DemoLog() {
  const [actions] = useDemoState("actions", emptyActions);
  const visible = actions.filter(item => !/^(?:Измен[её]н тариф|Тариф для|.*: тариф |Промокод |Тестовая функция|Измен[её]н шаблон письма|Telegram:|Почта:|Карты:|Метрика:)/i.test(item.description));
  const formatter = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Moscow" });
  return (
    <section className={s.paper} aria-label="Записи журнала">
      {visible.length ? visible.map(item => (
        <div key={item.id} className={s.quickLink}>
          <Activity size={16} aria-hidden="true"/>
          <span><strong>{item.description}</strong><small><time dateTime={item.at}>{formatter.format(new Date(item.at))} МСК</time></small></span>
        </div>
      )) : <p className={s.empty}>Пока ничего не меняли.</p>}
    </section>
  );
}
