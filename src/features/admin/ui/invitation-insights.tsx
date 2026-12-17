"use client";

import { useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { invitationCsv, invitationReport, type InvitationSnapshot } from "../lib/invitation-insights";
import type { AdminMetricsDays } from "../lib/product-metrics";
import s from "./invitation-insights.module.css";

const format = new Intl.NumberFormat("ru-RU");
const pct = new Intl.NumberFormat("ru-RU", { style: "percent", maximumFractionDigits: 1 });
const date = (day: string) => day.split("-").reverse().join(".");
const themeName = (code: string) => selectableEditorialThemes.find(theme => theme.code === code)?.name ?? "Другие шаблоны";
const stages = [["sites", "Создано"], ["published", "Опубликовано"], ["answered", "С ответами гостей"]] as const;
const share = (n: number, total: number) => total ? pct.format(n / total) : "Нет данных";

function delta(current: number, previous: number) {
  const diff = current - previous;
  return diff > 0 ? "+" + format.format(diff) : format.format(diff);
}

function download(report: ReturnType<typeof invitationReport>, demo: boolean) {
  const url = URL.createObjectURL(new Blob([invitationCsv(report)], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `vowly-${demo ? "demo-" : ""}templates-${report.start}-${report.end}.csv`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function InvitationInsights({ snapshot, demo = false }: { snapshot: InvitationSnapshot | null; demo?: boolean }) {
  const [days, setDays] = useState<AdminMetricsDays>(30);
  const [sort, setSort] = useState<"sites" | "published" | "answered" | "drafts">("sites");
  if (!snapshot) return <section className={s.root}>
    <h1>Аналитика</h1>
    <p role="alert">Не удалось загрузить статистику приглашений.</p>
    <button className={s.export} onClick={() => location.reload()}><RefreshCw size={16}/>Повторить</button>
  </section>;
  const report = invitationReport(snapshot, days, themeName);
  const { current, previous, templates } = report;
  const time = new Intl.DateTimeFormat("ru-RU", { timeZone:"Europe/Moscow", hour:"2-digit", minute:"2-digit" });
  return <section className={s.root}>
    <header className={s.toolbar}>
      <div>
        <h1>Аналитика</h1>
        <p>{demo ? "Вымышленные данные" : "Срез на " + time.format(new Date(snapshot.asOf)) + " МСК"} · {date(report.start)} – {date(report.end)}</p>
      </div>
      <div className={s.period} role="group" aria-label="Период создания приглашений">
        {([7, 30, 90] as const).map(n => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} дней</button>)}
      </div>
    </header>
    <div className={s.hero} aria-live="polite">
      <div>
        <h2>Доля публикаций</h2>
        <strong>{share(current.published, current.sites)}</strong>
        <p>Прошлый период: {share(previous.published, previous.sites).toLowerCase()}</p>
      </div>
      <dl>
        {stages.map(([key, title]) => <div key={key}>
          <dt>{title}</dt>
          <dd>{format.format(current[key])}
            <span aria-label="Изменение к прошлому периоду">{delta(current[key], previous[key])}</span>
          </dd>
          <div className={s.track} aria-hidden><i style={{width: !current.sites ? "0%" : current[key] * 100 / current.sites + "%"}}/></div>
        </div>)}
      </dl>
    </div>
    <p className={s.note}>Сравнение с {date(report.previousStart)} – {date(report.previousEnd)}. Считаем по дате создания и текущему статусу.
      Сегодняшний день ещё не завершён. В последней строке только опубликованные приглашения хотя бы с одним ответом.</p>
    <section className={s.sheet}>
      <header className={s.toolbar}>
        <h2>По шаблонам</h2>
        <button className={s.export} disabled={!templates.length} onClick={() => download(report, demo)}>
          <Download size={16} aria-hidden/>Скачать CSV
        </button>
      </header>
      <label className={s.sort}>Сначала больше
        <select value={sort} onChange={event => setSort(event.target.value as typeof sort)}>
          <option value="sites">созданных</option>
          <option value="published">опубликованных</option>
          <option value="answered">с ответами</option>
          <option value="drafts">черновиков</option>
        </select>
      </label>
      <div className={s.columns} aria-hidden>
        <span>Шаблон</span><span>Создано</span><span>Черновики</span><span>В архиве</span><span>Опубликовано</span><span>С ответами</span>
      </div>
      {templates.sort((a,b) => b.current[sort] - a.current[sort]).map(row => (
        <article className={s.row} key={row.name}>
          <h3>{row.name}</h3>
          {([["sites","Создано"], ["drafts","Черновики"], ["archived","В архиве"], ["published","Опубликовано"], ["answered","С ответами"]] as const)
            .map(([key,title]) => <div key={key}>
              <span>{title}</span>
              <b>{format.format(row.current[key])}</b>
              <small>было {format.format(row.previous[key])}</small>
            </div>)}
        </article>
      ))}
      {!templates.length && <p role="status">За оба периода нет новых приглашений.</p>}
      <p className={s.note}>Указан текущий шаблон каждого проекта. «Было» относится к приглашениям, созданным за предыдущие {days} дней. В CSV включены оба периода.</p>
    </section>
  </section>;
}
