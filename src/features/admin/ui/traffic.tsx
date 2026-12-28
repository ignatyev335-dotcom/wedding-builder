"use client";

import { useEffect, useState } from "react";
import type { Traffic } from "../server/traffic";
import { counterId } from "@/features/analytics/metrics";
import s from "./invitation-insights.module.css";

const access = "https://oauth.yandex.ru/authorize?response_type=token&client_id=318a2683a94b49d1bb1fb84767d552d3";
const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const fmt = (n: number) => number.format(n);
const date = (value:string) => value.split("-").reverse().join(".");

function metrics(report: Traffic) {
  return [
    ["Посетители", fmt(report.users)], ["Новые посетители", fmt(report.fresh)],
    ["Визиты", fmt(report.visits)], ["Просмотры", fmt(report.views)],
    ["Отказы", report.visits ? fmt(report.bounce) + "%" : "—"],
    ["Средний визит", report.visits ? fmt(Math.round(report.duration)) + " с" : "—"],
    ["Переходы к созданию", fmt(report.starts)], ["Доля визитов с переходом", report.visits ? fmt(report.rate) + "%" : "—"],
  ];
}

function Report({ report, previous }: { report: Traffic; previous?: Traffic | null }) {
  const [share, setShare] = useState(false);
  const values = metrics(report);
  const prior = previous && metrics(previous);
  return <>
    {previous && <p className={s.note}>Сравнение с {date(previous.date1)} – {date(previous.date2)} МСК{previous.sampled && " · выборка Яндекса"}</p>}
    {previous === null && <p role="status">Прошлый период недоступен. Ниже только выбранные даты.</p>}
    <dl className={s.trafficTotals}>
      {values.map(([label, value], i) => <div key={label}><dt>{label}</dt><dd>{value}
        {prior && <small className={s.rate}>Было {prior[i][1]}</small>}</dd></div>)}
    </dl>
    <p className={s.note}>С {date(report.date1)} по {date(report.date2)} МСК. После согласия посетителя. Журнал и инструменты учитываются с 28 декабря 2026 года.
      Переход к созданию означает нажатие кнопки, а не сохранённый проект.{report.sampled && " Яндекс использовал выборку."}</p>
    {!report.visits ? <p role="status">За этот период Метрика пока не зафиксировала визитов.</p> :
      <>
        <label className={s.sort}>Разбивка трафика
          <select value={share ? "share" : "visits"} onChange={event => setShare(event.target.value === "share")}>
            <option value="visits">Число визитов</option>
            <option value="share">Доля всех визитов</option>
          </select>
        </label>
        <p className={s.note}>До восьми самых частых значений в каждой группе.</p>
        <div className={s.trafficLists}>
          {([["Источники", report.sources], ["Устройства", report.devices], ["Страны", report.countries]] as const).map(([title, rows]) =>
            <section key={title}>
              <h3>{title} · {share ? "%" : "визиты"}</h3>
              {rows?.map((row, i) => <div key={i}><span>{row.name}</span><b>{share ? fmt(100 * row.visits / report.visits) + "%" : fmt(row.visits)}</b></div>)}
              {!rows?.length && <p>{rows ? "Нет данных" : "Разбивка недоступна"}</p>}
            </section>)}
        </div>
      </>}
  </>;
}

export function TrafficPanel({ from, to, compare }: { from:string; to:string; compare:boolean }) {
  const [revision, refresh] = useState(0);
  const [data, setData] = useState<{ report?: Traffic; previous?: Traffic | null; error?: string; connected?: boolean }>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ from, to, compare:compare ? "1" : "0" });
    fetch("/api/admin/traffic?" + query, { signal: controller.signal, cache: "no-store" })
      .then(response => response.json())
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch(() => { if (!controller.signal.aborted) setData({ error: "Не удалось связаться с сайтом." }); });
    return () => controller.abort();
  }, [from, to, compare, revision]);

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
    {data?.report && <Report report={data.report} previous={data.previous} />}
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
