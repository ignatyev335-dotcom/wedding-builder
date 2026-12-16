"use client";

import { ArrowUpRight, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { readTrafficReport, type TrafficReport } from "../lib/traffic-report";
import { workspaceHref } from "./workspace-nav";
import s from "./admin-traffic-panel.module.css";

const format = new Intl.NumberFormat("ru-RU");
const clock = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow",
});

export function AdminTrafficPanel({ mode = "live" }: { mode?: "demo" | "live" }) {
  // The public demo never mounts the reader, even if an administrator is signed in.
  if (mode === "demo") return <TrafficReportView report={{ status: "demo" }} />;
  return <ConnectedTrafficPanel />;
}

function ConnectedTrafficPanel() {
  const [report, setReport] = useState<TrafficReport>({ status: "loading" });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    // Defer one microtask so React's development mount/cleanup does not issue a second report.
    void Promise.resolve().then(async () => {
      if (!active) return;
      const next = await readTrafficReport(controller.signal);
      window.clearTimeout(timeout);
      if (active) setReport(next);
    });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [revision]);

  return <TrafficReportView report={report} onRefresh={() => {
    setReport({ status: "loading" });
    setRevision(value => value + 1);
  }} />;
}

export function TrafficReportView({ report, onRefresh }: { report: TrafficReport; onRefresh?: () => void }) {
  const loading = report.status === "loading";
  return (
    <section className={s.panel} aria-labelledby="admin-traffic-title" data-traffic-state={report.status}>
      <div className={s.header}>
        <div>
          <h2 id="admin-traffic-title">Посещаемость</h2>
          <p>Яндекс Метрика · 7 дней, включая сегодня</p>
        </div>
        {onRefresh && report.status !== "forbidden" && report.status !== "unconfigured" &&
          <button type="button" className={s.action} disabled={loading} onClick={onRefresh}>
            <RefreshCw size={15} aria-hidden="true" />
            {loading ? "Загрузка…" : report.status === "error" ? "Повторить" : "Обновить отчёт"}
          </button>}
      </div>
      <div role="status" aria-live="polite" aria-busy={loading}>
        {report.status === "ready" && <>
          <dl className={s.numbers}>
            <div><dt>Посетители</dt><dd>{format.format(report.users)}</dd></div>
            <div><dt>Визиты</dt><dd>{format.format(report.visits)}</dd></div>
            <div><dt>Просмотры</dt><dd>{format.format(report.pageviews)}</dd></div>
          </dl>
          <p className={s.source}>Счётчик №{report.counterId} · Отчёт получен в <time dateTime={report.receivedAt}>{clock.format(new Date(report.receivedAt))}</time> МСК</p>
        </>}
        {report.status === "demo" && <p className={s.message}>В демо внешний счётчик не опрашивается.</p>}
        {report.status === "loading" && <p className={s.message}>Получаем отчёт счётчика…</p>}
        {report.status === "forbidden" && <div className={s.notice}>
          <p className={s.message}>Нет доступа к отчёту. Войдите в панель заново.</p>
          <Link className={s.action} href="/admin?mode=protected" prefetch={false}>Ко входу <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>}
        {(report.status === "unconfigured" || report.status === "error") && <div className={s.notice}>
          <p className={s.message}>{report.status === "unconfigured"
            ? "Отчёт не подключён. Укажите номер счётчика и токен доступа в интеграциях."
            : "Не удалось получить отчёт. Повторите запрос или проверьте доступ к Метрике."}</p>
          <Link className={s.action} href={workspaceHref("settings")} prefetch={false}>Интеграции <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>}
      </div>
      {report.status !== "demo" && <p className={s.note}>Это данные внешнего счётчика, а не число аккаунтов. На страницы приглашений счётчик не устанавливается.</p>}
    </section>
  );
}
