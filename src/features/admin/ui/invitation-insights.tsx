"use client";

import { studioSteps, type VisitDay } from "@/features/studio/visits";
import { TrafficPanel } from "./traffic";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ImageOff, RefreshCw } from "lucide-react";
import { designName } from "@/features/admin/lib/design-name";
import {
  creationStages, invitationCsv, invitationReport, invitationShare, type InvitationCounts, type InvitationSnapshot,
} from "../lib/invitation-insights";
import type { AdminMetricsDays } from "../lib/product-metrics";
import s from "./invitation-insights.module.css";

const format = new Intl.NumberFormat("ru-RU");
const date = (day: string) => day.split("-").reverse().join(".");
const themeName = (code: string) => designName(code) ?? "Другие шаблоны";
const summary = [["sites", "Создано"], ["published", "Опубликовано"], ["answered", "С ответами гостей"]] as const;
const stageNotes = {
  sites: "Обязательный шаг",
  withPhoto: "Обязательно для части шаблонов",
  withVenue: "Необязательно",
  withGuests: "Необязательно",
  withAccount: "Необязательно",
  published: "Доступны гостям сейчас",
  answered: "Только опубликованные",
};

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

function ShareBar({ count, total }: { count: number; total: number }) {
  return <div className={s.track} aria-hidden><i style={{ width: (total ? count * 100 / total : 0) + "%" }}/></div>;
}

