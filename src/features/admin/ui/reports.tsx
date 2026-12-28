import {freemem,totalmem,availableParallelism,loadavg} from "node:os";
import {prisma} from "@/lib/prisma";
import {articles,tools} from "@/features/planning/catalog";
import {selectableEditorialThemes} from "@/features/onboarding/lib/editorial-themes";
import {getAdminProductMetrics} from "../server/product-metrics";
import {getAdminServiceHealth} from "../server/service-health";
import {listCanvases} from "../server/template-layout";
import {designName} from "../lib/design-name";
import {createProductMetricDays} from "../lib/product-metrics";
import {WorkspaceHeading} from "./admin-workspace";
import {workspaceHref} from "./workspace-nav";
import {TrafficDetails} from "./traffic";
import {ReportTable} from "./report-table";
import s from "./workspace.module.css";

const format=new Intl.DateTimeFormat("ru-RU",{dateStyle:"short",timeZone:"Europe/Moscow"});
const num=(n:number)=>n.toLocaleString("ru-RU");
const ratio=(part:number,total:number)=>total?Math.round(part/total*100)+"%":"—";
const mb=(bytes:number)=>num(Math.round(bytes/1048576))+" МБ";

function Facts({values}:{values:Record<string,string|number>}){
  return <dl className={s.statistics}>{Object.entries(values).map(([label,value])=>
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
export async function Templates(){
  const [canvases,metrics]=await Promise.all([listCanvases(),getAdminProductMetrics()]);
  const rows=[...selectableEditorialThemes.map(({slug,name})=>({slug,name,custom:false})),
    ...Object.entries(canvases).map(([slug,v])=>({slug,name:v.name,custom:true}))];
  return <>
    <WorkspaceHeading index="Работа" title="Шаблоны" description="Откройте макет, чтобы изменить блоки, проверить вёрстку или создать новый дизайн."/>
    <ReportTable title="Библиотека" columns={["Название","Коллекция","В проектах"]} rows={rows.map(({slug,name,custom})=>({
      cells:[name,custom?"Своя":"Основная",custom?"—":metrics.templates.filter(t=>designName(t.theme)===name).reduce((n,t)=>n+t.sites,0)],
      links:[
        {title:"Редактор",href:"/admin/templates/"+slug},
        ...(!custom?[{title:"Пример",href:"/demo/"+slug}]:[]),
        ...(!custom && metrics.templates.some(t=>designName(t.theme)===name)?[{title:"Статистика",href:workspaceHref("insights")+"&period=90&template="+encodeURIComponent(name)}]:[]),
      ],
    }))}/>
  </>;
}

export async function Weddings(){
  const [months,stats]=await Promise.all([
    prisma.$queryRaw<{month:string;sites:number;published:number;lead:number|null}[]>`
      SELECT to_char(d."weddingDate",'YYYY-MM') AS month, count(*)::int AS sites,
        count(*) FILTER(WHERE w.status='PUBLISHED')::int AS published,
        round(avg(d."weddingDate"::date - (w."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Moscow')::date))::int AS lead
      FROM "WeddingSite" w JOIN "WeddingData" d ON d."weddingSiteId"=w.id
      WHERE w.status!='ARCHIVED' GROUP BY 1 ORDER BY 1 DESC`,
    prisma.$queryRaw<{sites:number;alerts:number;personal:number;guests:number;answers:number;forms:number}[]>`
      WITH sites AS (SELECT id,"telegramAlerts","personalLinks","rsvpEnabled" FROM "WeddingSite" WHERE status='PUBLISHED')
      SELECT count(*)::int AS sites, count(*) FILTER (WHERE "telegramAlerts")::int AS alerts,
        count(*) FILTER (WHERE "personalLinks")::int AS personal,count(*) FILTER (WHERE "rsvpEnabled")::int AS forms,
        (SELECT count(*)::int FROM "Guest" g JOIN sites s ON s.id=g."weddingSiteId") AS guests,
        (SELECT count(g."respondedAt")::int FROM "Guest" g JOIN sites s ON s.id=g."weddingSiteId") AS answers
      FROM sites`,
  ]);
  const [v]=stats;
  return <>
    <WorkspaceHeading index="Аналитика" title="Свадьбы и гости" description="В опубликованных приглашениях за всё время. Ответом считается и отказ."/>
    <Facts values={{"Опубликовано":v.sites,"С анкетой":v.forms,"С личными ссылками":v.personal,"С Telegram":v.alerts,"Записей гостей":v.guests,"Ответили":v.answers,"Доля ответов":ratio(v.answers,v.guests)}}/>
    <div className={s.routeLinks}>{[["upcoming","Ближайшие 30 дней"],["past","Прошедшие свадьбы"],["unanswered","Ждут первого ответа"],["answered","С ответами"]].map(([key,title])=>
      <a key={key} href={workspaceHref("projects")+"&filter="+key}>{title} →</a>)}</div>
    <ReportTable title="По дате свадьбы без архива" columns={["Месяц","Проектов","Опубликовано","Дней от создания до свадьбы в среднем"]}
      rows={months.map(m=>({cells:[m.month,m.sites,m.published,m.lead??"—"]}))}/>
  </>;
}

export async function ContentStats({journal,period}:{journal:boolean;period:number}){
  const dates=createProductMetricDays(new Date(),period);
  const from=dates[0].date,to=dates[dates.length-1].date;
  const since=new Date(from+"T00:00:00+03:00");
  const stats=journal?[]:await prisma.$queryRaw<{slug:string;people:number;files:number;recent:number;updated:Date}[]>`
    SELECT regexp_replace(tool,'^project:[^:]+:','') AS slug,count(DISTINCT "userId")::int AS people,
      count(*)::int AS files,count(*) FILTER (WHERE "updatedAt">=${since})::int AS recent,max("updatedAt") AS updated
    FROM "PlanningTool" GROUP BY 1`;
  const href=workspaceHref(journal?"articles":"tools");
  return <>
    <WorkspaceHeading index="Аналитика" title={journal?"Статьи и поиск":"Свадебные инструменты"}
      description={journal?"Публикации, их адреса и визиты, начавшиеся со статьи.":"Сохранения в аккаунтах за всё время. Локальные расчёты без сохранения сюда не входят."}>
      <div className={s.routeLinks}>{[7,30,90].map(n=><a key={n} aria-current={n===period?"page":undefined} href={href+"&period="+n}>{n} дней</a>)}</div>
    </WorkspaceHeading>
    {journal && <div className={s.routeLinks}>
      <a href="https://webmaster.yandex.ru/" target="_blank" rel="noreferrer">Яндекс Вебмастер ↗</a>
      <a href="https://search.google.com/search-console?resource_id=https%3A%2F%2Fparazovet.ru%2F" target="_blank" rel="noreferrer">Google Search Console ↗</a>
      <a href={workspaceHref("traffic")+"&group=lastSearchEngineRoot&period="+period}>Переходы из поиска →</a>
    </div>}
    <section className={s.paper}><TrafficDetails key={href+period} initial="startURL" prefix={journal?"/articles/":"/tools/"} from={from} to={to}/></section>
    {journal?<ReportTable title="Журнал" columns={["Статья","Тема","Опубликована","Обновлена"]} rows={articles.map(a=>({
      cells:[a.title,a.topic,a.published,a.modified??"—"],links:[{title:"Читать",href:"/articles/"+a.slug}],
    }))}/>:<ReportTable title="Расчёты" columns={["Инструмент","Профили","Сохранённые планы","Обновлено за "+period+" дн.","Последняя правка"]}
      rows={tools.map(t=>{
        const row=stats.find(r=>r.slug===t.slug);
        return {cells:[t.title,row?.people??0,row?.files??0,row?.recent??0,row?format.format(row.updated):"—"],links:[{title:"Открыть",href:"/tools/"+t.slug}]};
      })}/>}
  </>;
}

export async function HealthReport(){
  const health=await getAdminServiceHealth();
  const processInfo=process.memoryUsage();
  const now=new Date();
  const load=loadavg();
  const checkups=health.database==="ok"?await prisma.$queryRaw<{name:string;size:number;rows:number}[]>`
    SELECT relname AS name,round(pg_total_relation_size(relid)/1048576.0,2)::float8 AS size,n_live_tup::float8 AS rows
    FROM pg_stat_user_tables WHERE schemaname=current_schema() ORDER BY pg_total_relation_size(relid) DESC LIMIT 20`.catch(()=>null):null;
  return <>
    <WorkspaceHeading index="Система" title="Состояние сервиса" description={"Проверено "+now.toLocaleString("ru-RU",{timeZone:"Europe/Moscow"})+" МСК"}>
      <a href={workspaceHref("health")} className={s.editorLink}>Проверить снова</a>
    </WorkspaceHeading>
    <Facts values={{"База данных":health.database==="ok"?"Доступна":"Нет связи","Размер базы":health.databaseMB===null?"—":num(health.databaseMB)+" МБ",
      "Ответ базы":health.latencyMs===null?"—":health.latencyMs+" мс","Подключения":health.connections??"—","Свободно на диске":health.freeMB===null?"—":num(health.freeMB)+" МБ"}}/>
    <section className={s.paper}><h2>Приложение</h2><p>Показатели процесса и видимой ему системы. Значения внутри контейнера могут отличаться от лимитов VPS.</p>
      <Facts values={{"Работает, мин":num(Math.floor(process.uptime()/60)),"Память процесса":mb(processInfo.rss),
        "Свободно памяти":mb(freemem()),"Всего памяти":mb(totalmem()),"Доступно ядер":availableParallelism(),
        "Нагрузка · 1 / 5 / 15 мин":process.platform==="win32"?"—":load.map(n=>n.toFixed(2)).join(" / ")}}/>
    </section>
    {checkups && <ReportTable title="Крупнейшие таблицы" columns={["Таблица","МБ с индексами","Строк, оценка"]} rows={checkups.map(r=>({cells:[r.name,r.size,r.rows]}))}/>}
  </>;
}
