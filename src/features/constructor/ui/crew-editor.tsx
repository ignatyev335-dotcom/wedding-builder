"use client";

import { Copy, ExternalLink, Eye, LockKeyhole, MessageSquareText, Plus, Share2, Trash2, UserRoundPlus, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { flushPendingEdits, openSavedView, persistSiteExtras, syncCrewTimings } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { requestCrew } from "@/features/crew/ui/crew-workspace-access";
import { crewStatusLabels, type CrewBoard } from "@/features/crew/ui/crew-workspace-types";
import s from "./crew-editor.module.css";

const timingLimit = 60;
type OwnerBoard = CrewBoard & { draftVersion: string };
type SyncState = "connecting" | "active" | "offline" | "blocked" | "deferred";

function currentField(panel: HTMLElement | null) {
  const input = document.activeElement;
  if (!(input instanceof HTMLInputElement) || !panel?.contains(input)) return;
  const id = input.closest<HTMLElement>("[data-crew-editor-row]")?.dataset.crewId;
  const field = input.dataset.crewField;
  if (id && (field === "description" || field === "time" || field === "contactPerson")) return { id, field } as const;
}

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

  const [board, setBoard] = useState<OwnerBoard | null>(null);
  const [sync, setSync] = useState<SyncState>("connecting");

  useEffect(() => {
    if (!siteId || siteId === "quiz-draft") return;
    let timer: ReturnType<typeof setTimeout>;
    let running: AbortController | undefined;
    let stopped = false;
    let blockedAt: string | undefined;
    const project = siteId;
    async function read() {
      if (stopped || running || document.hidden) return;
      clearTimeout(timer);
      const controller = new AbortController();
      running = controller;
      let delay = 5000;
      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(14000)]);
        const incoming = await requestCrew<OwnerBoard>(project, null, { signal });
        if (stopped || controller.signal.aborted) return;
        if (incoming.role !== "OWNER" || !incoming.draftVersion) throw new Error();
        const result = incoming.draftVersion === blockedAt ? "blocked"
          : await syncCrewTimings(project, incoming.draftVersion, signal, () => currentField(panel.current));
        if (stopped || controller.signal.aborted) return;
        blockedAt = result === "blocked" ? incoming.draftVersion : undefined;
        if (result === "synced") {
          setBoard(incoming);
          setSync("active");
        } else {
          setSync(result);
          if (result === "deferred") delay = 2400;
        }
      } catch {
        if (!stopped && !controller.signal.aborted) {
          setSync("offline");
          delay = 10000;
        }
      } finally {
        if (running === controller) {
          running = undefined;
          if (!stopped && !document.hidden) timer = setTimeout(read, delay);
        }
      }
    }
    function resume() {
      if (!document.hidden) return void read();
      clearTimeout(timer);
      running?.abort();
      running = undefined;
    }
    void read();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    window.addEventListener("focus", resume);
    return () => {
      stopped = true;
      clearTimeout(timer);
      running?.abort();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("focus", resume);
    };
  }, [siteId]);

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

  const progress = new Map(board?.tasks.map(task => [task.id, task]));
  const people = new Map(board?.members.map(member => [member.id, member]));

  return <div ref={panel} className={s.crew} data-guest-crew-editor>
    <div className={s.intro}>
      <div>
        <p className={s.private}><LockKeyhole size={15} aria-hidden/> Только для команды</p>
        <h2 id={title}>План для команды</h2>
        <p>Здесь можно составить тайминг. В кабинете команды назначайте ответственных, обсуждайте задачи и следите за их выполнением.</p>
      </div>
      {workspaceHref && <div className={s.entryActions}>
        <a className={s.add} target="_blank" rel="noopener noreferrer"
          href={workspaceHref + "?owner=1"} onClick={event => {
            event.preventDefault();
            void openSavedView(event.currentTarget.href);
          }}>
          Открыть кабинет команды <ExternalLink size={16} aria-hidden/>
        </a>
        <button type="button" className={s.preview} aria-expanded={handoff} aria-controls={handoffId}
          onClick={() => setHandoff(value => !value)}>
          {handoff ? <X size={17} aria-hidden/> : <UserRoundPlus size={17} aria-hidden/>}
          {handoff ? "Свернуть" : invitation ? "Показать ссылку" : "Передать организатору"}
        </button>
      </div>}
      {workspaceHref && handoff && <section id={handoffId} className={s.handoffForm} aria-label="Доступ организатора">
        <h3>Совместное управление</h3>
        <p>Организатор сможет менять план и приглашать участников. Вы останетесь владельцем. Гости, ответы и оформление ему недоступны.</p>
        {invitation ? <>
          <label><span>Ссылка для организатора</span>
            <input ref={linkField} readOnly value={invitation} onFocus={event=>event.currentTarget.select()}/>
          </label>
          <div className={s.shareActions}>
            <button type="button" className={s.add} onClick={() => void copyInvitation()}>
              <Copy size={16} aria-hidden/> Скопировать ссылку
            </button>
            {typeof navigator.share === "function" && <button type="button" className={s.preview}
              onClick={() => { void navigator.share({ title: "Приглашение в команду Пара зовёт", url: invitation }).catch(() => undefined); }}>
              <Share2 size={16} aria-hidden/> Поделиться
            </button>}
          </div>
        </> : <form onSubmit={event => { event.preventDefault(); void createInvitation(); }}>
          <label><span>Имя организатора</span>
            <input value={name} onChange={event => setName(event.currentTarget.value)}
              placeholder="Например, Анна" maxLength={80} disabled={pending} required/>
          </label>
          <button type="submit" className={s.add} disabled={pending || !name.trim()}>
            {pending ? "Сохраняем…" : "Создать ссылку"}
          </button>
        </form>}
        <p>{invitation ? <>Отправьте ссылку лично: <strong>{name.trim()}</strong>. После выхода из раздела её нельзя будет скопировать снова.</>
          : "Ссылка действует 30 дней. Закрыть доступ можно в кабинете на вкладке «Команда»."}</p>
        {message && <p role="status">{message}</p>}
      </section>}
    </div>
    {error && <p className={s.error} role="alert">{error}</p>}
    {workspaceHref && <p className={s.sync} role="status" data-crew-sync={sync}>
      {sync === "active" ? "План обновляется автоматически"
        : sync === "connecting" ? "Сверяем план с командой…"
        : sync === "offline" ? "Связь с командой прервалась. Повторим автоматически."
        : sync === "blocked" ? "Есть пересекающиеся изменения. Скопируйте свои правки перед перезагрузкой."
        : "Изменения команды появятся после редактирования."}
    </p>}
    <section className={s.sheet} aria-labelledby={title}>
      {items.length > 0 ? <ol className={s.rows} role="list">
        {items.map((item, index) => {
          const task = progress.get(item.id);
          const assignee = task?.assigneeId && people.get(task.assigneeId);
          return <li className={s.row} key={item.id} data-crew-editor-row data-crew-id={item.id}>
          <span className={s.index} aria-hidden>{String(index + 1).padStart(2, "0")}</span>
          <label className={s.time}><span>Время</span>
            <input data-crew-field="time" type="time" value={item.time} aria-label="Время"
              onChange={event => update(item.id, "time", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <label className={s.task}><span>Задача</span>
            <input data-crew-field="description" value={item.description} aria-label="Описание задачи" placeholder="Например, монтаж декора"
              maxLength={500} onChange={event => update(item.id, "description", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <label className={s.contact}><span>Контакт для связи</span>
            <input data-crew-field="contactPerson" value={item.contactPerson} aria-label="Контактное лицо" placeholder="Имя или телефон"
              maxLength={200} onChange={event => update(item.id, "contactPerson", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <button type="button" className={s.remove} aria-label={`Удалить пункт ${index + 1}`}
            onClick={() => remove(item.id)}><Trash2 size={17} aria-hidden/></button>
          {task && (assignee || task.status !== "TODO" || task.comments.length > 0) && (
            <div className={s.progress} data-crew-progress={task.status}>
              <span>{crewStatusLabels[task.status]}</span>
              {assignee && <span>{assignee.name}{assignee.jobTitle && " · " + assignee.jobTitle}</span>}
              {task.comments.length > 0 && <span aria-label={"Комментариев: " + task.comments.length}>
                <MessageSquareText size={14} aria-hidden/> {task.comments.length}
              </span>}
            </div>
          )}
        </li>;
        })}
      </ol> : <div className={s.empty}>
        <h3>С чего начнётся день?</h3>
        <p>Например, в 09:00 встретить декораторов у входа на площадку.</p>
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
        {items.length >= timingLimit && <span>Не больше {timingLimit} пунктов.</span>}
      </div>
    </section>
    <div className={s.shareNote}>
      <div>
        <strong><Eye size={16} aria-hidden/> Только просмотр</strong>
        <p>{!crewHref ? "План можно будет открыть после сохранения проекта."
          : published ? "Для подрядчиков без доступа к кабинету. По отдельной ссылке видна только опубликованная версия плана."
          : "Сейчас откроется черновик. Отдельная ссылка для просмотра появится после публикации."}</p>
      </div>
      {crewHref && <a href={crewHref} target="_blank" rel="noopener noreferrer"
        onClick={event => { event.preventDefault(); void openSavedView(event.currentTarget.href); }}>
        Открыть план команды <ExternalLink size={15} aria-hidden/>
      </a>}
    </div>
  </div>;
}