function CreationStages({ counts }: { counts: InvitationCounts }) {
  const { sites, drafts, draftsMissingPhoto } = counts;
  return <section className={s.sheet} aria-labelledby="creation-stages">
    <h2 id="creation-stages">Этапы создания</h2>
    <p className={s.stageIntro}>Это срез текущего состояния, а не история переходов.
      Доли считаем от всех проектов, созданных за выбранный период, а не от предыдущего этапа.</p>
    {!sites ? <p className={s.note} role="status">За этот период проекты не создавали.</p> : <>
      <table className={s.stageTable} aria-labelledby="creation-stages">
        <thead><tr><th scope="col">Этап</th><th scope="col">Проектов</th><th scope="col">Доля</th></tr></thead>
        <tbody>
          {creationStages.map(([key, title]) => (
            <tr key={key}>
              <th scope="row"><div className={s.stageLabel}>{title}<small>{stageNotes[key]}</small></div></th>
              <td>{format.format(counts[key])}</td>
              <td><div className={s.stageShare}>
                <ShareBar count={counts[key]} total={sites} />
                {invitationShare(counts[key], sites)}
              </div></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={s.missingPhoto} data-missing={draftsMissingPhoto > 0}>
        <ImageOff size={20} aria-hidden />
        <h3>Черновики без обязательного фото</h3>
        <strong>{format.format(draftsMissingPhoto)}{drafts > 0 && <small> из {format.format(drafts)}</small>}</strong>
        <p>{draftsMissingPhoto ? "Для публикации этих проектов нужно добавить своё фото обложки."
          : drafts ? "Во всех черновиках с обязательным фото обложка уже есть." : "В этом периоде нет черновиков."}</p>
      </div>
      <p className={s.note}>Для площадки достаточно названия или адреса. Гостей и ответы считаем один раз на проект.
        Аккаунт учитываем, если проект сейчас принадлежит зарегистрированному пользователю.</p>
    </>}
  </section>;
}

function Visits({ data, start }: { data: VisitDay[] | null; start: string }) {
  if (!data) return <p role="status">Не удалось загрузить посещения разделов.</p>;
  const period = data.filter(row => row.date >= start);
  const projects = Object.entries(studioSteps).map(([key, name]) => {
    const rows = period.filter(row => row.step === key);
    return { name, opened: rows.reduce((n, r) => n + r.opened, 0), paused: rows.reduce((n, r) => n + r.paused, 0) };
  });
  return <details className={s.visits}>
    <summary>Какие разделы открывали</summary>
    <p className={s.stageIntro}>Для проектов, созданных за период. Каждый раздел засчитывается один раз на проект.
      В последней колонке указан последний новый раздел у черновиков без правок приглашения и новых этапов за сутки.
      Возвраты не учитываются. До запуска отслеживания посещения не записывались.</p>
    {!period.length ? <p>Открытий за этот период пока нет.</p> :
      <table className={s.stageTable} aria-label="Открытия разделов">
        <thead><tr><th scope="col">Раздел</th><th scope="col">Открыли</th><th scope="col">Пауза 24 ч</th></tr></thead>
        <tbody>{projects.map(row => <tr key={row.name}>
          <th scope="row">{row.name}</th><td>{format.format(row.opened)}</td><td>{format.format(row.paused)}</td>
        </tr>)}</tbody>
      </table>}
  </details>;
}

export function InvitationInsights({ snapshot, visits, demo = false, traffic = false, period = 30 }: {
  snapshot: InvitationSnapshot | null; visits: VisitDay[] | null; demo?: boolean; traffic?: boolean; period?: AdminMetricsDays;
}) {
  const router = useRouter();
  const [days, setDays] = useState<AdminMetricsDays>(period);
  function selectTraffic(next:boolean) {
    if (traffic !== next) router.push("/admin/dashboard?section=insights&period=" + days + (next ? "&report=traffic" : ""));
  }
  const [sort, setSort] = useState<SortKey>("sites");
  const report = snapshot ? invitationReport(snapshot, days, themeName) : null;
  const time = new Intl.DateTimeFormat("ru-RU", { timeZone:"Europe/Moscow", hour:"2-digit", minute:"2-digit" });
  return <section className={s.root}>
    <header className={s.toolbar}>
      <div>
        <h1>Аналитика</h1>
        {snapshot && report ? <p>{demo ? "Вымышленные данные" : "Срез на " + time.format(new Date(snapshot.asOf)) + " МСК"} · {date(report.start)} – {date(report.end)}</p>
          : traffic && <p>Посещения главной и примеров приглашений</p>}
      </div>
      <div className={s.period} role="group" aria-label={traffic ? "Период отчёта" : "Период создания приглашений"}>
        {([7, 30, 90] as const).map(n => <button key={n} aria-pressed={days === n} onClick={() => {
          setDays(n);
          if (!demo) {
            const url = new URL(location.href);
            url.searchParams.set("period", String(n));
            window.history.replaceState(null, "", url);
          }
        }}>{n} дней</button>)}
      </div>
    </header>
    {!demo && <div className={s.trafficTabs} role="group" aria-label="Отчёты">
      <button aria-pressed={!traffic} onClick={() => selectTraffic(false)}>Приглашения</button>
      <button aria-pressed={traffic} onClick={() => selectTraffic(true)}>Яндекс Метрика</button>
    </div>}
    {traffic ? <TrafficPanel days={days} key={days}/> : report
      ? <ProjectReport report={report} days={days} visits={visits} demo={demo} sort={sort} setSort={setSort}/>
      : <div className={s.sheet}>
          <p role="alert">Не удалось загрузить статистику приглашений.</p>
          <button className={s.export} onClick={() => location.reload()}><RefreshCw size={16}/>Повторить</button>
        </div>}
  </section>;
}

type SortKey = "sites" | "published" | "answered" | "drafts";
function ProjectReport({ report, days, visits, demo, sort, setSort }: {
  report: ReturnType<typeof invitationReport>; days: AdminMetricsDays; visits: VisitDay[] | null;
  demo:boolean; sort:SortKey; setSort:(key:SortKey)=>void;
}) {
  const { current, previous, templates } = report;
  return <>
    <div className={s.hero} aria-live="polite">
      <div>
        <h2>Доля публикаций</h2>
        <strong>{invitationShare(current.published, current.sites) || "Нет данных"}</strong>
        <p>Прошлый период: {invitationShare(previous.published, previous.sites) || "нет данных"}</p>
      </div>
      <dl>
        {summary.map(([key, title]) => <div key={key}>
          <dt>{title}</dt>
          <dd>{format.format(current[key])}
            <span aria-label="Изменение к прошлому периоду">{delta(current[key], previous[key])}</span>
          </dd>
          <ShareBar count={current[key]} total={current.sites} />
        </div>)}
      </dl>
    </div>
    <p className={s.note}>Сравнение с {date(report.previousStart)} – {date(report.previousEnd)}. Считаем по дате создания и текущему статусу.
      Сегодняшний день ещё не завершён.</p>
    <CreationStages counts={current} />
    <Visits data={visits} start={report.start} />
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
      <p className={s.note}>Указан текущий шаблон каждого проекта. «Было» относится к приглашениям, созданным за предыдущие {days} дней.
        В CSV есть все этапы и их доли по каждому шаблону за оба периода.</p>
    </section>
  </>;
}
