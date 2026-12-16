"use client";

import { ArrowRight, Ellipsis, Search, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { filterAdminClients, type AdminClient, type AdminClientFilter } from "../lib/client-directory";
import s from "./clients-directory.module.css";

const filters: { value: AdminClientFilter; label: string }[] = [
  { value: "all", label: "Все" }, { value: "accounts", label: "С аккаунтом" }, { value: "anonymous", label: "Без аккаунта" },
];

export function ClientsDirectory({ initialClients }: { initialClients: AdminClient[] }) {
  const [clients, setClients] = useState(initialClients);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AdminClientFilter>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const visible = filterAdminClients(clients, query, filter);

  async function remove(client: AdminClient) {
    if (busy) return;
    if (!window.confirm(client.sitesCount
      ? "Удалить профиль и все его приглашения? Это действие нельзя отменить."
      : "Удалить профиль без приглашений? Это действие нельзя отменить.")) return;
    setBusy(client.id);
    setFeedback(null);
    try {
      const result = await fetch(`/api/admin/users/${encodeURIComponent(client.id)}`, { method: "DELETE", cache: "no-store" });
      if (!result.ok) {
        const message = result.status === 409 ? "Не удалось удалить профиль: у него есть история заказов."
          : "Не удалось удалить профиль. Обновите список и попробуйте ещё раз.";
        setFeedback({ text: message, error: true });
        return;
      }
      setClients(items => items.filter(item => item.id !== client.id));
      setFeedback({ text: "Профиль удалён.", error: false });
    } catch {
      setFeedback({ text: "Не удалось связаться с сервером. Проверьте соединение и обновите список.", error: true });
    } finally {
      setBusy(null);
    }
  }

  return <section className={s.directory} aria-label="Список клиентов">
    <div className={s.tools}>
      <label className={s.search}><Search size={17} aria-hidden="true"/>
        <input aria-label="Поиск клиентов" placeholder="Имя или почта" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className={s.filters} role="group" aria-label="Тип профиля">
        {filters.map(item => <button key={item.value} type="button" aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}>
          {item.label}
        </button>)}
      </div>
    </div>

    <p className={s.count} aria-live="polite">Показано: {visible.length} из {clients.length}</p>
    {feedback && <p className={s.feedback} data-error={feedback.error} role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
    {visible.length ? <ul className={s.rows}>
      {visible.map(client => <li key={client.id}>
        <div className={s.identity}><UserRound className={s.icon} size={30} aria-hidden="true"/>
          <span><strong>{client.name || (client.anonymous ? "Профиль без аккаунта" : client.email || "Аккаунт без имени")}</strong>
            <small>{client.name && client.email && client.email !== client.name ? client.email : client.anonymous ? "Вход не требуется" : "Зарегистрированный аккаунт"}</small></span>
        </div>
        <span className={s.projectCount}>Приглашений: <b>{client.sitesCount}</b></span>
        <div className={s.actions}>
          {client.sitesCount > 0 && <Link prefetch={false} href={`/admin/dashboard?section=projects&owner=${encodeURIComponent(client.id)}`}>
            К приглашениям <ArrowRight size={14} aria-hidden="true"/>
          </Link>}
          <details className={s.menu}>
            <summary aria-label="Действия с профилем"><Ellipsis size={19} aria-hidden="true"/></summary>
            <button type="button" onClick={() => void remove(client)} aria-label="Удалить пользователя" disabled={busy !== null}>
              <Trash2 size={15} aria-hidden="true"/>{busy === client.id ? "Удаляем…" : "Удалить профиль"}
            </button>
          </details>
        </div>
      </li>)}
    </ul> : <p className={s.empty}>{clients.length ? "По этим условиям никого не нашли." : "Профилей пока нет. Они появятся при создании приглашений."}</p>}
  </section>;
}
