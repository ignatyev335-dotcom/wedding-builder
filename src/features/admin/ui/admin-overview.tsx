import {
  ArrowRight, ChartNoAxesCombined, ChevronDown, Database, Eye, FlaskConical, MailCheck, PanelsTopLeft, RefreshCw, Send, Users,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  productMetricsDays,
  type AdminMetricsDay, type AdminMetricsDays, type AdminProductMetrics,
} from "@/features/admin/lib/product-metrics";
import type { AdminServiceHealth } from "@/features/admin/server/service-health";
import { designName } from "@/features/admin/lib/design-name";
import s from "./admin-overview.module.css";

export type AdminOverviewProps = {
  mode: "demo" | "live";
  period: AdminMetricsDays;
  periodHref: Record<AdminMetricsDays, string>;
  metrics: AdminProductMetrics | null;
  health: AdminServiceHealth | null;
  children?: ReactNode;
  heading?: string;
  refreshHref?: string;
  insightsHref: string;
  telegram?: string;
  attention?:{failures:number|null;openTickets:number|null;mail:number|null};
};

const periods = [7, 30, 90] as const;
const series = [
  { key: "sites", label: "Приглашения", note: "По дате создания приглашения." },
  { key: "accounts", label: "Аккаунты", note: "По дате создания профиля. Без анонимных пользователей и администраторов." },
  { key: "replies", label: "Ответы гостей", note: "По дате последнего ответа. Повторное заполнение не увеличивает итог." },
] as const;
const numberFormat = new Intl.NumberFormat("ru-RU");
const stampFormat = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});
const numbers = (n: number) => numberFormat.format(n);
const shortDate = (date: string) => date.slice(8, 10) + "." + date.slice(5, 7);

function Summary({ totals, mode }: { totals: AdminProductMetrics["totals"]; mode: AdminOverviewProps["mode"] }) {
  const values = [
    { label: "Приглашения", value: totals.sites, detail: "За всё время, с архивом", Icon: PanelsTopLeft, href: "projects" },
    { label: "Опубликовано", value: totals.published, detail: "Доступны гостям", Icon: Eye, href: "projects&filter=PUBLISHED" },
    { label: "Ответы гостей", value: totals.replies, detail: "Включая отказы", Icon: MailCheck, href: "insights" },
    { label: "Аккаунты", value: totals.accounts, detail: "Анонимных профилей: " + numbers(totals.anonymousProfiles), Icon: Users, href: "users&filter=accounts" },
  ];
  return <section className={s.summary} aria-label="Сводка по платформе">
    {values.map(({ label, value, detail, Icon, href }) => {
      const content = <><h2><Icon size={16} aria-hidden/>{label}</h2><strong>{numbers(value)}</strong><p>{detail}</p></>;
      return <article key={label}>{mode === "live"
        ? <Link href={"/admin/dashboard?section=" + href} prefetch={false}>{content}</Link>
        : content}</article>;
    })}
  </section>;
}

// Use complete seven-day buckets ending today for 90 days. The oldest one may be
// shorter. The accessible table always contains the individual Moscow dates.
function bins(days: AdminMetricsDay[], key: (typeof series)[number]["key"]) {
  const size = days.length > 30 ? 7 : 1;
  const result = [];
  for (let end = days.length; end > 0; end -= size) {
    const start = Math.max(0, end - size);
    const first = shortDate(days[start].date);
    const last = shortDate(days[end - 1].date);
    result.unshift({
      label: first === last ? first : first + "–" + last,
      value: days.slice(start, end).reduce((sum, day) => sum + day[key], 0),
    });
  }
  return result;
}

