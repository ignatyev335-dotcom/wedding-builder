"use client";

import { ChevronDown, ExternalLink, Pencil } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { projects } from "../server/directory";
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
  const { rows, search, pager, refresh, remember } = useDirectory("projects", initial, projects, filter, owner);
  return <fieldset disabled={saving} aria-busy={saving} className={s.directory} aria-label="Список приглашений">
    {owner && <DirectoryReturn section="users" target={owner}/>}
    {search("Поиск по приглашениям","Имена, почта или ссылка",{"":"Все", DRAFT:"Черновики", PUBLISHED:"Опубликованы", ARCHIVED:"Архив"})}
    <div className={s.columns} aria-hidden><span>Пара</span><span>Свадьба</span><span>Статус</span><span>Гости</span></div>
    <ul className={s.rows}>
      {rows.map(site => <li className={s.project} key={site.id}>
        <details>
          <summary className={s.line}>
            <span className={s.identity}>
              <b aria-hidden>{site.couple.split(" и ").map(name => name.trim().charAt(0)).join("·").slice(0,3)}</b>
              <span><strong>{site.couple}</strong><small>/{site.slug}</small></span>
            </span>
            <span className={s.date}>{site.weddingDate || "Нет даты"}</span>
            <span className={s.state} data-state={site.status}>{statusLabels[site.status]}</span>
            <span className={s.guests}><span>Гости · </span>{site.guestsCount}</span>
            <ChevronDown size={18} aria-hidden/>
          </summary>
          <div className={s.info}>
            <p>{site.owner || "Без аккаунта"} · Создано {site.createdAt}{site.telegram && " · Telegram включён"}</p>
            <div className={s.projectTools}>
              <Link onClick={() => remember(site.id)} href={"/admin/visual-editor?siteId=" + encodeURIComponent(site.id)} prefetch={false}>
                <Pencil size={14} aria-hidden/>Открыть черновик
              </Link>
              <a href={"/wedding/" + site.slug + (site.status === "PUBLISHED" ? "" : "?preview=1")}
                target="_blank" rel="noreferrer" aria-label={"Посмотреть: " + site.couple}>
                <ExternalLink size={16} aria-hidden/>Посмотреть
              </a>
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
