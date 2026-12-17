"use client";

import { ArrowUpRight, ChevronDown, Copy, Link2, PencilLine, Plus, UserRoundPlus, UsersRound } from "lucide-react";
import { useId, useRef, useState } from "react";

import { crewRoleLabels, crewStatusLabels, type CrewMember, type CrewMemberDetails, type CrewMemberRole,
  type CrewProfile, type CrewRole, type CrewTask } from "./crew-workspace-types";
import s from "./crew-workspace.module.css";

const formatExpiry = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" });
const presets: Record<string, string> = {
  "Организатор": "Собрать финальный план, подтвердить время с подрядчиками.",
  "Координатор": "Встречать команду, следить за таймингом на площадке.",
  "Ведущий": "Провести церемонию и банкет, согласовать паузы с диджеем.",
  "Фотограф": "Снять сборы, церемонию и семейные портреты.",
  "Видеограф": "Снять церемонию и записать звук клятв.",
  "Диджей / звук": "Проверить микрофоны и подготовить треки для выхода.",
  "Декоратор / флорист": "Оформить площадку и проверить готовность до прихода гостей.",
  "Представитель площадки": "Открыть доступ подрядчикам, согласовать подачу блюд.",
  "Визажист / стилист": "Подготовить образ к началу съёмки сборов.",
  "Трансфер": "Согласовать машины и время подачи.",
};
const profileKeys = ["name", "jobTitle", "responsibility"] as const;
type ProfileDraft = CrewProfile & {name: string};
const blankProfile: ProfileDraft = {name:"", jobTitle:"", responsibility:""};

function profileOf(person: CrewMember): ProfileDraft {
  return {name:person.name, jobTitle:person.jobTitle ?? "", responsibility:person.responsibility ?? ""};
}
function trimmed(form: ProfileDraft): ProfileDraft {
  return {name:form.name.trim(), jobTitle:form.jobTitle.trim(), responsibility:form.responsibility.trim()};
}

function ProfileFields({ value, change, busy }: { value: ProfileDraft; change: (next: ProfileDraft) => void; busy: boolean }) {
  const [custom, setCustom] = useState(Boolean(value.jobTitle && !Object.hasOwn(presets, value.jobTitle)));
  const hint = Object.hasOwn(presets,value.jobTitle) ? presets[value.jobTitle] : "";
  return <div className={s.profileFields}>
    <label className={s.field}><span>Имя участника</span>
      <input required disabled={busy} value={value.name} onChange={event => change({...value,name:event.currentTarget.value})}
        maxLength={80} placeholder="Например, Анна" />
    </label>
    <label className={s.field}><span>Должность</span>
      <select aria-label="Должность" required disabled={busy} value={custom ? "custom" : value.jobTitle}
        onChange={event => {
          const selected = event.currentTarget.value;
          setCustom(selected === "custom");
          change({...value,jobTitle:selected === "custom" ? "" : selected});
        }}>
        <option value="">Выберите должность</option>
        {Object.keys(presets).map(job => <option key={job}>{job}</option>)}
        <option value="custom">Своя должность</option>
      </select>
    </label>
    {custom && <label className={s.field + " " + s.whole}><span>Название должности</span>
      <input required disabled={busy} maxLength={80} value={value.jobTitle}
        onChange={event => change({...value,jobTitle:event.currentTarget.value})} placeholder="Например, постановщик танца" />
    </label>}
    <label className={s.field + " " + s.whole}><span>За что отвечает <small>необязательно</small></span>
      <textarea rows={2} disabled={busy} value={value.responsibility} maxLength={300}
        onChange={event => change({...value,responsibility:event.currentTarget.value})}
        placeholder={hint || "Что нужно подготовить или проконтролировать?"} />
    </label>
    {hint && !value.responsibility && <button type="button" className={s.profileExample}
      onClick={() => change({...value,responsibility:hint})} disabled={busy}>
      Подставить пример обязанностей
    </button>}
  </div>;
}

type Invitation = { url: string; memberName: string };
type PeopleProps = {
  role: CrewRole;
  actorId: string | null;
  members: CrewMember[];
  details: CrewMemberDetails[] | null;
  tasks: CrewTask[];
  showTasks: (memberId: string) => void;
  assign?: (memberId: string) => void;
  busy: boolean;
  loading: boolean;
  invite: (name: string, role: CrewMemberRole, jobTitle: string, responsibility: string) => Promise<boolean>;
  update: (memberId: string, name: string, jobTitle: string, responsibility: string, previous: ProfileDraft) => Promise<boolean>;
  revoke: (memberId: string) => Promise<boolean>;
  invitation: Invitation | null;
  dismiss: () => void;
};

