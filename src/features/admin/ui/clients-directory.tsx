"use client";

import { ArrowRight, Ellipsis, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import type { AdminClient } from "../lib/client-directory";
import { clients } from "../server/directory";
import { useDirectory } from "./directory-tools";
import s from "./clients-directory.module.css";

export function ClientsDirectory({ initial, filter }: { filter:string; initial: Awaited<ReturnType<typeof clients>> }) {
  const { rows: visible, refresh, search, pager, remember } = useDirectory("users", initial, clients, filter);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);

  async function remove(client: AdminClient) {
    if (busy) return;
    if (!window.confirm(client.sitesCount
      ? "Удалить профиль и все его приглашения (" + client.sitesCount + ")? Это действие нельзя отменить."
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
      refresh();
      setFeedback({ text: "Профиль удалён.", error: false });
    } catch {
      setFeedback({ text: "Не удалось связаться с сервером. Проверьте соединение и обновите список.", error: true });
    } finally {
      setBusy(null);
    }
  }

  return <section className={s.directory} aria-label="Список клиентов">
    {search("Поиск клиентов", "Имя или почта", { "":"Все", accounts:"С аккаунтом", anonymous:"Без аккаунта",
      recent:"За 7 дней", published:"Есть публикации", draft:"Только черновики и архив", none:"Без приглашений", tools:"Сохраняли расчёты" })}
    {feedback && <p className={s.feedback} data-error={feedback.error} role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
    <ul className={s.rows}>
      {visible.map(client => <li key={client.id}>
        <div className={s.identity}><UserRound className={s.icon} size={30} aria-hidden="true"/>
          <span><strong>{client.name || (client.anonymous ? "Профиль без аккаунта" : client.email || "Аккаунт без имени")}</strong>
            <small>{client.name && client.email && client.email !== client.name ? client.email : client.anonymous ? "Вход не требуется" : "Зарегистрированный аккаунт"}</small>
            <small>Профиль от {client.created} · Инструментов с сохранениями: {client.tools}</small>
            {client.changed && <small>Изменения проекта · {client.changed}</small>}</span>
        </div>
        <span className={s.projectCount}>Приглашений: <b>{client.sitesCount}</b></span>
        <div className={s.actions}>
          {client.sitesCount > 0 && <Link onClick={() => remember(client.id)} prefetch={false} href={`/admin/dashboard?section=projects&owner=${encodeURIComponent(client.id)}`}>
            К приглашениям <ArrowRight size={14} aria-hidden="true"/>
          </Link>}
          {client.protected ? <small>Владелец</small> : <details className={s.menu}>
            <summary aria-label="Действия с профилем"><Ellipsis size={19} aria-hidden="true"/></summary>
            <button type="button" onClick={() => void remove(client)} aria-label="Удалить пользователя" disabled={busy !== null}>
              <Trash2 size={15} aria-hidden="true"/>{busy === client.id ? "Удаляем…" : "Удалить профиль"}
            </button>
          </details>}
        </div>
      </li>)}
    </ul>
    {pager}
  </section>;
}
