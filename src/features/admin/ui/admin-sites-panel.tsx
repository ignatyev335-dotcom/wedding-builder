"use client";

import { ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { projects } from "../server/directory";
import { useDirectory } from "./directory-tools";
import { SiteAdminActions } from "./site-admin-actions";
import s from "./clients-directory.module.css";

export function AdminSitesPanel({ initial, owner, statusLabels }: {
  initial: Awaited<ReturnType<typeof projects>>;
  owner?: string;
  statusLabels: Record<"DRAFT" | "PUBLISHED" | "ARCHIVED", string>;
}) {
  const { rows, search, pager, refresh } = useDirectory(initial, projects, owner);
  return <section className={s.directory} aria-label="Список приглашений">
    {search("Поиск по приглашениям","Имена пары, почта или адрес",{"":"Все", ...statusLabels})}
    <ul className={s.rows}>
      {rows.map(site => <li className={s.project} key={site.id}>
        <div className={s.identity}><span>
          <strong>{site.couple}</strong>
          <small>{site.owner || "Без аккаунта"} · {site.createdAt}</small>
          <small>Гостей: {site.guestsCount}{site.telegram && " · Telegram"}</small>
        </span></div>
        <span className={s.projectCount} data-state={site.status}>{statusLabels[site.status]}</span>
        <div className={s.projectTools}>
          <Link href={"/admin/visual-editor?siteId=" + encodeURIComponent(site.id)} prefetch={false}>
            <Pencil size={14} aria-hidden/>Редактор
          </Link>
          <a href={"/wedding/" + site.slug + (site.status === "PUBLISHED" ? "" : "?preview=1")}
            target="_blank" rel="noreferrer" aria-label={"Посмотреть: " + site.couple}>
            <ExternalLink size={16} aria-hidden/>
          </a>
          <SiteAdminActions siteId={site.id} isArchived={site.status === "ARCHIVED"}
            onStatusChange={()=>refresh()} onRemove={()=>refresh()}/>
        </div>
      </li>)}
    </ul>
    {pager}
  </section>;
}
