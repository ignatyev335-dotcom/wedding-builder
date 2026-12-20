"use client";

import { useState } from "react";
import { FileClock } from "lucide-react";

import s from "./workspace.module.css";

export type AdminAuditLogRow = {
  id: string;
  actorEmail: string | null;
  targetType: string;
  targetId: string | null;
  description: string;
  createdAt: string;
};

export function AuditLogPanel({ logs }: { logs: AdminAuditLogRow[] }) {
  const [filter, select] = useState("");
  const [query, search] = useState("");
  const visible = logs.filter(log => {
    if (filter ? log.targetType !== filter : log.targetType === "Прежняя панель") return false;
    return [log.actorEmail, log.description, log.createdAt, log.targetId].join(" ")
      .toLocaleLowerCase("ru-RU").includes(query.trim().toLocaleLowerCase("ru-RU"));
  });
  return <section className={s.paper} aria-label="Записи журнала">
    <div className={s.auditTools}>
      <input type="search" aria-label="Поиск в журнале" placeholder="Действие, дата или почта" value={query} onChange={e => search(e.target.value)}/>
      <select aria-label="Раздел журнала" value={filter} onChange={e => select(e.target.value)}>
        <option value="">Текущая панель</option>
        {[...new Set(logs.map(log => log.targetType))].map(title => <option key={title}>{title}</option>)}
      </select>
    </div>
    {visible.length ? visible.map(log => <article className={s.auditRow} key={log.id}>
      <FileClock size={17} aria-hidden="true"/>
      <div className={s.ledgerLabel}>
        <strong>{log.description}</strong>
        <small>{log.actorEmail ?? "Система"} · {log.targetType}{log.targetId && " · " + log.targetId}</small>
      </div>
      <time>{log.createdAt}</time>
    </article>) : <p className={s.empty}>{logs.length ? "Нет записей по заданным условиям." : "В журнале пока нет записей."}</p>}
  </section>;
}
