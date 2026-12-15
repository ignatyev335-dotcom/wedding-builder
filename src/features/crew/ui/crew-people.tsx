"use client";

import { Copy, Link2, UserRoundPlus, UsersRound } from "lucide-react";
import { useId, useRef, useState } from "react";

import { crewRoleLabels, type CrewMember, type CrewMemberDetails, type CrewMemberRole, type CrewRole } from "./crew-workspace-types";
import s from "./crew-workspace.module.css";

const formatExpiry = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" });

function expiry(member: CrewMemberDetails, now: number) {
  if (member.revokedAt) return "Доступ закрыт";
  const date = new Date(member.expiresAt);
  if (!Number.isFinite(date.getTime())) return "";
  return date.getTime() <= now ? "Срок ссылки истёк" : "До " + formatExpiry.format(date);
}

type Invitation = { url: string; memberName: string };
type PeopleProps = {
  role: CrewRole;
  actorId: string | null;
  members: CrewMember[];
  details: CrewMemberDetails[] | null;
  busy: boolean;
  loading: boolean;
  invite: (name: string, role: CrewMemberRole) => Promise<boolean>;
  revoke: (memberId: string) => Promise<boolean>;
  invitation: Invitation | null;
  dismiss: () => void;
};

export function CrewPeople({ role, actorId, members, details, busy, loading, invite, revoke, invitation, dismiss }: PeopleProps) {
  const title = useId();
  const linkField = useRef<HTMLInputElement>(null);
  const [now] = useState(() => Date.now());
  const [name, setName] = useState("");
  const [inviteRole, setInviteRole] = useState<CrewMemberRole>("MEMBER");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState("");
  const manage = role !== "MEMBER";
  const roster = details ?? members;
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
        <h2 id={title}>Команда</h2>
        <p>У каждого участника своя ссылка на рабочий план.</p>
      </div>
    </header>
    {manage && <>
      <form className={s.inviteForm} onSubmit={async event => {
        event.preventDefault();
        if (name.trim() && await invite(name.trim(), role === "OWNER" ? inviteRole : "MEMBER")) {
          setName("");
          setCopyNote("");
        }
      }}>
        <label className={s.field}><span>Имя участника</span>
          <input required disabled={busy} value={name} onChange={event => setName(event.currentTarget.value)}
            maxLength={80} placeholder="Например, Анна" />
        </label>
        {role === "OWNER" && <label className={s.field}><span>Роль</span>
          <select aria-label="Роль" disabled={busy} value={inviteRole} onChange={event => setInviteRole(event.currentTarget.value as CrewMemberRole)}>
            <option value="MEMBER">Участник</option>
            <option value="ORGANIZER">Организатор</option>
          </select>
        </label>}
        <button type="submit" className={s.primary} data-crew-action="invite" disabled={busy || loading || !name.trim()}>
          <UserRoundPlus size={17} aria-hidden="true" /> Создать ссылку
        </button>
      </form>
      {invitation && <aside className={s.invitation} aria-label="Персональная ссылка">
        <p><Link2 size={17} aria-hidden="true" /> <strong>Ссылка для «{invitation.memberName}»</strong></p>
        <span>Передайте ссылку только этому человеку. Она действует 30 дней и показывается здесь один раз.</span>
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
    </>}
    {roster.length > 0 ? <ul role="list" className={s.roster}>
      {roster.map(member => {
        const detail = byId.get(member.id);
        const ended = Boolean(detail?.revokedAt);
        const detailText = detail ? expiry(detail, now) : "";
        const canRevoke = manage && !ended && !(detail && Date.parse(detail.expiresAt) <= now) && (role === "OWNER" || member.role === "MEMBER");
        return <li key={member.id} data-crew-member={member.id} data-revoked={ended} className={s.member}>
          <span className={s.avatar} aria-hidden="true">{Array.from(member.name.trim())[0]?.toUpperCase() || "?"}</span>
          <div className={s.identity}>
            <strong>{member.name}{member.id === actorId ? " (вы)" : ""}</strong>
            <span>{crewRoleLabels[member.role]}{detailText ? " · " + detailText : ""}</span>
          </div>
          {canRevoke && confirm !== member.id &&
            <button type="button" className={s.minor} disabled={busy || loading} onClick={() => setConfirm(member.id)}>
              Закрыть доступ
            </button>}
          {canRevoke && confirm === member.id && <div className={s.confirm}>
            <p>Персональная ссылка этого участника перестанет работать.</p>
            <button type="button" className={s.danger} data-crew-action="revoke" disabled={busy}
              onClick={async () => { if (await revoke(member.id)) setConfirm(null); }}>Закрыть доступ</button>
            <button type="button" className={s.minor} disabled={busy} onClick={() => setConfirm(null)}>Отмена</button>
          </div>}
        </li>;
      })}
    </ul> : <div className={s.empty}>
      <UsersRound size={23} aria-hidden="true" />
      <h3>{loading ? "Загружаем команду…" : "Пока нет приглашённых"}</h3>
      {!loading && manage && <p>Создайте первую персональную ссылку выше.</p>}
    </div>}
  </section>;
}