function Bars({ days, metric }: { days: AdminMetricsDay[]; metric: (typeof series)[number] }) {
  const values = bins(days, metric.key);
  const max = Math.max(0, ...values.map(day => day.value));
  if (!max) return <div data-chart={metric.key} className={s.graph}>
    <p className={s.noEvents}>Нет событий за этот период</p>
    <p className={s.note}>{metric.note}</p>
  </div>;
  const top = max < 3 ? max : Math.ceil(max / 4) * 4;
  const ticks = top < 3 ? top : 4;
  return <div data-chart={metric.key} className={s.graph}>
    <div className={s.plot} role="img" aria-label={metric.label + ": максимум " + numbers(max) +
      (days.length > 30 ? " за интервал" : " за день") + ". Подробные значения в таблице по дням."}>
      <div className={s.scale} aria-hidden="true">
        {Array.from({ length: ticks + 1 }, (_, index) => <span key={index}>{numbers(top * (ticks - index) / ticks)}</span>)}
      </div>
      <div className={s.columns} aria-hidden="true">
        <div className={s.grid}>{Array.from({ length: ticks + 1 }, (_, i) => <i key={i}/>)}</div>
        {values.map(({ value, label }) => <div key={label} className={s.column}>
          {value > 0 && <span className={s.fill} style={{ height: (100 * value / top) + "%" }}/>}
          <span className={s.tip}>{label} · {numbers(value)}</span>
        </div>)}
      </div>
      <div className={s.dates} aria-hidden="true">
        <span>{shortDate(days[0].date)}</span>
        <span>{shortDate(days[Math.floor(days.length / 2)].date)}</span>
        <span>{shortDate(days[days.length - 1].date)}</span>
      </div>
    </div>
    <p className={s.note}>{metric.note}</p>
  </div>;
}

