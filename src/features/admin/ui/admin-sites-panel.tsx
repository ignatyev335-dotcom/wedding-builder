"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useState } from "react";
import { projects, inspectProject } from "../server/directory";
import { DirectoryReturn, useDirectory } from "./directory-tools";
import { SiteAdminActions } from "./site-admin-actions";
import s from "./clients-directory.module.css";

export function AdminSitesPanel({ initial, owner, filter, statusLabels }: {
  filter: string;
  initial: Awaited<ReturnType<typeof projects>>;
  owner?: string;
  statusLabels: Record<"DRAFT" | "PUBLISHED" | "ARCHIVED", string>;
}) {
  const [saving, setSaving] = useState(false);
  const { rows, search, pager, refresh } = useDirectory("projects", initial, projects, filter, owner);
  return <fieldset disabled={saving} aria-busy={saving} className={s.directory} aria-label="Список приглашений">
    {owner && <DirectoryReturn section="users" target={owner}/>}
    {search("Поиск по приглашениям","Имена, почта или ссылка",{"":"Все", DRAFT:"Черновики", PUBLISHED:"Опубликованы", ARCHIVED:"Архив",
      recent:"За 7 дней", paused:"Пауза от суток", upcoming:"Свадьба в ближайшие 30 дней", past:"Свадьба прошла",
      answered:"Есть ответы", unanswered:"Опубликованы без ответов", empty:"Нет гостей", telegram:"Telegram", noPhoto:"Без загруженной обложки"})}
    <div className={s.columns} aria-hidden><span>Пара</span><span>Свадьба</span><span>Статус</span><span>Гости</span></div>
    <ul className={s.rows}>
      {rows.map(site => <li className={s.project} key={site.id}>
        <details>
          <summary className={s.line}>
            <span className={s.identity}>
              <b aria-hidden>{site.couple.split(" и ").map(name => name.trim().charAt(0)).join("·").slice(0,3)}</b>
              <span><strong>{site.couple}</strong><small>{site.design} · /{site.slug}</small></span>
            </span>
            <span className={s.date}>{site.weddingDate || "Нет даты"}</span>
            <span className={s.state} data-state={site.status}>{statusLabels[site.status]}</span>
            <span className={s.guests}><span>Гости · </span>{site.guestsCount}</span>
            <ChevronDown size={18} aria-hidden/>
          </summary>
          <div className={s.info}>
            <p>{site.owner || "Без аккаунта"} · Создано {site.createdAt}{site.telegram && " · Telegram включён"}</p>
            <dl className={s.facts}>
              {Object.entries({"Изменено":site.updated,"Публикация":site.published || "—","Ответы":String(site.answers ?? "—"),
                "Фото обложки":site.photo?"Есть":"Нет","Площадка":site.venue?"Заполнена":"Нет","Анкета":site.rsvp?"Включена":"Выключена",
                "Персональные ссылки":site.personal?"Да":"Нет","Telegram":site.telegram?"Включён":"Выключен"}).map(([k,v])=>
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            {!!site.visits.length && <details><summary>Первые открытия разделов</summary><ol>{site.visits.map(item=><li key={item}>{item}</li>)}</ol></details>}
            <div className={s.projectTools}>
              {site.status === "PUBLISHED" && <a href={"/wedding/" + site.slug + "?preview=1"} target="_blank" rel="noreferrer">
                <ExternalLink size={14} aria-hidden/>Посмотреть черновик
              </a>}
              <a href={"/wedding/" + site.slug + (site.status === "PUBLISHED" ? "" : "?preview=1")}
                target="_blank" rel="noreferrer" aria-label={"Посмотреть: " + site.couple}>
                <ExternalLink size={16} aria-hidden/>Посмотреть
              </a>
              <Review key={site.status} id={site.id} publicSlug={site.status==="PUBLISHED"?site.slug:null}/>
              <SiteAdminActions onPending={setSaving} couple={site.couple} siteId={site.id} isArchived={site.status === "ARCHIVED"}
                onStatusChange={()=>refresh()} onRemove={()=>refresh()}/>
            </div>
          </div>
        </details>
      </li>)}
    </ul>
    {pager}
  </fieldset>;
}

function Review({id,publicSlug}:{id:string;publicSlug:string|null}){
  const [result,display]=useState<Awaited<ReturnType<typeof inspectProject>>>();
  const [busy,wait]=useState(false);
  const [copy,set]=useState("");
  async function check(){
    wait(true);
    try {display(await inspectProject(id));}catch{display(null);}finally{wait(false);}
  }
  async function share(){
    const url=location.origin+"/wedding/"+encodeURIComponent(publicSlug||"");
    try{await navigator.clipboard.writeText(url);set("Скопировано");}catch{set(url);}
  }
  return <>
    {publicSlug && <button type="button" onClick={share}>{copy||"Скопировать ссылку"}</button>}
    <button type="button" disabled={busy} onClick={check}>{busy?"Проверяем…":"Проверить публикацию"}</button>
    {result!==undefined && <div role="status" className={s.review}>
      <strong>{result?.message??"Не удалось проверить проект. Обновите список."}</strong>
      {result?.history.map((row,i)=><p key={i}>{row}</p>)}
    </div>}
  </>;
}
