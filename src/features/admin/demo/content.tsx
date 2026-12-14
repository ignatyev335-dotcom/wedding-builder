"use client";

import { Activity, ArrowRight, BookOpen, FlaskConical, HeartHandshake, PanelsTopLeft, RotateCcw, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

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

export function DemoContent(props: { active: WorkspaceSection | "editor"; projectId?: string }) {
  // The reset revision is part of the demo's client store, not an admin session.
  const revision = useDemoResetRevision();
  return <DemoSection key={revision} {...props} />;
}

function DemoSection({ active, projectId }: { active: WorkspaceSection | "editor"; projectId?: string }) {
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
    case "analytics": return <DemoOverview analytics />;
    default: return <DemoOverview />;
  }
}

function DemoOverview({ analytics = false }: { analytics?: boolean }) {
  const [projects] = useDemoState("projects", demoProjects);
  const [clients] = useDemoState("clients", demoClients);
  const [actions] = useDemoState("actions", emptyActions);
  const live = projects.filter(project => project.status === "PUBLISHED").length;
  const drafts = projects.filter(project => project.status === "DRAFT").length;
  const archived = projects.length - live - drafts;
  const guests = projects.reduce((total, project) => total + project.guestsCount, 0);
  const share = projects.length ? Math.round(live / projects.length * 100) : 0;
  return (
    <>
      <div className={s.overviewGrid}>
        <section className={s.publication} aria-labelledby="sample-projects-title">
          <div>
            <span className={s.folio}>Демо-проекты</span>
            <h2 id="sample-projects-title">Свадебные<br/>сайты</h2>
            <p>{live} опубликовано из {projects.length} созданных.</p>
            <Link href={demoHref("projects")} prefetch={false}>К приглашениям <ArrowRight size={16} aria-hidden="true"/></Link>
          </div>
          <div className={s.seal} aria-label={`Доля опубликованных: ${share}%`}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="52" stroke="currentColor" strokeOpacity=".24" strokeDasharray="1 3" fill="none"/>
              <circle cx="60" cy="60" r="48" stroke="currentColor" strokeOpacity=".2" fill="none"/>
              {share > 0 && <circle cx="60" cy="60" r="48" pathLength="100" stroke="currentColor" strokeWidth="2" strokeDasharray={`${share} 100`} transform="rotate(-90 60 60)" fill="none"/>}
            </svg>
            <div><strong>{share}<small>%</small></strong><span>опубликовано</span></div>
          </div>
        </section>
        <section className={s.metrics} aria-label="Сводка по тестовым данным">
          {([
            [Users, "Клиенты", clients.length, "Вымышленные профили"],
            [HeartHandshake, "Записи гостей", guests, "По всем тестовым проектам"],
            [Activity, "Действия", actions.length, "Записи локального журнала"],
          ] as const).map(([Icon, name, value, hint]) => (
            <article key={name}><div><Icon size={17} aria-hidden="true"/><h3>{name}</h3></div><strong>{value}</strong><small>{hint}</small></article>
          ))}
        </section>
      </div>
      {analytics ? (
        <section className={s.paper} aria-label="Статусы тестовых проектов">
          <header><h2>Статусы приглашений</h2></header>
          {([["Опубликованы",live],["Черновики",drafts],["В архиве",archived]] as const).map(([label,count]) => (
            <div className={s.quickLink} key={label}>
              <BookOpen size={16} aria-hidden="true"/><strong>{label}</strong><strong>{count}</strong>
            </div>
          ))}
        </section>
      ) : (
        <div className={s.bottomGrid}>
          <section className={s.paper}>
            <header><div><span className={s.folio}>Приглашения</span><h2>Тестовые проекты</h2></div>
              <Link href={demoHref("projects")} prefetch={false}>Все проекты <ArrowRight size={15} aria-hidden="true"/></Link></header>
            {projects.length === 0 && <p className={s.empty}>Нет проектов. Создай черновик или сбрось демо.</p>}
            {projects.slice(0,5).map(project => (
              <Link className={s.quickLink} key={project.id} href={`${demoHref("editor")}&project=${encodeURIComponent(project.id)}`} prefetch={false}>
                <BookOpen size={16} aria-hidden="true"/>
                <span><strong>{project.partnerOneName} и {project.partnerTwoName}</strong><small>{project.guestsCount} записей гостей</small></span>
                <ArrowRight size={15} aria-hidden="true"/>
              </Link>
            ))}
          </section>
          <section className={s.paper}>
            <header><div><span className={s.folio}>Быстрый доступ</span><h2>Что попробовать</h2></div></header>
            <Link href={demoHref("editor")} className={s.quickLink} prefetch={false}>
              <PanelsTopLeft size={17} aria-hidden="true"/><span><strong>Редактор приглашений</strong><small>Измени детали и проверь предпросмотр</small></span><ArrowRight size={15} aria-hidden="true"/>
            </Link>
            <Link href={demoHref("catalog")} className={s.quickLink} prefetch={false}>
              <BookOpen size={17} aria-hidden="true"/><span><strong>Материалы студии</strong><small>Попробуй добавить свою заготовку</small></span><ArrowRight size={15} aria-hidden="true"/>
            </Link>
          </section>
        </div>
      )}
    </>
  );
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
