"use client";

import Link from "next/link";
import { ArrowLeft, CalendarClock, CalendarDays, LockKeyhole, UsersRound } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { Wordmark } from "@/features/landing/site-header";
import { watchCrewSync } from "./crew-live-sync";
import { CrewPeople } from "./crew-people";
import { crewPlan, type CrewPlanScope } from "./crew-plan";
import { CrewPlanTools } from "./crew-plan-tools";
import { CrewTaskEditor, CrewTaskRow, type CrewTaskDraft } from "./crew-task";
import { captureCrewInvite, CrewRequestError, forgetCrewInvite, invalidCrewInvite, invitationUrl, requestCrew } from "./crew-workspace-access";
import {
  crewRoleLabels, type CrewBoard, type CrewMemberDetails,
  type CrewMemberRole, type CrewProfile, type CrewMutation, type CrewStatus, type CrewTask,
} from "./crew-workspace-types";
import s from "./crew-workspace.module.css";

const taskLimit = 60;

function problem(reason: unknown) {
  return reason instanceof CrewRequestError ? reason.status : 0;
}

type Pane = "plan" | "team";
type Message = { text: string; error?: boolean } | null;
type Profile = CrewProfile & { name: string };
type MemberChange = { role: CrewMemberRole } & Profile | { memberId: string } | Profile & { memberId: string; previous: Profile };

function keepSnapshot<T>(prior: T | null, incoming: T) {
  // Profile edits and expiring links do not change the timing revision.
  return prior && JSON.stringify(prior) === JSON.stringify(incoming) ? prior : incoming;
}

