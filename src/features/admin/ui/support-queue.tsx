import { prisma } from "@/lib/prisma";
import { moveTicket } from "../server/operations";
import { isState, statuses } from "../lib/operations";
import { WorkspaceHeading } from "./admin-workspace";
import s from "./workspace.module.css";

export async function SupportQueue({filter}:{filter:string}){
  const selected=isState(filter)?filter:"";
  const stats=await prisma.$queryRaw<{id:string;receipt:string;description:string;created:Date;state:string;version:string}[]>`
    WITH latest AS (
      SELECT DISTINCT ON ("targetId") "targetId",id,split_part(action,'.',2) AS state
      FROM "AdminAuditLog" WHERE "targetType"='Support' ORDER BY "targetId","createdAt" DESC,id DESC
    )
    SELECT t.id,t."targetId" AS receipt,t.description,t."createdAt" AS created,l.state,l.id AS version
    FROM "AdminAuditLog" t JOIN latest l ON t."targetId"=l."targetId"
    WHERE t."targetType"='Support' AND t.action='support.new' AND (${selected}='' OR l.state=${selected})
    ORDER BY t."createdAt" DESC LIMIT 100`;
  const href="/admin/dashboard?section=support";
  return <>
    <WorkspaceHeading index="Сервис" title="Поддержка" description="Последние 100 обращений в выборке. Найдите письмо по номеру и ответьте в почте владельца. Текст и адрес здесь не сохраняются."/>
    <div className={s.routeLinks}>
      {Object.entries({"":"Все",...statuses}).map(([key,title])=><a key={key} href={href+"&filter="+key} aria-current={key===selected?"page":undefined}>{title}</a>)}
    </div>
    <section className={s.paper}>
      {stats.length?stats.map(row=><form className={s.ticket} key={row.version} action={moveTicket}>
        <input type="hidden" name="id" value={row.id}/><input type="hidden" name="version" value={row.version}/>
        <div><strong>№ {row.receipt} · {row.description}</strong><p>{row.created.toLocaleString("ru-RU",{timeZone:"Europe/Moscow"})} МСК</p></div>
        <select aria-label={"Статус "+row.receipt} name="state" defaultValue={row.state}>{Object.entries(statuses).map(([state,title])=>
          <option value={state} key={state}>{title}</option>)}</select>
        <button className={s.editorLink}>Сохранить</button>
      </form>):<p>Обращений нет. Здесь появятся заявки, полученные после запуска журнала поддержки.</p>}
    </section>
  </>;
}