function Dynamics({ metrics, period, periodHref, mode }: Pick<AdminOverviewProps, "period" | "periodHref" | "mode"> & { metrics: AdminProductMetrics }) {
  const days = productMetricsDays(metrics, period);
  return <section id="admin-dynamics" className={s.panel + " " + s.trend} aria-label="Динамика">
    <div className={s.head}>
      <h2>Активность за период</h2>
      <nav className={s.period} aria-label="Период графика">
        {periods.map(value => <Link key={value} href={periodHref[value]} prefetch={false} scroll={false}
          aria-current={value === period ? "page" : undefined}>{value} дней</Link>)}
      </nav>
    </div>
    {days.length ? <>
      <div className={s.switcher} role="group" aria-label="Показатель графика">
        {series.map(({ key, label }) => <label key={key} data-metric={key}>
          <input type="radio" name={"admin-graph-" + mode} value={key} aria-label={label} defaultChecked={key === "sites"} />
          <span>{label}</span>
          <strong>{numbers(days.reduce((n, d) => n + d[key], 0))}</strong>
        </label>)}
        {series.map(metric => <Bars key={metric.key} days={days} metric={metric}/>)}
      </div>
      <div className={s.chartFooter}>
        <span>{days.length > 30 ? "По 7 дней, первый период короче" : "Дневные значения"} · МСК</span>
        <span>Сегодняшний день не завершён</span>
      </div>
      <details className={s.details}>
        <summary>По дням <ChevronDown size={16} aria-hidden="true"/></summary>
        <div className={s.scroller}>
          <table aria-label="Динамика по дням">
            <thead><tr><th scope="col">Дата</th><th scope="col">Проекты</th><th scope="col">Аккаунты</th><th scope="col">Ответы</th></tr></thead>
            <tbody>{days.slice().reverse().map(day => <tr key={day.date}>
              <th scope="row"><time dateTime={day.date}>{shortDate(day.date)}</time></th>
              <td>{numbers(day.sites)}</td><td>{numbers(day.accounts)}</td><td>{numbers(day.replies)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </> : <p className={s.empty}>Нет истории за выбранный период.</p>}
  </section>;
}

function Status({ totals, mode }: Pick<AdminOverviewProps, "mode"> & {totals: AdminProductMetrics["totals"]}) {
  const { sites, published, drafts, archived } = totals;
  const statuses = [
    { name:"Черновики", value:drafts, filter:"DRAFT" },
    { name:"Опубликованы", value:published, filter:"PUBLISHED" },
    { name:"В архиве", value:archived, filter:"ARCHIVED" },
  ];
  return <section className={s.panel + " " + s.status} aria-label="Статусы приглашений">
    <h2>Приглашения</h2>
    <p className={s.note}>{sites ? numbers(published) + " опубликовано из " + numbers(sites) + " созданных." : "Приглашений пока нет."}</p>
    {sites > 0 && <div className={s.share}>
      <strong>{Math.round(published / sites * 100)}%</strong>
      <div className={s.distribution} aria-hidden>{statuses.map(row=><i key={row.filter} style={{width:row.value/sites*100+"%"}}/>)}</div>
    </div>}
    <div className={s.links}>
      {statuses.map(({ name, value, filter }) => mode === "demo"
        ? <div key={filter}>{name}<b>{numbers(value)}</b></div>
        : <Link key={filter} href={"/admin/dashboard?section=projects&filter=" + filter} prefetch={false}>
          {name}<b>{numbers(value)}</b><ArrowRight size={15} aria-hidden/>
        </Link>)}
    </div>
  </section>;
}

function TemplateRank({ metrics, href }: { metrics: AdminProductMetrics; href: string }) {
  const total = metrics.totals.sites;
  const ranked: { name: string; value: number }[] = [];
  let other = 0;
  for (const { theme, sites } of metrics.templates) {
    const name = designName(theme);
    if (!name) { other += sites; continue; }
    const group = ranked.find(row => row.name === name);
    if (group) group.value += sites;
    else ranked.push({ name, value: sites });
  }
  ranked.sort((a,b) => b.value - a.value);
  if (other) ranked.push({ name: "Другие оформления", value: other });
  return <section className={s.panel} aria-label="Шаблоны">
    <div className={s.head}><h2>Выбор дизайна</h2><Link href={href} prefetch={false} className={s.report}>Аналитика <ArrowRight size={15} aria-hidden /></Link></div>
    <p className={s.note}>Во всех приглашениях, включая архив</p>
    {total > 0 && metrics.templates.length ? <ul className={s.templates}>
      {ranked.map(({ name, value }) =>
        <li key={name}><span>{name}</span><b>{numbers(value)}</b>
          <div aria-hidden="true"><i style={{width: 100 * value / total + "%"}}/></div>
        </li>)}
    </ul> : <p className={s.empty}>{total ? "Нет данных о шаблонах." : "Здесь появятся выбранные шаблоны."}</p>}
  </section>;
}

const databaseStatus = {
  ok: "Доступна", unavailable: "Нет ответа", timeout: "Тайм-аут", unconfigured: "Не настроена",
};
function Health({ health, mode }: Pick<AdminOverviewProps, "health" | "mode">) {
  return <section id="admin-health" className={s.panel + " " + s.health} aria-label="Состояние сервиса">
    <h2>Состояние сервиса</h2>
    {mode === "demo" ? <div className={s.demoHealth}>
      <Database size={26} aria-hidden="true"/>
      <strong>В демо измерения отключены</strong>
      <p className={s.note}>Ответ базы данных и число подключений видны только администратору.</p>
    </div> : !health ? <p className={s.empty}>Нет данных о состоянии базы.</p> : <>
      <p className={s.note}>Проверка: <time dateTime={health.checkedAt}>{stampFormat.format(new Date(health.checkedAt))} МСК</time></p>
      <dl className={s.healthList}>
        <div><dt>База данных</dt><dd data-health={health.database}>{databaseStatus[health.database]}</dd></div>
        <div><dt>Размер базы</dt><dd>{health.databaseMB === null ? "Нет данных" : numbers(health.databaseMB) + " МБ"}</dd></div>
        <div><dt>Свободно на диске</dt><dd data-health={health.freeMB !== null && health.freeMB >= 2048 ? "ok" : "warning"}>
          {health.freeMB === null ? "Нет данных" : numbers(health.freeMB) + " МБ"}</dd></div>
        <div><dt>Ответ БД</dt><dd>{health.latencyMs === null ? "Нет данных" : numbers(health.latencyMs) + " мс"}</dd></div>
        <div><dt>Подключения к БД</dt><dd>{health.connections === null ? "Нет данных" : numbers(health.connections)}</dd></div>
      </dl>
      <p className={s.note}>Подключения включают фоновые и служебные. Это не число посетителей.</p>
    </>}
  </section>;
}

export function AdminOverview(props: AdminOverviewProps) {
  const { metrics, health, heading = "Обзор Пара зовёт", mode, period, periodHref, insightsHref, refreshHref } = props;
  return <div className={s.overview} data-admin-overview={mode}>
    <header className={s.heading}>
      <div>
        <h1>{heading}{mode === "demo" && <span><FlaskConical size={13} aria-hidden="true"/> Демо</span>}</h1>
        {metrics && <p>{mode === "demo" ? "Учебная сводка" : "Сводка на"} <time dateTime={metrics.asOf}>{stampFormat.format(new Date(metrics.asOf))} МСК</time></p>}
      </div>
      {refreshHref && <a href={refreshHref} className={s.refresh}><RefreshCw size={15} aria-hidden="true"/> Обновить</a>}
    </header>
    {mode === "live" && <div className={s.warnings}>
      {(!health || health.database !== "ok") && <a href="#admin-health">Проверьте доступность базы данных</a>}
      {health?.freeMB != null && health.freeMB < 2048 && <a href="#admin-health">Свободно менее 2 ГБ на диске</a>}
      {!!props.attention?.openTickets && <Link href="/admin/dashboard?section=support&filter=new">Новые обращения · {props.attention.openTickets}</Link>}
      {!!props.attention?.failures && <Link href="/admin/dashboard?section=errors">Сбои за 24 часа · {props.attention.failures}</Link>}
      {(props.attention?.mail??0)>=70 && <Link href="/admin/dashboard?section=postbox">Расход почтового лимита · {props.attention?.mail}%</Link>}
      {props.telegram === "Ошибка отправки" && <Link href="/admin/dashboard?section=telegram">Проверить отправку в Telegram</Link>}
    </div>}
    {mode === "live" && <nav className={s.services} aria-label="Состояние и отчёты">
      <a href="#admin-health"><Database size={20} aria-hidden/>База данных <b>{health ? databaseStatus[health.database] : "Нет данных"}</b><ChevronDown size={16} aria-hidden/></a>
      <Link prefetch={false} href="/admin/dashboard?section=telegram"><Send size={20} aria-hidden/>Telegram <b>{props.telegram ?? "Нет данных"}</b><ArrowRight size={16} aria-hidden/></Link>
      <Link prefetch={false} href="/admin/dashboard?section=insights&report=traffic"><ChartNoAxesCombined size={20} aria-hidden/>Яндекс Метрика <b>Открыть отчёт</b><ArrowRight size={16} aria-hidden/></Link>
    </nav>}
    {metrics ? <>
      <div className={s.gridPair}>
        <Dynamics metrics={metrics} period={period} periodHref={periodHref} mode={mode}/>
        <Status totals={metrics.totals} mode={mode}/>
      </div>
      <div className={s.gridPair + " " + s.recent}>
        {props.children}
        <TemplateRank metrics={metrics} href={insightsHref}/>
      </div>
      {mode==="live" && metrics.daily.length>=2 && <details className={s.lifetime}>
        <summary>Сегодня и вчера · МСК</summary>
        <div className={s.scroller}><table>
          <thead><tr><th>Показатель</th><th>Сегодня</th><th>Вчера</th><th>За 7 дней</th></tr></thead>
          <tbody>{series.map(({key,label})=><tr key={key}><th>{label}</th>
            <td>{metrics.daily.at(-1)?.[key]}</td><td>{metrics.daily.at(-2)?.[key]}</td>
            <td>{metrics.daily.slice(-7).reduce((sum,d)=>sum+d[key],0)}</td></tr>)}</tbody>
        </table></div>
        <p className={s.note}>Сегодняшний день не завершён, вчерашний показан целиком.</p>
      </details>}
      <details className={s.lifetime}>
        <summary>Итоги за всё время</summary>
        <Summary totals={metrics.totals} mode={mode}/>
      </details>
      <Health health={health} mode={mode}/>
    </> : <div className={s.gridPair}>
      {props.children}
      <section role="status" className={s.panel}><h2>Статистика недоступна</h2>
        <p className={s.note}>Не удалось получить сводку. Обновите страницу через минуту.</p></section>
      <Health health={health} mode={mode}/>
    </div>}
  </div>;
}
