"use client";

import { CalendarClock, CalendarDays, LockKeyhole, Plus, RefreshCw, UsersRound } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { CrewPeople } from "./crew-people";
import { CrewTaskEditor, CrewTaskRow, type CrewTaskDraft } from "./crew-task";
import { captureCrewInvite, CrewRequestError, forgetCrewInvite, invalidCrewInvite, invitationUrl, requestCrew } from "./crew-workspace-access";
import {
  crewRoleLabels, crewStatusLabels, type CrewBoard, type CrewMemberDetails,
  type CrewMemberRole, type CrewMutation, type CrewStatus, type CrewTask,
} from "./crew-workspace-types";
import s from "./crew-workspace.module.css";

const taskLimit = 60;
const accessNote = "Не удалось открыть кабинет. Войдите как владелец проекта или попросите новую персональную ссылку.";

function problem(reason: unknown) {
  return reason instanceof CrewRequestError ? reason.status : 0;
}

type Pane = "plan" | "team";
type Message = { text: string; error?: boolean } | null;

export function CrewWorkspace({ siteId }: { siteId: string }) {
  const token = useRef<string | null>(null);
  const invalidInvite = useRef(false);
  const locked = useRef(false);
  const accessGeneration = useRef(0);
  const [view, setView] = useState<CrewBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [pane, setPane] = useState<Pane>("plan");
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [status, setStatus] = useState<"all" | CrewStatus>("all");
  const [draft, setDraft] = useState<CrewTaskDraft | null>(null);
  const [roster, setRoster] = useState<CrewMemberDetails[] | null>(null);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [link, setLink] = useState<{ url: string; memberName: string } | null>(null);
  const manage = Boolean(view && view.role !== "MEMBER");

  const clearPrivateView = useCallback(() => {
    accessGeneration.current += 1;
    locked.current = false;
    token.current = null;
    forgetCrewInvite(siteId);
    setView(null);
    setDenied(true);
    setBusy(false);
    setRosterLoading(false);
    setDraft(null);
    setRoster(null);
    setLink(null);
    setMessage({ text: accessNote, error: true });
  }, [siteId]);

  const capture = useCallback(() => {
    const credential = captureCrewInvite(siteId, token.current);
    invalidInvite.current = credential === invalidCrewInvite;
    token.current = typeof credential === "string" ? credential : null;
  }, [siteId]);

  useLayoutEffect(() => {
    // Strict Mode repeats setup after the first capture has scrubbed the hash.
    if (!invalidInvite.current) capture();
  }, [capture]);

  const loadBoard = useCallback(async (signal?: AbortSignal) => {
    const generation = accessGeneration.current;
    try {
      if (invalidInvite.current) {
        await Promise.resolve();
        if (!signal?.aborted && generation === accessGeneration.current) clearPrivateView();
        return false;
      }
      const current = await requestCrew<CrewBoard>(siteId, token.current, { signal });
      if (signal?.aborted || generation !== accessGeneration.current) return false;
      setView(current);
      setDenied(false);
      return true;
    } catch (reason) {
      if (signal?.aborted || generation !== accessGeneration.current) return false;
      if ([401, 403, 404].includes(problem(reason))) clearPrivateView();
      else setMessage({ text: "Не удалось загрузить план. Проверьте соединение и попробуйте снова.", error: true });
      return false;
    }
  }, [siteId, clearPrivateView]);

  useEffect(() => {
    let controller = new AbortController();
    function load() {
      const current = controller;
      void loadBoard(current.signal).then(() => { if (!current.signal.aborted) setLoading(false); });
    }
    function onHashChange() {
      if (!new URLSearchParams(window.location.hash.slice(1)).has("invite")) return;
      capture();
      accessGeneration.current += 1;
      locked.current = false;
      controller.abort();
      controller = new AbortController();
      setView(null);
      setBusy(false);
      setRosterLoading(false);
      setRoster(null);
      setLink(null);
      setDraft(null);
      setPane("plan");
      setScope("all");
      setStatus("all");
      setMessage(null);
      setLoading(true);
      load();
    }
    load();
    window.addEventListener("hashchange", onHashChange);
    return () => {
      controller.abort();
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [capture, loadBoard]);

  async function refreshRoster() {
    const generation = accessGeneration.current;
    setRosterLoading(true);
    try {
      const result = await requestCrew<{ members: CrewMemberDetails[] }>(siteId, token.current, { members: true });
      if (generation !== accessGeneration.current) return false;
      setRoster(result.members);
      return true;
    } catch (reason) {
      if (generation !== accessGeneration.current) return false;
      if ([401, 403].includes(problem(reason))) await loadBoard();
      else setMessage({ text: "Не удалось обновить список команды. Попробуйте снова.", error: true });
      return false;
    } finally { if (generation === accessGeneration.current) setRosterLoading(false); }
  }

  function show(next: Pane) {
    setPane(next);
    if (manage && next === "team" && !rosterLoading && !roster) void refreshRoster();
  }

  async function run(action: () => Promise<boolean>) {
    if (locked.current) return false;
    const generation = accessGeneration.current;
    locked.current = true;
    setBusy(true);
    setMessage(null);
    try { return await action(); }
    finally {
      if (generation === accessGeneration.current) {
        locked.current = false;
        setBusy(false);
      }
    }
  }

  function reload() {
    void run(async () => {
      capture();
      const loaded = await loadBoard();
      if (loaded && pane === "team" && manage) await refreshRoster();
      return loaded;
    });
  }

  async function mutate(change: CrewMutation) {
    if (!view) return false;
    const generation = accessGeneration.current;
    return run(async () => {
      try {
        const next = await requestCrew<CrewBoard>(siteId, token.current, {
          method: "PATCH", data: { ...change, revision: view.revision },
        });
        if (generation !== accessGeneration.current) return false;
        setView(next);
        if (change.action === "create" || change.action === "edit" ||
          (change.action === "delete" && draft?.taskId === change.taskId)) setDraft(null);
        setMessage({ text: change.action === "comment" ? "Комментарий добавлен." : change.action === "delete"
          ? "Задача удалена." : change.action === "status" ? "Статус обновлён." : "Задача сохранена." });
        return true;
      } catch (reason) {
        if (generation !== accessGeneration.current) return false;
        const statusCode = problem(reason);
        if (statusCode === 409) {
          if (await loadBoard()) setMessage({
            text: "План уже изменился. Свежая версия загружена; проверьте свои правки и повторите.", error: true,
          });
        } else if ([401, 404].includes(statusCode)) clearPrivateView();
        else if (statusCode === 403) {
          if (await loadBoard()) setMessage({ text: "У вас нет права на это изменение.", error: true });
        }
        else if (statusCode === 400) setMessage({ text: "Проверьте время, текст и ответственного. Изменение не сохранено.", error: true });
        else setMessage({ text: "Не удалось сохранить изменение. Обновите план перед повтором.", error: true });
        return false;
      }
    });
  }

  async function changeMember(action: "invite" | "revoke", data: { name: string; role: CrewMemberRole } | { memberId: string }) {
    if (!manage || rosterLoading) return false;
    const generation = accessGeneration.current;
    return run(async () => {
      try {
        const result = await requestCrew<{ member: CrewMemberDetails; invitationPath?: string }>(siteId, token.current, {
          members: true, method: action === "invite" ? "POST" : "PATCH", data,
        });
        if (generation !== accessGeneration.current) return false;
        const member = result.member;
        setRoster(current => [...(current ?? []).filter(item => item.id !== member.id), member]);
        if (action === "invite") {
          const url = result.invitationPath && invitationUrl(result.invitationPath, window.location.origin, siteId);
          if (url) setLink({ url, memberName: member.name });
          else {
            setLink(null);
            setMessage({ text: "Участник добавлен, но ссылку показать не удалось. Закройте этот доступ и создайте новую ссылку.", error: true });
          }
        } else {
          setLink(null);
          setMessage({ text: "Доступ закрыт." });
        }
        if (await loadBoard()) await refreshRoster();
        return true;
      } catch (reason) {
        if (generation !== accessGeneration.current) return false;
        const code = problem(reason);
        if (code === 401 || code === 403) {
          if (await loadBoard()) setMessage({ text: "У вас нет права на это изменение.", error: true });
        } else setMessage({ text: code === 400 ? "Проверьте имя и роль участника."
          : code === 409 ? "Для этого проекта уже создано 120 командных ссылок."
          : "Не удалось изменить доступ. Обновите список перед повтором.", error: true });
        return false;
      }
    });
  }

  function edit(task?: CrewTask) {
    if (!manage || draft) return;
    if (task) {
      const { time, description, contactPerson, assigneeId } = task;
      const base = { time, description, contactPerson, assigneeId };
      setDraft({ ...base, taskId: task.id, base });
    } else setDraft({ time: "", description: "", contactPerson: "", assigneeId: null });
    setMessage(null);
  }

  const edited = draft?.taskId ? view?.tasks.find(task => task.id === draft.taskId) : undefined;
  const editingIssue = !draft?.taskId ? null : !edited ? "removed" :
    !draft.base || draft.base.time !== edited.time || draft.base.description !== edited.description ||
    draft.base.contactPerson !== edited.contactPerson || draft.base.assigneeId !== edited.assigneeId ? "changed" : null;

  function save() {
    if (!draft || !manage || editingIssue || !draft.time || !draft.description.trim()) return;
    const { taskId, time, assigneeId } = draft;
    const description = draft.description.trim();
    const contactPerson = draft.contactPerson.trim();
    const fields = {
      ...(!edited || edited.time !== time ? { time } : {}),
      ...(!edited || edited.description.trim() !== description ? { description } : {}),
      ...(!edited || edited.contactPerson.trim() !== contactPerson ? { contactPerson } : {}),
      ...(!edited || edited.assigneeId !== assigneeId ? { assigneeId } : {}),
    };
    if (taskId && !Object.keys(fields).length) { setDraft(null); return; }
    void mutate({ action: taskId ? "edit" : "create", taskId, ...fields });
  }

  const total = view?.tasks ?? [];
  const visible = total.filter(task => (scope === "all" || task.assigneeId === view?.memberId) &&
      (status === "all" || task.status === status))
    .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
  const names = new Map(view?.members.map(member => [member.id, member.name]));
  const done = total.filter(task => task.status === "DONE").length;

  return <main className={s.workspace} data-crew-workspace="" data-crew-workspace-role={view?.role}>
    <div className={s.paper}>
      <header className={s.header}>
        <div className={s.brand}>
          <span className={s.wordmark}>Vowly</span>
          <span className={s.private}><LockKeyhole size={14} aria-hidden="true" /> Закрытый кабинет</span>
        </div>
        <div className={s.title}>
          <div>
            <h1>Кабинет команды</h1>
            {view && <p data-crew-project="">{view.projectName || "Свадебный проект"}</p>}
          </div>
          {view && <div className={s.actor}>
            <span>{crewRoleLabels[view.role]}</span><strong>{view.name}</strong>
          </div>}
        </div>
      </header>

      {view && <nav className={s.nav} aria-label="Разделы команды">
        <button type="button" data-crew-panel="plan" aria-current={pane === "plan" ? "page" : undefined}
          onClick={() => show("plan")}><CalendarDays size={18} aria-hidden="true" /> План дня</button>
        <button type="button" data-crew-panel="team" aria-current={pane === "team" ? "page" : undefined}
          onClick={() => show("team")}><UsersRound size={18} aria-hidden="true" /> Команда</button>
      </nav>}

      {message && <p className={`${s.message} ${message.error ? s.error : ""}`}
        role={message.error ? "alert" : "status"}>{message.text}</p>}

      {!view ? <div className={s.empty}>
        <LockKeyhole size={23} aria-hidden="true" />
        <h2>{loading || busy ? "Открываем кабинет…" : "Кабинет недоступен"}</h2>
        {!loading && !denied && <button type="button" className={s.secondary} disabled={busy} onClick={reload}>Попробовать ещё раз</button>}
      </div> : pane === "team" ? <CrewPeople role={view.role} actorId={view.memberId}
        members={view.members} details={roster} busy={busy} loading={rosterLoading}
        invite={(name, role) => changeMember("invite", { name, role })}
        revoke={memberId => changeMember("revoke", { memberId })}
        invitation={link} dismiss={() => setLink(null)} />
      : <section className={s.plan} aria-labelledby="crew-plan-title" aria-busy={busy}>
        <header className={s.sectionHeading}>
          <div>
            <h2 id="crew-plan-title">Рабочий тайминг</h2>
            <p>{total.length > 0 ? `Выполнено: ${done} из ${total.length}` : "Задачи и ответственные в день свадьбы."}</p>
          </div>
          <div className={s.planActions}>
            <button type="button" className={s.icon} aria-label="Обновить план" title="Обновить план"
              disabled={busy} onClick={reload}><RefreshCw size={17} aria-hidden="true" /></button>
            {manage && <button type="button" className={s.primary} data-crew-new-task=""
              disabled={busy || total.length >= taskLimit || Boolean(draft)} onClick={() => edit()}>
              <Plus size={18} aria-hidden="true" /> Новая задача
            </button>}
          </div>
        </header>

        {total.length > 0 && <div className={s.filters}>
          {view.memberId && <div className={s.scope} role="group" aria-label="Ответственные">
            <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>Все задачи</button>
            <button type="button" aria-pressed={scope === "mine"} onClick={() => setScope("mine")}>Мои задачи</button>
          </div>}
          <label className={s.field}><span className={s.srOnly}>Фильтр по статусу</span>
            <select value={status} aria-label="Фильтр по статусу" onChange={event => setStatus(event.currentTarget.value as typeof status)}>
              <option value="all">Все статусы</option>
              {Object.entries(crewStatusLabels).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
            </select>
          </label>
        </div>}

        {draft && manage && <CrewTaskEditor key={draft.taskId ?? "new"} draft={draft} members={view.members}
          issue={editingIssue}
          busy={busy} setDraft={setDraft} close={() => setDraft(null)} submit={save} />}

        {visible.length ? <div className={s.taskList} data-crew-task-list="">
          {visible.map(task => <CrewTaskRow key={task.id} task={task}
            assignee={task.assigneeId ? names.get(task.assigneeId) : undefined}
            canEdit={manage} canSetStatus={manage || Boolean(view.memberId && task.assigneeId === view.memberId)}
            busy={busy} editLocked={Boolean(draft)} edit={() => edit(task)} mutate={mutate} />)}
        </div> : !draft && <div className={s.empty}>
          <CalendarClock size={23} aria-hidden="true" />
          <h3>{total.length ? "Задач не найдено" : "Тайминг пока пуст"}</h3>
          <p>{total.length ? "Попробуйте изменить фильтры." : manage
            ? "Добавьте время, задачу и человека, который за неё отвечает."
            : "Организатор ещё не добавил рабочие задачи."}</p>
        </div>}
        {total.length >= taskLimit && <p className={s.quiet}>В плане может быть до {taskLimit} задач.</p>}
      </section>}

      <footer className={s.end}><LockKeyhole size={14} aria-hidden="true" /> Рабочий план не показывается гостям</footer>
    </div>
  </main>;
}