export function CrewWorkspace({ siteId }: { siteId: string }) {
  const token = useRef<string | null>(null);
  const invalidInvite = useRef(false);
  const locked = useRef(false);
  const accessGeneration = useRef(0);
  const initialScopeSet = useRef(false);
  const live = useRef<ReturnType<typeof watchCrewSync> | null>(null);
  const [delayed, setDelayed] = useState(false);
  const [comments, setComments] = useState(() => new Map<string, string>());
  const [view, setView] = useState<CrewBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [pane, setPane] = useState<Pane>("plan");
  const [scope, setScope] = useState<CrewPlanScope>("all");
  const planNav = useRef<HTMLButtonElement>(null);
  const taskList = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"all" | CrewStatus>("all");
  const [draft, setDraft] = useState<CrewTaskDraft | null>(null);
  const [roster, setRoster] = useState<CrewMemberDetails[] | null>(null);
  const [link, setLink] = useState<{ url: string; memberName: string; memberId: string } | null>(null);
  const manage = Boolean(view && view.role !== "MEMBER");
  const rosterLoading = manage && pane === "team" && !roster;
  const connected = Boolean(view && !denied && !loading);

  const clearPrivateView = useCallback(() => {
    accessGeneration.current += 1;
    locked.current = false;
    live.current?.stop();
    invalidInvite.current = true;
    token.current = null;
    forgetCrewInvite(siteId);
    setView(null);
    setDenied(true);
    setBusy(false);
    setComments(new Map());
    setDelayed(false);
    setDraft(null);
    setRoster(null);
    setLink(null);
    setMessage(null);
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

  const loadBoard = useCallback(async (signal?: AbortSignal, passive = false) => {
    const generation = accessGeneration.current;
    try {
      if (invalidInvite.current) {
        await Promise.resolve();
        if (!signal?.aborted && generation === accessGeneration.current) clearPrivateView();
        return false;
      }
      const current = await requestCrew<CrewBoard>(siteId, token.current, { signal });
      if (signal?.aborted || generation !== accessGeneration.current) return false;
      if (!initialScopeSet.current) {
        initialScopeSet.current = true;
        setScope(current.role === "MEMBER" && current.memberId &&
          current.tasks.some(task => task.assigneeId === current.memberId) ? "mine" : "all");
      }
      setView(previous => previous && previous.revision > current.revision
        ? previous : keepSnapshot(previous, current));
      setLink(previous => {
        if (!previous) return null;
        const person = current.members.find(member => member.id === previous.memberId);
        return !person ? null : person.name === previous.memberName ? previous : { ...previous, memberName: person.name };
      });
      setDenied(false);
      return true;
    } catch (reason) {
      if (signal?.aborted || generation !== accessGeneration.current) return false;
      if ([401, 403, 404].includes(problem(reason))) clearPrivateView();
      else if (!passive) setMessage({ text: "Не удалось загрузить план. Проверьте соединение и попробуйте снова.", error: true });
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
      live.current?.stop();
      capture();
      accessGeneration.current += 1;
      locked.current = false;
      controller.abort();
      controller = new AbortController();
      setView(null);
      setBusy(false);
      setComments(new Map());
      setDelayed(false);
      setRoster(null);
      setLink(null);
      setDraft(null);
      setPane("plan");
      initialScopeSet.current = false;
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
      accessGeneration.current += 1;
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [capture, loadBoard]);

  const refreshRoster = useCallback(async (signal?: AbortSignal) => {
    const generation = accessGeneration.current;
    try {
      const result = await requestCrew<{ members: CrewMemberDetails[] }>(siteId, token.current, { members: true, signal });
      if (signal?.aborted || generation !== accessGeneration.current) return false;
      setRoster(previous => keepSnapshot(previous, result.members));
      return true;
    } catch (reason) {
      if (signal?.aborted || generation !== accessGeneration.current) return false;
      if ([401, 403, 404].includes(problem(reason))) clearPrivateView();
      return false;
    }
  }, [siteId, clearPrivateView]);

  useEffect(() => {
    if (!connected) return;
    const directory = pane === "team" && manage;
    const sync = watchCrewSync(async signal => {
      if (locked.current || invalidInvite.current) return;
      const loaded = await loadBoard(signal, true);
      const current = loaded && (!directory || await refreshRoster(signal));
      if (!signal.aborted) setDelayed(!current);
    }, () => setDelayed(true), directory);
    live.current = sync;
    return () => { sync.stop(); live.current = null; };
  }, [connected, loadBoard, manage, pane, refreshRoster, view?.memberId]);

  useEffect(() => {
    if (!message || message.error) return;
    const timeout = window.setTimeout(() => setMessage(null), 3000);
    return () => window.clearTimeout(timeout);
  }, [message]);

  function selectScope(next: CrewPlanScope) {
    setScope(next);
    setStatus("all");
  }

  function showMember(memberId: string) {
    selectScope(memberId === view?.memberId ? "mine" : { memberId });
    setPane("plan");
    planNav.current?.focus({ preventScroll: true });
    planNav.current?.scrollIntoView({ block: "start" });
  }

  function jumpToTask() {
    const row = taskList.current?.querySelector<HTMLElement>("[data-crew-next]");
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function show(next: Pane) {
    setPane(next);
  }

  async function run(action: () => Promise<boolean>) {
    if (locked.current || invalidInvite.current) return false;
    // A GET that began before the action must never erase its result.
    live.current?.interrupt();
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
        } else if (statusCode === 401) clearPrivateView();
        else if (statusCode === 404) {
          if (await loadBoard()) setMessage({ text: "Этой задачи больше нет в плане.", error: true });
        }
        else if (statusCode === 403) {
          if (await loadBoard()) setMessage({ text: "У вас нет права на это изменение.", error: true });
        }
        else if (statusCode === 400) setMessage({ text: "Проверьте время, текст и ответственного. Изменение не сохранено.", error: true });
        else setMessage({ text: "Изменение не сохранено. Проверьте соединение и попробуйте ещё раз.", error: true });
        return false;
      }
    });
  }

  async function changeMember(action: "invite" | "update" | "revoke", data: MemberChange) {
    if (!manage || rosterLoading) return false;
    const generation = accessGeneration.current;
    return run(async () => {
      try {
        const result = await requestCrew<{ member: CrewMemberDetails; invitationPath?: string }>(siteId, token.current, {
          members: true, method: action === "invite" ? "POST" : "PATCH", data,
        });
        if (generation !== accessGeneration.current) return false;
        const member = result.member;
        setRoster(current => current?.some(item => item.id === member.id)
          ? current.map(item => item.id === member.id ? member : item)
          : [...(current ?? []), member]);
        if (action === "invite") {
          const url = result.invitationPath && invitationUrl(result.invitationPath, window.location.origin, siteId);
          if (url) setLink({ url, memberId: member.id, memberName: member.name });
          else {
            setLink(null);
            setMessage({ text: "Участник добавлен, но ссылку показать не удалось. Закройте этот доступ и создайте новую ссылку.", error: true });
          }
        } else if (action === "update") {
          setLink(current => current?.memberId === member.id ? { ...current, memberName: member.name } : current);
          setMessage({ text: "Карточка участника сохранена." });
        } else {
          setLink(current => current?.memberId === member.id ? null : current);
          setMessage({ text: "Доступ закрыт." });
        }
        if (await loadBoard()) {
          const loaded = await refreshRoster();
          if (generation === accessGeneration.current) setDelayed(!loaded);
        }
        return true;
      } catch (reason) {
        if (generation !== accessGeneration.current) return false;
        const code = problem(reason);
        if (code === 401 || code === 403) {
          if (await loadBoard()) setMessage({ text: "У вас нет права на это изменение.", error: true });
        } else if (code === 404 || (code === 409 && action !== "invite")) {
          if (await loadBoard() && await refreshRoster()) setMessage({
            text: "Карточка изменилась или доступ уже закрыт. Проверьте данные участника.", error: true,
          });
        } else setMessage({ text: code === 400 ? "Проверьте имя, должность и обязанности участника."
          : code === 409 ? "Для этого проекта уже создано 120 командных ссылок."
          : "Не удалось сохранить данные участника. Проверьте соединение и попробуйте ещё раз.", error: true });
        return false;
      }
    });
  }

  function edit(task?: CrewTask, forMember?: string) {
    if (!manage || draft) return;
    if (task) {
      const { time, description, contactPerson, assigneeId } = task;
      const base = { time, description, contactPerson, assigneeId };
      setDraft({ ...base, taskId: task.id, base });
    } else {
      const memberId = forMember ?? (typeof scope === "object" ? scope.memberId : scope === "mine" ? view?.memberId : null);
      const assigneeId = view?.members.find(member => member.id === memberId)?.id ?? null;
      setDraft({ time: "", description: "", contactPerson: "", assigneeId });
    }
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
  const mine = view?.memberId ? total.filter(task => task.assigneeId === view.memberId).length : 0;
  const plan = crewPlan(total, view?.memberId ?? null, scope, status);
  const { visible } = plan;
  const selectedMember = typeof scope === "object" ? view?.members.find(member => member.id === scope.memberId) : undefined;
  const names = new Map(view?.members.map(member => [member.id, [member.name, member.jobTitle].filter(Boolean).join(" · ")]));
  const actor = view?.members.find(member => member.id === view.memberId);
  function commentDraft(id: string, value: string) {
    setComments(current => {
      const next = new Map(current);
      if (value) next.set(id, value);
      else next.delete(id);
      return next;
    });
  }
  const project = view?.projectName || "Свадебный проект";
  const longestName = Math.max(...project.split(" и ").map(name => name.length));
  const roleTitle = view ? crewRoleLabels[view.role] : "";

  return <main className={s.workspace} data-crew-workspace="" data-crew-workspace-role={view?.role}>
    <div className={s.paper}>
      <header>
        <div className={s.brand}>
          <Link href="/" className={s.wordmark} prefetch={false}><Wordmark/></Link>
          {view?.role === "OWNER" && <a className={s.back} href={`/dashboard?project=${encodeURIComponent(siteId)}`}>
            <ArrowLeft size={15} aria-hidden="true" /> Личный кабинет
          </a>}
          {view && <span role="status" data-crew-sync={delayed ? "retry" : "live"}>
            {delayed ? "Нет связи. Подключаемся…" : "Обновляется автоматически"}
          </span>}
        </div>
        <div className={s.title}>
          <div className={s.project}>
            <span className={s.private}><LockKeyhole size={13} aria-hidden="true" /> Кабинет команды</span>
            <h1 data-crew-project="" style={{ "--name-length": longestName } as React.CSSProperties}>{project}</h1>
          </div>
          {view && <div className={s.actor}>
            <strong>{view.name}</strong>
            {actor?.jobTitle && actor.jobTitle !== roleTitle && <span>{actor.jobTitle}</span>}
            {view.name !== roleTitle && <span>{roleTitle}</span>}
          </div>}
        </div>
      </header>

      {view && <nav className={s.nav} aria-label="Разделы команды">
        <button type="button" ref={planNav} data-crew-panel="plan" aria-current={pane === "plan" ? "page" : undefined}
          onClick={() => show("plan")}><CalendarDays size={17} aria-hidden="true" /> План дня</button>
        <button type="button" data-crew-panel="team" aria-current={pane === "team" ? "page" : undefined}
          onClick={() => show("team")}><UsersRound size={17} aria-hidden="true" /> Команда <span aria-hidden="true">{view.members.length}</span></button>
      </nav>}

      {message && <p className={`${s.message} ${message.error ? s.error : ""}`}
        role={message.error ? "alert" : "status"}>{message.text}</p>}

      {!view ? <div className={s.empty}>
        <LockKeyhole size={23} aria-hidden="true" />
        <h2>{loading || busy ? "Открываем кабинет…" : "Кабинет недоступен"}</h2>
        {!loading && denied && <>
          <p role="alert">Попросите у пары новую ссылку. Если это ваша свадьба, войдите в свой аккаунт и откройте план из личного кабинета.</p>
          <a href="/login" className={s.secondary}>Войти в аккаунт</a>
        </>}
        {!loading && !denied && <button type="button" className={s.secondary} disabled={busy} onClick={reload}>Попробовать ещё раз</button>}
      </div> : pane === "team" ? <CrewPeople role={view.role} actorId={view.memberId}
        members={view.members} details={roster} busy={busy} loading={rosterLoading}
        tasks={total} showTasks={showMember}
        assign={manage && !draft && total.length < taskLimit ? memberId => {
          showMember(memberId);
          edit(undefined, memberId);
        } : undefined}
        invite={(name, role, jobTitle, responsibility) => changeMember("invite", { name, role, jobTitle, responsibility })}
        update={(memberId, name, jobTitle, responsibility, previous) => changeMember("update", { memberId, name, jobTitle, responsibility, previous })}
        revoke={memberId => changeMember("revoke", { memberId })}
        invitation={link} dismiss={() => setLink(null)} />
      : <section className={s.plan} aria-labelledby="crew-plan-title" aria-busy={busy}>
        {actor && (actor.responsibility || (!manage && total.length > 0)) && <aside className={s.personalBrief}>
          {actor.responsibility && <><strong>Ваша зона ответственности</strong><p>{actor.responsibility}</p></>}
          {!manage && total.length > 0 && <p className={s.accessLine}>{mine
            ? "Меняйте статус своих задач. Вопросы команде можно задать под любой задачей."
            : "Личных задач пока нет. Вы можете посмотреть общий план и задать вопрос под любой задачей."}</p>}
        </aside>}
        {view.role === "OWNER" && !view.members.length && total.length > 0 && !draft && <div className={s.teamHint}>
          <p>Чтобы назначить ответственных, пригласите организатора или подрядчиков.</p>
          <button type="button" className={s.minor} onClick={() => show("team")}>
            <UsersRound size={16} aria-hidden="true"/> Собрать команду
          </button>
        </div>}
        <CrewPlanTools plan={plan} total={total.length} scope={scope} memberName={selectedMember?.name}
          nextAssignee={view.members.find(person => person.id === plan.next?.assigneeId)?.name}
          mine={mine} busy={busy} programHref={view.role === "OWNER" && !draft && total.length < taskLimit
            ? "/builder/" + encodeURIComponent(siteId) + "?tab=guests&section=day#crew-program" : undefined}
          advance={task => void mutate({ action: "status", taskId: task.id, status: task.status === "TODO" ? "DOING" : "DONE" })}
          status={status} setStatus={setStatus} personal={Boolean(view.memberId)} select={selectScope} jump={jumpToTask}
          create={manage && (total.length || !draft) ? () => edit() : undefined} createDisabled={total.length >= taskLimit || Boolean(draft)} />

        {draft && manage && <CrewTaskEditor key={draft.taskId ?? "new"} draft={draft} members={view.members}
          issue={editingIssue}
          busy={busy} setDraft={setDraft} close={() => setDraft(null)} submit={save} />}

        {visible.length ? <div ref={taskList} className={s.taskList} data-crew-task-list="">
          {visible.map(task => <CrewTaskRow key={task.id} task={task} next={task === plan.next}
            comment={comments.get(task.id) ?? ""} onCommentChange={value => commentDraft(task.id, value)}
            assignee={task.assigneeId ? names.get(task.assigneeId) : undefined}
            canEdit={manage} canSetStatus={manage || Boolean(view.memberId && task.assigneeId === view.memberId)}
            busy={busy} editLocked={Boolean(draft)} edit={() => edit(task)} mutate={mutate} />)}
        </div> : !draft && (!manage || total.length > 0) && <div className={s.empty}>
          <CalendarClock size={23} aria-hidden="true" />
          <h3>{!total.length ? "План дня ещё готовят" : scope === "unassigned" ? "Все задачи распределены"
            : !plan.count && scope === "mine" ? "Вам пока не назначили задач" : "Задач не найдено"}</h3>
          <p>{!total.length ? "Сохраните ссылку из сообщения. Здесь появятся задачи и время. Пока можно познакомиться с командой."
            : scope === "unassigned" ? "У каждой открытой задачи есть ответственный."
            : !plan.count && scope === "mine" ? "Пока можно посмотреть общий план дня." : "Попробуйте изменить фильтры."}</p>
          {total.length > 0 ? <button type="button" className={s.secondary}
            onClick={() => selectScope("all")}>Показать все задачи</button>
            : <button type="button" className={s.secondary} onClick={() => show("team")}>Кто в команде</button>}
        </div>}
        {[...comments].filter(([id]) => !total.some(task => task.id === id)).map(([id, value]) => (
          <div className={s.comments} key={id}>
            <p className={s.quiet}>Задачу удалили. Ваш комментарий не отправлен.</p>
            <p>{value}</p>
            <button type="button" className={s.minor} onClick={() => commentDraft(id, "")}>Удалить черновик</button>
          </div>
        ))}
        {total.length >= taskLimit && <p className={s.quiet}>В плане может быть до {taskLimit} задач.</p>}
      </section>}

      <footer className={s.end}><LockKeyhole size={14} aria-hidden="true" /> Рабочий план не показывается гостям</footer>
    </div>
  </main>;
}
