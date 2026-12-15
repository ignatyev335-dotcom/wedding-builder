"use client";

import { Copy, ExternalLink, LockKeyhole, Plus, RefreshCw, Share2, Trash2, UserRoundPlus } from "lucide-react";
import { useId, useRef, useState } from "react";

import { flushPendingEdits, openSavedView, persistSiteExtras } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import s from "./crew-editor.module.css";

const timingLimit = 60;

/** Private owner workspace. Shares the same saved timings and publisher as the crew page. */
export function CrewEditor() {
  const title = useId();
  const panel = useRef<HTMLDivElement>(null);
  const items = useWeddingStore(state => state.crewTimings);
  const siteId = useWeddingStore(state => state.siteId);
  const published = useWeddingStore(state => state.status === "PUBLISHED");
  const add = useWeddingStore(state => state.addCrewTiming);
  const update = useWeddingStore(state => state.updateCrewTiming);
  const remove = useWeddingStore(state => state.removeCrewTiming);
  const validSite = siteId && siteId !== "quiz-draft" ? encodeURIComponent(siteId) : null;
  const crewHref = validSite ? "/wedding/" + validSite + "/crew" : null;
  const workspaceHref = validSite ? "/team/" + validSite : null;
  const handoffId = useId();
  const linkField = useRef<HTMLInputElement>(null);
  const [handoff, setHandoff] = useState(false);
  const [name, setName] = useState("");
  const [invitation, setInvitation] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function createInvitation() {
    if (!validSite || !workspaceHref || pending || !name.trim()) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      await persistSiteExtras();
      const response = await fetch("/api/crew-workspaces/" + validSite + "/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ name: name.trim(), role: "ORGANIZER" }),
      });
      if (!response.ok) throw new Error();
      const result = await response.json() as { invitationPath?: unknown };
      if (typeof result.invitationPath !== "string") throw new Error();
      const url = new URL(result.invitationPath, window.location.origin);
      if (url.origin !== window.location.origin || url.pathname !== workspaceHref || url.search ||
        !/^#invite=[A-Za-z0-9_-]{43}$/.test(url.hash)) throw new Error();
      setInvitation(url.href);
    } catch {
      setError("Ссылку создать не удалось. Проверьте сохранение проекта и попробуйте ещё раз.");
    } finally { setPending(false); }
  }

  async function copyInvitation() {
    try {
      await navigator.clipboard.writeText(invitation);
      setMessage("Ссылка скопирована. Отправьте её только организатору.");
    } catch {
      linkField.current?.focus();
      linkField.current?.select();
      setMessage("Ссылка выделена. Скопируйте её вручную.");
    }
  }

  async function refreshPlan() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await persistSiteExtras();
      window.location.reload();
    } catch {
      setError("Есть несохранённые изменения. Проверьте сообщение о сохранении вверху редактора.");
    } finally { setPending(false); }
  }

  return <div ref={panel} className={s.crew} data-guest-crew-editor>
    <div className={s.intro}>
      <div>
        <p className={s.private}><LockKeyhole size={15} aria-hidden/> Только для команды</p>
        <h2 id={title}>План для команды</h2>
        <p>Рабочий тайминг для организатора и подрядчиков. Он не показывается в приглашении для гостей.</p>
      </div>
      {workspaceHref && <a className={s.preview} target="_blank" rel="noopener noreferrer"
        href={workspaceHref + "?owner=1"} onClick={event => {
          event.preventDefault();
          void openSavedView(event.currentTarget.href);
        }}>
        Открыть кабинет команды <ExternalLink size={16} aria-hidden/>
      </a>}
    </div>
    {workspaceHref && <section className={s.handoff} aria-label="Доступ организатора">
      <div>
        <h3>Ведите план вдвоём или передайте организатору</h3>
        <p>Вы по-прежнему можете редактировать тайминг здесь. Организатор увидит те же задачи в кабинете команды.</p>
      </div>
      <button type="button" className={s.add} aria-expanded={handoff} aria-controls={handoffId}
        onClick={() => setHandoff(value => !value)}>
        <UserRoundPlus size={17} aria-hidden/> Передать организатору
      </button>
      {handoff && <div id={handoffId} className={s.handoffForm}>
        {invitation ? <>
          <label><span>Ссылка для организатора</span>
            <input ref={linkField} readOnly value={invitation} onFocus={event=>event.currentTarget.select()}/>
          </label>
          <div className={s.shareActions}>
            <button type="button" className={s.preview} onClick={() => void copyInvitation()}>
              <Copy size={16} aria-hidden/> Скопировать ссылку
            </button>
            {typeof navigator.share === "function" && <button type="button" className={s.preview}
              onClick={() => { void navigator.share({ title: "Приглашение в команду Vowly", url: invitation }).catch(() => undefined); }}>
              <Share2 size={16} aria-hidden/> Поделиться
            </button>}
          </div>
        </> : <form onSubmit={event => { event.preventDefault(); void createInvitation(); }}>
          <label><span>Имя организатора</span>
            <input value={name} onChange={event => setName(event.currentTarget.value)}
              placeholder="Например, Анна" maxLength={100} required/>
          </label>
          <button type="submit" className={s.preview} disabled={pending || !name.trim()}>
            {pending ? "Сохраняем…" : "Создать ссылку"}
          </button>
        </form>}
        <p>У организатора не будет доступа к гостям, ответам и оформлению. Доступ можно отозвать во вкладке «Команда».</p>
        {message && <p role="status">{message}</p>}
      </div>}
    </section>}
    {error && <p className={s.error} role="alert">{error}</p>}
    <div className={s.shareNote}>
      <p>{!crewHref ? "Ссылка на план появится после сохранения проекта."
        : published ? "Ссылка только для просмотра показывает опубликованную версию."
        : "Ссылка только для просмотра появится после публикации."}</p>
      {crewHref && <a href={crewHref} target="_blank" rel="noopener noreferrer"
        onClick={event => { event.preventDefault(); void openSavedView(event.currentTarget.href); }}>
        Открыть план команды
      </a>}
    </div>
    <section className={s.sheet} aria-labelledby={title}>
      {items.length > 0 ? <ol className={s.rows} role="list">
        {items.map((item, index) => <li className={s.row} key={item.id} data-crew-editor-row>
          <span className={s.index} aria-hidden>{String(index + 1).padStart(2, "0")}</span>
          <label className={s.time}><span>Время</span>
            <input type="time" value={item.time} aria-label="Время"
              onChange={event => update(item.id, "time", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <label className={s.task}><span>Задача</span>
            <input value={item.description} aria-label="Описание задачи" placeholder="Например, монтаж декора"
              maxLength={500} onChange={event => update(item.id, "description", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <label className={s.contact}><span>Ответственный или контакт</span>
            <input value={item.contactPerson} aria-label="Контактное лицо" placeholder="Имя или телефон"
              maxLength={200} onChange={event => update(item.id, "contactPerson", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <button type="button" className={s.remove} aria-label={`Удалить пункт ${index + 1}`}
            onClick={() => remove(item.id)}><Trash2 size={17} aria-hidden/></button>
        </li>)}
      </ol> : <div className={s.empty}>
        <h3>Тайминг пока пуст</h3>
        <p>Добавьте первую задачу: например, во сколько декораторы начинают монтаж и кто их встречает.</p>
      </div>}
      <div className={s.actions}>
        <button type="button" className={s.add} disabled={items.length >= timingLimit} onClick={() => {
          add();
          requestAnimationFrame(() => panel.current?.querySelector<HTMLInputElement>(
            '[data-crew-editor-row]:last-child input[aria-label="Описание задачи"]',
          )?.focus());
        }}>
          <Plus size={18} aria-hidden/> Добавить пункт тайминга
        </button>
        {workspaceHref && <button type="button" className={s.preview} disabled={pending}
          onClick={() => void refreshPlan()}><RefreshCw size={15} aria-hidden/> Обновить тайминг</button>}
        {items.length >= timingLimit && <span>Не больше {timingLimit} пунктов.</span>}
      </div>
    </section>
  </div>;
}
