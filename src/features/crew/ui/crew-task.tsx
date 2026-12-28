"use client";

import { MessageSquare, PencilLine, Trash2, UserRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import {
  crewStatusLabels, type CrewMember, type CrewMutation, type CrewStatus, type CrewTask,
} from "./crew-workspace-types";
import s from "./crew-workspace.module.css";

const formatCommentTime = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

type Mutate = (change: CrewMutation) => Promise<boolean>;
type TaskRowProps = {
  task: CrewTask;
  next: boolean;
  assignee?: string;
  comment: string;
  onCommentChange: (text: string) => void;
  canEdit: boolean;
  canSetStatus: boolean;
  busy: boolean;
  editLocked: boolean;
  edit: () => void;
  mutate: Mutate;
};

export function CrewTaskRow({ task, next, assignee, comment, onCommentChange: setComment, canEdit, canSetStatus, busy, editLocked, edit, mutate }: TaskRowProps) {
  const discussion = useId();
  const statusId = useId();
  const [discuss, setDiscuss] = useState(Boolean(comment));
  const [deleteSnapshot, setDeleteSnapshot] = useState<string | null>(null);
  // A changed task needs a fresh confirmation, even when the ID is stable.
  const deleting = deleteSnapshot !== null && deleteSnapshot === JSON.stringify(task);
  const heading = task.description.trim() || "Задача без описания";
  const phone = task.contactPerson.replace(/[\s()-]/g, "");
  const commentLimit = task.comments.length >= 50;
  return <article className={s.task} data-crew-task={task.id} data-crew-task-status={task.status}
    tabIndex={-1} data-crew-next={next ? "" : undefined} aria-labelledby={statusId + "-title"}>
    <div className={s.clock}>
      {task.time ? <time dateTime={task.time}>{task.time}</time> : <span aria-label="Без времени">—</span>}
      <i aria-hidden="true" />
    </div>
    <div className={s.taskHeading}>
      <h3 id={statusId + "-title"}>{heading}</h3>
      <dl className={s.taskMeta}>
        <div><dt><UserRound size={14} aria-hidden="true" /><span className={s.srOnly}>Ответственный</span></dt>
          <dd>{assignee || (task.assigneeId ? "Бывший участник" : "Не назначен")}</dd></div>
        {task.contactPerson && <div><dt>Контакт</dt><dd>{/^\+?\d{7,15}$/.test(phone)
          ? <a href={"tel:" + phone}>{task.contactPerson}</a> : task.contactPerson}</dd></div>}
      </dl>
    </div>
    <div className={s.actions}>
      <div className={s.statusControl}>
        {canSetStatus ? <label className={s.statusField} htmlFor={statusId}>
          <span className={s.srOnly}>Статус задачи: {heading}</span>
          <select id={statusId} data-crew-action="status" data-status={task.status}
            value={task.status} disabled={busy}
            onChange={event => {
              const status = event.currentTarget.value as CrewStatus;
              if (status !== task.status) void mutate({ action: "status", taskId: task.id, status });
            }}>
            {Object.entries(crewStatusLabels).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
          </select>
        </label> : <span className={s.badge} data-status={task.status}>{crewStatusLabels[task.status]}</span>}
      </div>
      <div className={s.taskTools}>
        <button type="button" className={s.discuss} data-crew-comments="" aria-controls={discussion} title="Обсуждение"
          aria-expanded={discuss} onClick={() => setDiscuss(value => !value)}>
          <MessageSquare size={17} aria-hidden="true" />
          <span className={s.commentLabel}>Обсуждение</span>{task.comments.length > 0 && <span>{task.comments.length}</span>}
        </button>
        {canEdit && <>
          <button type="button" className={s.icon} data-crew-action="edit" onClick={edit} disabled={busy || editLocked}
            title="Изменить задачу" aria-label={"Изменить задачу: " + heading}>
            <PencilLine size={17} aria-hidden="true" />
          </button>
          {!deleting && <button type="button" className={s.icon} aria-label={"Удалить задачу: " + heading} title="Удалить задачу"
            disabled={busy || editLocked} onClick={() => setDeleteSnapshot(JSON.stringify(task))}><Trash2 size={17} aria-hidden="true" /></button>}
        </>}
      </div>
    </div>
    {deleting && canEdit && <div className={s.confirm}>
      <p>Удалить задачу вместе с обсуждением?</p>
      <button type="button" className={s.danger} data-crew-action="delete" disabled={busy}
        onClick={async () => { if (!await mutate({ action: "delete", taskId: task.id })) setDeleteSnapshot(null); }}>Удалить</button>
      <button type="button" className={s.minor} onClick={() => setDeleteSnapshot(null)} disabled={busy}>Отмена</button>
    </div>}
    <div className={s.comments} id={discussion} hidden={!discuss}>
      {discuss && <>
        {task.comments.length ? <ol aria-label="Комментарии к задаче" className={s.thread}>
          {task.comments.map(item => {
            const date = new Date(item.createdAt);
            return <li key={item.id}>
              <div><strong>{item.author}</strong>
                {Number.isFinite(date.getTime()) && <time dateTime={item.createdAt}>{formatCommentTime.format(date)}</time>}
              </div>
              <p>{item.body}</p>
            </li>;
          })}
        </ol> : <p className={s.quiet}>Комментариев пока нет.</p>}
        {commentLimit ? <><p className={s.quiet}>В этой задаче уже 50 комментариев.</p>
          {comment && <p>Не отправлено: {comment}</p>}</> :
          <form className={s.commentForm} onSubmit={async event => {
            event.preventDefault();
            if (comment.trim() && await mutate({ action: "comment", taskId: task.id, body: comment.trim() })) setComment("");
          }}>
            <label className={s.field}><span>Комментарий</span>
              <textarea rows={2} aria-label="Комментарий" disabled={busy} placeholder="Что нужно уточнить команде?" maxLength={500}
                value={comment} onChange={event => setComment(event.currentTarget.value)} />
            </label>
            <button type="submit" className={s.secondary} data-crew-action="comment" disabled={busy || !comment.trim()}>Добавить комментарий</button>
          </form>}
      </>}
    </div>
  </article>;
}

type TaskFields = Pick<CrewTask, "time" | "description" | "contactPerson" | "assigneeId">;
export type CrewTaskDraft = TaskFields & { taskId?: string; base?: TaskFields };

type TaskEditorProps = {
  draft: CrewTaskDraft;
  members: CrewMember[];
  issue: "removed" | "changed" | null;
  busy: boolean;
  setDraft: (draft: CrewTaskDraft) => void;
  close: () => void;
  submit: () => void;
};

export function CrewTaskEditor({ draft, members, issue, busy, setDraft, close, submit }: TaskEditorProps) {
  const input = useRef<HTMLTextAreaElement>(null);
  const heading = useId();
  const isEdit = Boolean(draft.taskId);
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
    input.current?.scrollIntoView({ block: "nearest" });
  }, [draft.taskId]);
  return <form className={s.taskForm} aria-labelledby={heading} data-crew-task-form={isEdit ? "edit" : "new"}
    onSubmit={event => { event.preventDefault(); submit(); }}>
    <h3 id={heading}>{isEdit ? "Редактировать задачу" : "Новая задача"}</h3>
    {issue && <p role="status" className={s.quiet}>{issue === "removed" ? "Этой задачи больше нет в плане."
      : "Задача изменилась. Откройте её заново."} Скопируйте нужный текст перед закрытием формы.</p>}
    <div className={s.editorFields}>
      <label className={s.field}><span>Время</span>
        <input type="time" aria-label="Время" required disabled={busy} value={draft.time} onChange={event => setDraft({ ...draft, time: event.currentTarget.value })} />
      </label>
      <label className={s.field}><span>Ответственный</span>
        <select aria-label="Ответственный" disabled={busy} value={draft.assigneeId ?? ""} onChange={event => setDraft({ ...draft, assigneeId: event.currentTarget.value || null })}>
          <option value="">Не назначен</option>
          {draft.assigneeId && !members.some(member => member.id === draft.assigneeId) &&
            <option value={draft.assigneeId}>Бывший участник</option>}
          {members.map(member => <option value={member.id} key={member.id}>{member.name}{member.jobTitle ? " · " + member.jobTitle : ""}</option>)}
        </select>
      </label>
      <label className={`${s.field} ${s.whole}`}><span>Задача</span>
        <textarea aria-label="Задача" required rows={2} disabled={busy} ref={input} placeholder="Например, встретить фотографа у входа"
          maxLength={500} value={draft.description} onChange={event => setDraft({ ...draft, description: event.currentTarget.value })} />
      </label>
      <label className={`${s.field} ${s.whole}`}><span>Контактное лицо <small>необязательно</small></span>
        <input aria-label="Контактное лицо" disabled={busy} value={draft.contactPerson} maxLength={200} placeholder="Имя или телефон"
          onChange={event => setDraft({ ...draft, contactPerson: event.currentTarget.value })} />
      </label>
    </div>
    <div className={s.formActions}>
      <button className={s.primary} type="submit" data-crew-action={isEdit ? "save" : "create"}
        disabled={busy || Boolean(issue) || !draft.time || !draft.description.trim()}>{isEdit ? "Сохранить задачу" : "Добавить задачу"}</button>
      <button className={s.secondary} type="button" onClick={close} disabled={busy}>Отмена</button>
    </div>
  </form>;
}
