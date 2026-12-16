"use client";

import { Archive, ArchiveRestore, ArrowRight, Eye, Pencil, Plus, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import ui from "../ui/visual-editor.module.css";
import s from "../ui/workspace.module.css";
import directory from "./client-directory.module.css";
import { recordDemoAction, useDemoState } from "./state";

const statuses = { DRAFT: "Черновик", PUBLISHED: "Опубликован", ARCHIVED: "Архив" } as const;
// Old browser-local fixtures may still have extra keys; they are neither read nor overwritten here.
export type DemoClient = { id: string; name: string; email: string };
type Invitation = {
  partnerOneName: string;
  partnerTwoName: string;
  ceremonyTime: string;
  weddingDate: string;
  venueName: string;
  invitationText: string;
};
export type DemoProject = Invitation & {
  id: string;
  slug: string;
  ownerId: string;
  guestsCount: number;
  status: keyof typeof statuses;
  published?: Invitation;
};

export const demoClients: DemoClient[] = [
  { id: "c1", name: "Варвара", email: "varvara@example.test" },
  { id: "c2", name: "Михаил", email: "mikhail@example.test" },
  { id: "c3", name: "Лада", email: "lada@example.test" },
];

const sample: Invitation = {
  partnerOneName: "Степан", partnerTwoName: "Варвара", ceremonyTime: "18:00",
  weddingDate: "2027-09-04", venueName: "Усадьба «Сосны»",
  invitationText: "Собираем наших любимых за одним столом. Будем рады провести этот вечер вместе с вами!",
};

export const demoProjects: DemoProject[] = [
  { ...sample, id: "p1", slug: "varvara-stepan", ownerId: "c1", guestsCount: 8, status: "PUBLISHED", published: sample },
  { id: "p2", slug: "taisiya-mikhail", ownerId: "c2", guestsCount: 2, status: "DRAFT",
    partnerOneName: "Михаил", partnerTwoName: "Таисия", ceremonyTime: "16:30",
    weddingDate: "2027-02-20", venueName: "Лесной дом",
    invitationText: "Встретимся под зимними соснами. Возьмите с собой тёплые варежки для прогулки." },
  { id: "p3", slug: "lada-gleb", ownerId: "c3", guestsCount: 5, status: "ARCHIVED",
    partnerOneName: "Глеб", partnerTwoName: "Лада", ceremonyTime: "15:00",
    weddingDate: "2026-07-18", venueName: "Яблоневый сад",
    invitationText: "Приглашаем вас на нашу свадьбу. В этот день мы хотим быть с самыми близкими." },
];

function editorUrl(id: string) {
  return "/admin/demo?section=editor&project=" + encodeURIComponent(id);
}

function names(item: Invitation) {
  return [item.partnerOneName.trim(), item.partnerTwoName.trim()].filter(Boolean).join(" и ");
}

function calendarDate(value: string) {
  const date = new Date(value + "T00:00:00Z");
  return Number.isNaN(date.valueOf()) ? "Дата не выбрана"
    : date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function snapshot(item: Invitation): Invitation {
  const { partnerOneName, partnerTwoName, ceremonyTime, weddingDate, venueName, invitationText } = item;
  return { partnerOneName, partnerTwoName, ceremonyTime, weddingDate, venueName, invitationText };
}

function unpublishedEdits(project: DemoProject) {
  return project.published && JSON.stringify(snapshot(project)) !== JSON.stringify(snapshot(project.published));
}

export function DemoProjects({ ownerId }: { ownerId?: string }) {
  const [projects, setProjects] = useDemoState("projects", demoProjects);
  const [clients] = useDemoState("clients", demoClients);
  const [status, setStatus] = useState("ALL");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const owner = (project: DemoProject) => clients.find(client => client.id === project.ownerId);
  const scopedClient = ownerId === undefined ? undefined : clients.find(client => client.id === ownerId);
  const scope = ownerId === undefined ? projects : scopedClient ? projects.filter(project => project.ownerId === scopedClient.id) : [];
  const filtered = scope.filter(project => (status === "ALL" || project.status === status)
    && [names(project), project.slug, project.venueName, owner(project)?.name, owner(project)?.email]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  function changeStatus(project: DemoProject, next: DemoProject["status"]) {
    setProjects(current => current.map(item => item.id === project.id ? {
      ...item, status: next, published: next === "PUBLISHED" ? snapshot(item) : undefined,
    } : item));
    const action = next === "ARCHIVED" ? "В архиве" : next === "PUBLISHED" ? "Опубликовано в демо" : "Возвращено в черновики";
    const text = action + ": " + names(project);
    setMessage(text);
    recordDemoAction(text);
  }

  return (
    <section className={s.paper} data-demo-projects="">
      {ownerId !== undefined && <div className={directory.ownerBanner}>
        <strong>{scopedClient ? `Приглашения клиента: ${scopedClient.name}` : "Нет такого клиента в демо."}</strong>
        <Link className={directory.listLink} href="/admin/demo?section=projects" prefetch={false}>Все приглашения</Link>
      </div>}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <label className="visual-field min-w-0 flex-1 basis-64">
          <span>Поиск по приглашениям</span>
          <input type="search" value={query} placeholder="Пара, клиент, адрес или место" onChange={event => setQuery(event.target.value)} />
        </label>
        {ownerId === undefined && <Link className="admin-primary-button" href={editorUrl("new")} prefetch={false}><Plus size={16} aria-hidden="true"/>Создать приглашение</Link>}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Статус приглашения">
        {Object.entries({ ALL: "Все", DRAFT: "Черновики", PUBLISHED: "Опубликованные", ARCHIVED: "Архив" }).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={status === id}
            className={status === id ? "admin-primary-button" : "admin-secondary-button"}
            onClick={() => { setStatus(id); setMessage(""); }}>{label}</button>
        ))}
      </div>
      <p className={s.empty} role="status">{message || `Найдено: ${filtered.length} из ${scope.length}`}</p>
      {filtered.map(project => (
        <article className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 py-4" key={project.id}>
          <div className="grid min-w-0 flex-1 basis-56 gap-1 [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-2">
              <strong>{names(project)}</strong>
              <span className={s.status} data-state={project.status}>{statuses[project.status]}</span>
              {unpublishedEdits(project) && <small>Есть правки</small>}
            </div>
            <small>{calendarDate(project.weddingDate)} · {project.ceremonyTime} · гостей: {project.guestsCount}</small>
            <small>{owner(project)?.email} · {project.slug}</small>
          </div>
          <div className="flex min-w-0 flex-wrap gap-2">
            <Link href={editorUrl(project.id)} prefetch={false} className={s.editorLink}>
              <Pencil size={14} aria-hidden="true" /> Редактор
            </Link>
            {project.status === "ARCHIVED" ? (
              <button type="button" className={s.editorLink} onClick={() => changeStatus(project, "DRAFT")}>
                <ArchiveRestore size={14} aria-hidden="true" /> В черновики
              </button>
            ) : <>
              {(project.status === "DRAFT" || unpublishedEdits(project)) &&
                <button type="button" className={s.editorLink} onClick={() => changeStatus(project, "PUBLISHED")}>
                  {project.status === "PUBLISHED" ? "Обновить публикацию" : "Опубликовать в демо"}
                </button>}
              <button type="button" className={s.editorLink} onClick={() => changeStatus(project, "ARCHIVED")}>
                <Archive size={14} aria-hidden="true" /> В архив
              </button>
            </>}
          </div>
        </article>
      ))}
      {!filtered.length && (
        query || status !== "ALL"
          ? <button type="button" className="admin-secondary-button"
              onClick={() => { setQuery(""); setStatus("ALL"); setMessage(""); }}>Сбросить фильтры</button>
          : scopedClient && <p className={s.empty}>У клиента пока нет приглашений.</p>
      )}
    </section>
  );
}

export function DemoClients() {
  const [projects] = useDemoState("projects", demoProjects);
  const [clients] = useDemoState("clients", demoClients);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase("ru");
  const filtered = clients.filter(client => `${client.name} ${client.email}`.toLocaleLowerCase("ru").includes(needle));
  const counts = new Map<string, number>();
  for (const project of projects) counts.set(project.ownerId, (counts.get(project.ownerId) ?? 0) + 1);

  return (
    <section className={s.paper} data-demo-clients="">
      <label className={ui.field}>
        <span>Поиск клиентов</span>
        <input type="search" placeholder="Имя или почта" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <p role="status" className={s.empty}>Найдено: {filtered.length} из {clients.length}</p>
      {filtered.length > 0 ? <table className={directory.table} aria-label="Клиенты демо">
        <thead><tr><th scope="col">Клиент</th><th scope="col">Приглашения</th></tr></thead>
        <tbody>
          {filtered.map(client => {
            const count = counts.get(client.id) ?? 0;
            return <tr key={client.id}>
              <th scope="row">{client.name}<small>{client.email}</small></th>
              <td><div className={directory.projectCell}>
                <span className={directory.projectCount}>{count}</span>
                {count > 0 && <Link className={directory.listLink}
                  href={"/admin/demo?section=projects&owner=" + encodeURIComponent(client.id)} prefetch={false}>
                  К приглашениям <ArrowRight size={14} aria-hidden="true" />
                </Link>}
              </div></td>
            </tr>;
          })}
        </tbody>
      </table> : <p className={s.empty}>По этому запросу нет клиентов.</p>}
    </section>
  );
}

export function DemoEditor({ projectId }: { projectId?: string }) {
  const [projects, setProjects] = useDemoState("projects", demoProjects);
  const [clients] = useDemoState("clients", demoClients);
  const active = projectId === "new" ? {
    id: "new", slug: "", ownerId: clients[0]?.id ?? "", guestsCount: 0, status: "DRAFT" as const,
    partnerOneName: "", partnerTwoName: "", ceremonyTime: "18:00", weddingDate: "",
    venueName: "", invitationText: "Приглашаем вас на нашу свадьбу!",
  } : projectId === undefined ? projects[0] : projects.find(item => item.id === projectId);

  if (!active) return <section className={s.paper}>
    <p>Такого приглашения в демо нет.</p>
    <Link href="/admin/demo?section=projects" className={s.returnLink} prefetch={false}>К приглашениям</Link>
  </section>;
  return <EditorForm key={active.id} project={active} projects={projects} clients={clients} setProjects={setProjects} />;
}

function EditorForm({ project, projects, clients, setProjects }: {
  project: DemoProject; projects: DemoProject[]; clients: DemoClient[];
  setProjects: (update: (prev: DemoProject[]) => DemoProject[]) => void;
}) {
  const router = useRouter();
  const [changes, setChanges] = useState<Partial<Invitation & {ownerId: string}>>({});
  const [live, setLive] = useState(false);
  const [message, setMessage] = useState("");
  const draft = { ...project, ...changes };
  const display = live && project.published ? project.published : draft;
  const isNew = project.id === "new";
  const dirty = draft.ownerId !== project.ownerId
    || JSON.stringify(snapshot(draft)) !== JSON.stringify(snapshot(project));
  const archived = project.status === "ARCHIVED";
  const canLeave = () => !dirty || window.confirm("Перейти без сохранения правок?");
  function edit(field: keyof Invitation | "ownerId", value: string) {
    setChanges(previous => ({ ...previous, [field]: value }));
    setMessage("");
    setLive(false);
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.partnerOneName.trim() || !draft.partnerTwoName.trim()) {
      setMessage("Укажи оба имени.");
      return;
    }
    const id = isNew ? "p-" + crypto.randomUUID() : project.id;
    const saved = { ...draft, id, slug: isNew ? "demo-" + id.slice(2, 10) : project.slug,
      partnerOneName: draft.partnerOneName.trim(), partnerTwoName: draft.partnerTwoName.trim() };
    setProjects(current => isNew ? [saved, ...current] : current.map(item => item.id === id
      // Keep the project publication and status from current storage, not the
      // values that happened to be visible while the editor was open.
      ? { ...item, ...snapshot(saved), ownerId: saved.ownerId }
      : item));
    recordDemoAction((isNew ? "Создано приглашение: " : "Сохранён черновик: ") + names(saved));
    setChanges({});
    setMessage("Черновик сохранён в демо.");
    if (isNew) router.replace(editorUrl(id));
  }

  return (
    <div className={ui.editor} data-demo-editor="">
      <form className={ui.controls} id="edit-demo-invitation-fields" onSubmit={save} aria-label="Редактирование приглашения в демо">
        <label className={ui.field}>
          <span>Проект</span>
          <select value={project.id} onChange={event => { if (canLeave()) router.push(editorUrl(event.target.value)); }}>
            <option value="new">Новое приглашение</option>
            {projects.map(item => <option key={item.id} value={item.id}>{names(item)}</option>)}
          </select>
        </label>
        <label className={ui.field}>
          <span>Клиент</span>
          <select required value={draft.ownerId} onChange={event => edit("ownerId", event.target.value)}>
            <option value="" disabled>Выбрать клиента</option>
            {draft.ownerId && !clients.some(client => client.id === draft.ownerId) &&
              <option value={draft.ownerId} disabled>Клиента нет в списке</option>}
            {clients.map(client => <option key={client.id} value={client.id}>{client.name} · {client.email}</option>)}
          </select>
        </label>
        <a className={ui.jump} href="#demo-preview"><Eye size={16} aria-hidden="true"/>К предпросмотру</a>
        <div className={ui.panel} aria-label="Содержание приглашения">
          <div className={ui.nameFields}>
            <label className={ui.field}><span>Имя жениха</span>
              <input type="text" maxLength={60} required value={draft.partnerOneName} onChange={event => edit("partnerOneName", event.target.value)} />
            </label>
            <label className={ui.field}><span>Имя невесты</span>
              <input type="text" maxLength={60} required value={draft.partnerTwoName} onChange={event => edit("partnerTwoName", event.target.value)} />
            </label>
          </div>
          {([
            ["weddingDate", "Дата свадьбы", "date"], ["ceremonyTime", "Время начала церемонии", "time"],
            ["venueName", "Название площадки", "text"],
          ] as const).map(([field, label, type]) =>
            <label key={field} className={ui.field}><span>{label}</span>
              <input type={type} required={field !== "venueName"} maxLength={field === "venueName" ? 160 : undefined}
                value={draft[field]} onChange={event => edit(field, event.target.value)} />
            </label>)}
          <label className={ui.field}><span>Текст приглашения</span>
            <textarea maxLength={1000} rows={4} value={draft.invitationText} onChange={event => edit("invitationText", event.target.value)} />
          </label>
        </div>
        <div className={ui.actions}>
          <button type="submit" className={`${ui.button} ${ui.primary}`} disabled={!dirty}><Save size={16} aria-hidden="true"/> Сохранить черновик</button>
          <p role="status" className={ui.note}>
            {message || (dirty ? "Есть несохранённые правки." : archived ? "Приглашение в архиве." : "Нет несохранённых правок.")}
          </p>
        </div>
        <Link className={s.returnLink} href="/admin/demo?section=projects" prefetch={false}
          onClick={event => { if (!canLeave()) event.preventDefault(); }}>К приглашениям</Link>
      </form>
      <section id="demo-preview" className={ui.stage} aria-labelledby="demo-preview-title">
        <div className={ui.stageHeader}>
          <h2 id="demo-preview-title">{live ? "В публикации" : "Предпросмотр черновика"}</h2>
          <a className={ui.jump} href="#edit-demo-invitation-fields">К правкам</a>
          {project.published && <button type="button" className={ui.button} aria-pressed={live} onClick={() => setLive(!live)}>
            {live ? "Показать черновик" : "Сравнить с публикацией"}
          </button>}
        </div>
        <div className={ui.canvas}>
          <div className={ui.demoSheet}>
            <h3>{names(display) || "Ваши имена"}</h3>
            <p>{calendarDate(display.weddingDate)}</p>
            <p className={ui.demoGreeting}>{display.invitationText}</p>
            <p>Церемония в <time>{display.ceremonyTime}</time></p>
            {display.venueName && <strong>{display.venueName}</strong>}
          </div>
        </div>
        <p className={`${ui.note} ${ui.demoNote}`}>Это локальный макет. Публикация в демо не создаёт общедоступную ссылку.</p>
      </section>
    </div>
  );
}
