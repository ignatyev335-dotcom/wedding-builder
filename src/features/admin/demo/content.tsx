"use client";

import { Activity, ArrowRight, BookOpen, FlaskConical, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AdminOverview } from "../ui/admin-overview";
import { getAdminOverviewLinks, type AdminOverviewPeriod } from "../lib/overview-navigation";
import { createProductMetricDays, productMetricsTimeZone, type AdminProductMetrics } from "../lib/product-metrics";
import { demoHref, type WorkspaceSection } from "../ui/workspace-nav";
import s from "../ui/workspace.module.css";
import { DemoCatalog, DemoCommerce } from "./catalog";
import { DemoEmail, DemoProduct, DemoSettings } from "./product";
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
  period: AdminOverviewPeriod;
  sampleAsOf: string;
};

export function DemoContent(props: DemoContentProps) {
  // The reset revision is part of the demo's client store, not an admin session.
  const revision = useDemoResetRevision();
  return <DemoSection key={revision} {...props} />;
}

function DemoSection({ active, projectId, period, sampleAsOf }: DemoContentProps) {
  switch (active) {
    case "projects": return <DemoProjects />;
    case "users": return <DemoClients />;
    case "editor": return <DemoEditor projectId={projectId} />;
    case "catalog": return <DemoCatalog />;
    case "product": return <DemoProduct />;
    case "monetization": return <DemoCommerce />;
    case "email": return <DemoEmail />;
    case "settings": return <DemoSettings />;
    case "logs": return <DemoLog />;
    case "analytics": return <DemoOverview analytics period={period} sampleAsOf={sampleAsOf} />;
    default: return <DemoOverview period={period} sampleAsOf={sampleAsOf} />;
  }
}

function DemoOverview({ analytics = false, period, sampleAsOf }: {
  analytics?: boolean; period: AdminOverviewPeriod; sampleAsOf: string;
}) {
  const [projects] = useDemoState("projects", demoProjects);
  const [clients] = useDemoState("clients", demoClients);
  const live = projects.filter(project => project.status === "PUBLISHED").length;
  const drafts = projects.filter(project => project.status === "DRAFT").length;

  // Example history only: the demo's browser-local fixtures have no analytics event log.
  const daily = createProductMetricDays(new Date(sampleAsOf));
  const sampleDays = [2, 6, 14, 23, 38, 53, 65, 78, 89];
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
  const links = getAdminOverviewLinks("demo");
  const periodHref = analytics
    ? { 7: `${demoHref("analytics")}&period=7`, 30: `${demoHref("analytics")}&period=30`, 90: `${demoHref("analytics")}&period=90` }
    : links.periodHref;

  return <>
    <AdminOverview mode="demo" heading={analytics ? "Аналитика" : undefined} period={period}
      periodHref={periodHref} health={null} metrics={metrics} quickLinks={analytics ? undefined : links.quickLinks} />
    {!analytics && <section className={s.paper} aria-labelledby="sample-projects-title">
      <header><div><span className={s.folio}>Приглашения</span><h2 id="sample-projects-title">Тестовые проекты</h2></div>
        <Link href={demoHref("projects")} prefetch={false}>Все проекты <ArrowRight size={15} aria-hidden="true"/></Link></header>
      {projects.length === 0 && <p className={s.empty}>Нет проектов. Создай черновик или сбрось демо.</p>}
      {projects.slice(0, 5).map(project => (
        <Link className={s.quickLink} key={project.id} href={`${demoHref("editor")}&project=${encodeURIComponent(project.id)}`} prefetch={false}>
          <BookOpen size={16} aria-hidden="true"/><span><strong>{project.partnerOneName} и {project.partnerTwoName}</strong>
            <small>{project.guestsCount} записей гостей</small></span><ArrowRight size={15} aria-hidden="true"/>
        </Link>
      ))}
    </section>}
  </>;
}

function DemoLog() {
  const [actions] = useDemoState("actions", emptyActions);
  const formatter = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Moscow" });
  return (
    <section className={s.paper} aria-label="Записи журнала">
      <header><h2>Последние действия</h2></header>
      {actions.length ? actions.map(item => (
        <div key={item.id} className={s.quickLink}>
          <Activity size={16} aria-hidden="true"/>
          <span><strong>{item.description}</strong><small><time dateTime={item.at}>{formatter.format(new Date(item.at))} МСК</time></small></span>
        </div>
      )) : <p className={s.empty}>Пока ничего не меняли.</p>}
    </section>
  );
}
