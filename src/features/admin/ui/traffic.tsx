"use client";

import { useEffect, useState } from "react";
import type { Traffic } from "../server/traffic";
import type { AdminMetricsDays } from "../lib/product-metrics";
import { counterId } from "@/features/analytics/metrics";
import s from "./invitation-insights.module.css";

const access = "https://oauth.yandex.ru/authorize?response_type=token&client_id=318a2683a94b49d1bb1fb84767d552d3";
const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const fmt = (n: number) => number.format(n);
const date = (value:string) => value.split("-").reverse().join(".");

function Report({ report }: { report: Traffic }) {
  const values = [
    ["Посетители", fmt(report.users)], ["Новые посетители", fmt(report.fresh)],
    ["Визиты", fmt(report.visits)], ["Просмотры", fmt(report.views)],
    ["Отказы", report.visits ? fmt(report.bounce) + "%" : "—"],
    ["Средний визит", report.visits ? fmt(Math.round(report.duration)) + " с" : "—"],
    ["Переходы к созданию", fmt(report.starts)], ["Доля визитов с переходом", report.visits ? fmt(report.rate) + "%" : "—"],
  ];
  return <>
    <dl className={s.trafficTotals}>
      {values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <p className={s.note}>С {date(report.date1)} по {date(report.date2)} МСК. Только витрина и примеры после согласия.
      Переход к созданию означает нажатие кнопки, а не сохранённый проект.{report.sampled && " Яндекс использовал выборку."}</p>
    {!report.visits ? <p role="status">За этот период Метрика пока не зафиксировала визитов.</p> :
      <div className={s.trafficLists}>
        {([["Источники", report.sources], ["Устройства", report.devices], ["Страны", report.countries]] as const).map(([title, rows]) =>
          <section key={title}>
            <h3>{title} · визиты</h3>
            {rows?.map((row, i) => <div key={i}><span>{row.name}</span><b>{fmt(row.visits)}</b></div>)}
            {!rows?.length && <p>{rows ? "Нет данных" : "Разбивка недоступна"}</p>}
          </section>)}
      </div>}
  </>;
}

export function TrafficPanel({ days }: { days: AdminMetricsDays }) {
  const [revision, refresh] = useState(0);
  const [data, setData] = useState<{ report?: Traffic; error?: string; connected?: boolean }>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/traffic?days=" + days, { signal: controller.signal, cache: "no-store" })
      .then(response => response.json())
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch(() => { if (!controller.signal.aborted) setData({ error: "Не удалось связаться с сайтом." }); });
    return () => controller.abort();
  }, [days, revision]);

  function reload() {
    setData(undefined);
    setProblem("");
    refresh(v => v + 1);
  }
  return <section className={s.sheet} aria-label="Статистика Яндекса">
    <header className={s.toolbar}>
      <h2>Яндекс Метрика</h2>
      <a target="_blank" rel="noreferrer" href={"https://metrika.yandex.ru/dashboard?id=" + counterId}>Счётчик №{counterId} ↗</a>
      {data && <button className={s.export} disabled={busy} onClick={reload}>Обновить</button>}
    </header>
    {!data && <p role="status">Загружаем отчёт…</p>}
    {data?.error && <p role="alert">{data.error}</p>}
    {data?.report && <Report report={data.report} />}
    {data && <details className={s.visits} open={!data.connected}>
      <summary>{data.connected ? "Настройки подключения" : "Подключить отчёты"}</summary>
      <form className={s.trafficForm} onSubmit={async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const token = new FormData(form).get("token");
        form.reset();
        setBusy(true);
        setProblem("");
        try {
          const response = await fetch("/api/admin/traffic", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
          });
          if (response.ok) reload();
          else setProblem((await response.json()).error);
        } catch { setProblem("Не удалось сохранить доступ. Попробуйте позже."); }
        finally { setBusy(false); }
      }}>
        <p>Получите доступ для приложения «Пара зовёт — статистика». Яндекс разрешает чтение доступных аккаунту счётчиков. Сайт запрашивает только отчёты parazovet.ru.</p>
        <a href={access} target="_blank" rel="noreferrer">Получить токен в Яндексе ↗</a>
        <label>Токен для чтения отчётов<input name="token" type="password" autoComplete="new-password" spellCheck={false} required maxLength={512} disabled={busy}/></label>
        <button type="submit" className={s.export} disabled={busy}>{busy ? "Проверяем…" : "Проверить и сохранить"}</button>
        {problem && <p role="alert">{problem}</p>}
      </form>
    </details>}
  </section>;
}