export function CrewPeople({ role, actorId, members, details, tasks, showTasks, assign, busy, loading, invite, update, revoke, invitation, dismiss }: PeopleProps) {
  const title = useId();
  const accessHint = useId();
  const linkField = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ProfileDraft>(blankProfile);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteRole, setInviteRole] = useState<CrewMemberRole>("MEMBER");
  const [editing, setEditing] = useState<{id:string; base:ProfileDraft; data:ProfileDraft} | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState("");
  const manage = role !== "MEMBER";
  const activeIds = new Set(members.map(person => person.id));
  const history = (details ?? []).filter(person => !activeIds.has(person.id));
  const byId = new Map(details?.map(member => [member.id, member]));

  async function copy() {
    if (!invitation) return;
    try {
      await navigator.clipboard.writeText(invitation.url);
      setCopyNote("Ссылка скопирована.");
    } catch {
      linkField.current?.focus();
      linkField.current?.select();
      setCopyNote("Ссылка выделена. Скопируйте её вручную.");
    }
  }

  return <section className={s.people} aria-labelledby={title} aria-busy={loading}>
    <header className={s.sectionHeading}>
      <div>
        <h2 id={title}>Состав команды</h2>
        <p>{manage ? "Для каждого участника создайте отдельную ссылку." : "Откройте задачи участника, чтобы сверить время и детали."}</p>
      </div>
      {manage && !showInvite && <button type="button" className={s.primary} disabled={busy}
        onClick={() => {setShowInvite(true); setEditing(null); setConfirm(null);}}>
        <UserRoundPlus size={17} aria-hidden="true" /> Пригласить участника
      </button>}
    </header>
    {manage && showInvite && <form className={s.inviteForm} onSubmit={async event => {
      event.preventDefault();
      const { name, jobTitle, responsibility } = trimmed(form);
      if (name && jobTitle && await invite(name, role === "OWNER" ? inviteRole : "MEMBER", jobTitle, responsibility)) {
        setForm(blankProfile);
        setInviteRole("MEMBER");
        setShowInvite(false);
        setCopyNote("");
      }
    }}>
      <h3>Новый участник</h3>
      <ProfileFields value={form} change={setForm} busy={busy} />
      {role === "OWNER" && <label className={s.field + " " + s.permissionsField}><span>Права доступа</span>
        <select aria-describedby={accessHint} disabled={busy} value={inviteRole} onChange={event => setInviteRole(event.currentTarget.value as CrewMemberRole)}>
          <option value="MEMBER">Участник команды</option>
          <option value="ORGANIZER">Организатор</option>
        </select>
      </label>}
      <p className={s.accessLine} id={accessHint}>
        {role === "OWNER" && inviteRole === "ORGANIZER"
          ? "Организатор сможет менять весь план, приглашать участников и закрывать им доступ."
          : "Участник видит весь план, обсуждает любые задачи и меняет статус только своих."}
        {role === "OWNER" && " Должность не меняет права доступа."}
      </p>
      <div className={s.formActions}>
        <button type="submit" className={s.primary} data-crew-action="invite" disabled={busy || loading || !form.name.trim() || !form.jobTitle.trim()}>
          <Link2 size={17} aria-hidden="true" /> Создать ссылку
        </button>
        <button type="button" className={s.secondary} disabled={busy} onClick={() => {
          setForm(blankProfile); setInviteRole("MEMBER"); setShowInvite(false);
        }}>Отмена</button>
      </div>
    </form>}
    {manage && invitation && <aside className={s.invitation} aria-label="Персональная ссылка">
      <p><Link2 size={17} aria-hidden="true" /> <strong>Ссылка для «{invitation.memberName}»</strong></p>
      <span>Скопируйте ссылку сейчас и отправьте лично. Она действует 30 дней. После обновления страницы её нельзя будет скопировать снова.</span>
      <div className={s.linkLine}>
        <input ref={linkField} readOnly type="text" data-crew-invitation-link=""
          aria-label="Персональная ссылка участника" value={invitation.url} onFocus={event => event.currentTarget.select()} />
        <button type="button" className={s.secondary} data-crew-action="copy" onClick={() => void copy()}>
          <Copy size={17} aria-hidden="true" /> Скопировать
        </button>
      </div>
      <div className={s.linkFooter}>
        <small role="status">{copyNote}</small>
        <button type="button" className={s.minor} onClick={dismiss}>Скрыть ссылку</button>
      </div>
    </aside>}
    {members.length ? <ul role="list" className={s.roster}>
      {members.map(member => {
        const detail = byId.get(member.id);
        const position = member.jobTitle || crewRoleLabels[member.role];
        const assigned = tasks.filter(task => task.assigneeId === member.id)
          .sort((a,b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
        const finished = assigned.filter(task => task.status === "DONE").length;
        const canManage = manage && (role === "OWNER" || member.role === "MEMBER");
        const draft = editing?.id === member.id ? editing : null;
        const current = profileOf(member);
        const conflict = Boolean(draft && profileKeys.some(field => draft.base[field] !== current[field]));
        return <li key={member.id} data-crew-member={member.id} data-revoked={false} className={s.member}>
          <div className={s.memberHead}>
            <span className={s.avatar} aria-hidden="true">{Array.from(member.name.trim())[0]?.toUpperCase() || "?"}</span>
            <div className={s.identity}>
              <span className={s.position}>{position}</span>
              <strong>{member.name}{member.id === actorId ? " (вы)" : ""}</strong>
            </div>
            {canManage && !draft && <button type="button" className={s.icon} aria-label={"Изменить карточку: " + member.name}
              disabled={busy} onClick={() => {setEditing({id:member.id,base:current,data:current}); setConfirm(null);}}>
              <PencilLine size={17} aria-hidden="true" />
            </button>}
          </div>
          {member.responsibility && <p className={s.responsibility}>{member.responsibility}</p>}
          <div className={s.memberFacts}>
            <span>{member.role === "ORGANIZER" ? "Управляет командой" : "Работает с задачами"}</span>
            {manage && detail && <span>{detail.revokedAt ? "Доступ закрыт" : "До " + formatExpiry.format(new Date(detail.expiresAt))}</span>}
          </div>
          {draft && <form className={s.profileEdit} onSubmit={async event => {
            event.preventDefault();
            const { name, jobTitle, responsibility } = trimmed(draft.data);
            if (!conflict && name && jobTitle && await update(member.id,name,jobTitle,responsibility,draft.base)) setEditing(null);
          }}>
            {conflict && <p role="status" className={s.quiet}>Карточку уже изменили. Скопируйте нужные правки и откройте её заново.</p>}
            <ProfileFields value={draft.data} change={data => setEditing({...draft,data})} busy={busy} />
            <div className={s.formActions}>
              <button type="submit" className={s.primary} disabled={busy || conflict || !draft.data.name.trim() || !draft.data.jobTitle.trim()}>Сохранить карточку</button>
              <button type="button" className={s.secondary} disabled={busy} onClick={() => setEditing(null)}>Отмена</button>
            </div>
          </form>}
          {assigned.length ? <details className={s.memberTasks}>
            <summary><span>Задачи</span><strong>{finished} из {assigned.length} готово</strong><ChevronDown size={16} aria-hidden="true" /></summary>
            <ul>{assigned.map(task => <li key={task.id}>
              <time dateTime={task.time || undefined}>{task.time || "—"}</time>
              <span>{task.description}</span>
              <small data-state={task.status}>{crewStatusLabels[task.status]}</small>
            </li>)}</ul>
          </details> : <p className={s.noAssignment}>Задачи пока не назначены</p>}
          {!draft && confirm !== member.id && (assigned.length > 0 || canManage) && <div className={s.memberFooter}>
            {!assigned.length && assign && <button type="button" className={s.minor}
              aria-label={"Назначить задачу: " + member.name} disabled={busy || Boolean(editing) || showInvite}
              onClick={() => assign(member.id)}><Plus size={16} aria-hidden="true" /> Назначить задачу</button>}
            {assigned.length > 0 && <button type="button" className={s.minor} data-crew-member-plan=""
              aria-label={"Задачи в плане: " + member.name} disabled={busy || Boolean(editing) || showInvite}
              onClick={() => showTasks(member.id)}>Задачи в плане <ArrowUpRight size={16} aria-hidden="true" /></button>}
            {canManage && <button type="button" className={s.revoke} disabled={busy}
              onClick={() => setConfirm(member.id)}>Закрыть доступ</button>}
          </div>}
          {canManage && confirm === member.id && <div className={s.confirm}>
            <p>Персональная ссылка перестанет работать. {assigned.length > finished && "Открытым задачам понадобится новый ответственный."}</p>
            <button type="button" className={s.danger} data-crew-action="revoke" disabled={busy}
              onClick={async () => { if (await revoke(member.id)) setConfirm(null); }}>Закрыть доступ</button>
            <button type="button" className={s.minor} disabled={busy} onClick={() => setConfirm(null)}>Отмена</button>
          </div>}
        </li>;
      })}
    </ul> : <div className={s.empty}>
      <UsersRound size={23} aria-hidden="true" />
      <h3>{loading ? "Загружаем команду…" : "Пока нет приглашённых"}</h3>
      {!loading && manage && <p>Пригласите первого участника и назначьте ему задачи в плане дня.</p>}
    </div>}
    {manage && history.length > 0 && <details className={s.history}>
      <summary>Неактивные ссылки · {history.length}</summary>
      <ul>{history.map(person => <li key={person.id}><strong>{person.name}</strong>
        <span>{person.jobTitle || crewRoleLabels[person.role]}</span>
        <span>{person.revokedAt ? "Доступ закрыт" : "Срок ссылки истёк"}</span></li>)}</ul>
    </details>}
  </section>;
}
