"use client";

import { Archive, ArchiveRestore, BookOpen, Pencil, Plus, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import s from "../ui/workspace.module.css";
import { recordDemoAction, useDemoState } from "./state";

const plans = { FREE: "Бесплатный", PREMIUM: "Премиум", VIP: "VIP" } as const;
const statuses = { DRAFT: "Черновик", PUBLISHED: "Опубликован", ARCHIVED: "Архив" } as const;
export type DemoClient = { id: string; name: string; email: string; plan: keyof typeof plans };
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
  { id: "c1", name: "Варвара", email: "varvara@example.test", plan: "PREMIUM" },
  { id: "c2", name: "Михаил", email: "mikhail@example.test", plan: "FREE" },
  { id: "c3", name: "Лада", email: "lada@example.test", plan: "VIP" },
];

const sample: Invitation = {
  partnerOneName: "Варвара", partnerTwoName: "Степан", ceremonyTime: "18:00",
  weddingDate: "2027-09-04", venueName: "Усадьба «Сосны»",
  invitationText: "Собираем наших любимых за одним столом. Будем рады провести этот вечер вместе с вами!",
};

export const demoProjects: DemoProject[] = [
  { ...sample, id: "p1", slug: "varvara-stepan", ownerId: "c1", guestsCount: 8, status: "PUBLISHED", published: sample },
  { id: "p2", slug: "taisiya-mikhail", ownerId: "c2", guestsCount: 2, status: "DRAFT",
    partnerOneName: "Таисия", partnerTwoName: "Михаил", ceremonyTime: "16:30",
    weddingDate: "2027-02-20", venueName: "Лесной дом",
    invitationText: "Встретимся под зимними соснами. Возьмите с собой тёплые варежки для прогулки." },
  { id: "p3", slug: "lada-gleb", ownerId: "c3", guestsCount: 5, status: "ARCHIVED",
    partnerOneName: "Лада", partnerTwoName: "Глеб", ceremonyTime: "15:00",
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

export function DemoProjects() {
  const [projects, setProjects] = useDemoState("projects", demoProjects);
  const [clients] = useDemoState("clients", demoClients);
  const [status, setStatus] = useState("ALL");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const owner = (project: DemoProject) => clients.find(client => client.id === project.ownerId);
  const filtered = projects.filter(project => (status === "ALL" || project.status === status)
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
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <label className="visual-field min-w-0 flex-1 basis-64">
          <span>Поиск по приглашениям</span>
          <input type="search" value={query} placeholder="Пара, клиент, адрес или место" onChange={event => setQuery(event.target.value)} />
        </label>
        <Link className="admin-primary-button" href={editorUrl("new")} prefetch={false}><Plus size={16}/>Создать приглашение</Link>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Статус приглашения">
        {Object.entries({ ALL: "Все", DRAFT: "Черновики", PUBLISHED: "Опубликованные", ARCHIVED: "Архив" }).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={status === id}
            className={status === id ? "admin-primary-button" : "admin-secondary-button"}
            onClick={() => { setStatus(id); setMessage(""); }}>{label}</button>
        ))}
      </div>
      <p className={s.empty} role="status">{message || `Найдено: ${filtered.length} из ${projects.length}`}</p>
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
      {!filtered.length && <button type="button" className="admin-secondary-button"
        onClick={() => { setQuery(""); setStatus("ALL"); setMessage(""); }}>Сбросить фильтры</button>}
    </section>
  );
}

export function DemoClients() {
  const [projects] = useDemoState("projects", demoProjects);
  const [clients, setClients] = useDemoState("clients", demoClients);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const filtered = clients.filter(client => (client.name + " " + client.email).toLowerCase().includes(query.trim().toLowerCase()));

  function changePlan(client: DemoClient, plan: DemoClient["plan"]) {
    setClients(current => current.map(item => item.id === client.id ? { ...item, plan } : item));
    const text = `${client.name}: тариф изменён на «${plans[plan]}»`;
    setMessage(text);
    recordDemoAction(text);
  }

  return (
    <section className={s.paper} data-demo-clients="">
      <label className="visual-field mb-3 min-w-0">
        <span>Поиск по клиентам</span>
        <input type="search" placeholder="Имя или почта" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <p role="status" className={s.empty}>{message || "Смена тарифа в демо не приводит к списанию денег."}</p>
      {filtered.map(client => (
        <article key={client.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 py-4">
          <div className="grid min-w-0 flex-1 basis-48 gap-1 [overflow-wrap:anywhere]">
            <strong>{client.name}</strong><small>{client.email}</small>
            {projects.filter(project => project.ownerId === client.id).map(project => (
              <Link className={s.returnLink} key={project.id} href={editorUrl(project.id)} prefetch={false}>
                <BookOpen size={14} aria-hidden="true" />{names(project)}
              </Link>
            ))}
          </div>
          <label className="visual-field min-w-0">
            <span>Тариф</span>
            <select aria-label={`Тариф: ${client.name}`} value={client.plan}
              onChange={event => changePlan(client, event.target.value as DemoClient["plan"])}>
              {Object.entries(plans).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </article>
      ))}
      {!filtered.length && <p className={s.empty}>По этому запросу нет клиентов.</p>}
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
  const dirty = Object.keys(changes).length > 0;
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
    setProjects(current => isNew ? [saved, ...current] : current.map(item => item.id === id ? saved : item));
    recordDemoAction((isNew ? "Создано приглашение: " : "Сохранён черновик: ") + names(saved));
    setChanges({});
    setMessage("Черновик сохранён в демо.");
    if (isNew) router.replace(editorUrl(id));
  }

  return (
    <div className="visual-editor-shell" data-demo-editor="">
      <form className="visual-editor-sidebar" onSubmit={save}>
        <label className="visual-field min-w-0">
          <span>Проект</span>
          <select value={project.id} onChange={event => { if (canLeave()) router.push(editorUrl(event.target.value)); }}>
            <option value="new">Новое приглашение</option>
            {projects.map(item => <option key={item.id} value={item.id}>{names(item)}</option>)}
          </select>
        </label>
        <label className="visual-field min-w-0">
          <span>Клиент</span>
          <select required value={draft.ownerId} onChange={event => edit("ownerId", event.target.value)}>
            {clients.map(client => <option key={client.id} value={client.id}>{client.name} · {plans[client.plan]}</option>)}
          </select>
        </label>
        <a className={s.previewJump} href="#demo-preview">К предпросмотру</a>
        {([
          ["partnerOneName", "Первое имя", "text"], ["partnerTwoName", "Второе имя", "text"],
          ["weddingDate", "Дата свадьбы", "date"], ["ceremonyTime", "Время начала", "time"],
          ["venueName", "Название площадки", "text"],
        ] as const).map(([field, label, type]) =>
          <label key={field} className="visual-field min-w-0"><span>{label}</span>
            <input type={type} required={field !== "venueName"} maxLength={field === "venueName" ? 140 : 60}
              value={draft[field]} onChange={event => edit(field, event.target.value)} />
          </label>)}
        <label className="visual-field min-w-0"><span>Текст приглашения</span>
          <textarea maxLength={1000} rows={4} value={draft.invitationText} onChange={event => edit("invitationText", event.target.value)} />
        </label>
        <div className="visual-editor-actions">
          <button type="submit" disabled={!dirty}><Save size={16} aria-hidden="true"/> Сохранить черновик</button>
          <p role="status">{message || (dirty ? "Есть несохранённые правки" : archived ? "В архиве" : statuses[project.status])}</p>
        </div>
        <Link className={s.returnLink} href="/admin/demo?section=projects" prefetch={false}
          onClick={event => { if (!canLeave()) event.preventDefault(); }}>К приглашениям</Link>
      </form>
      <section id="demo-preview" className={s.paper} aria-label="Предпросмотр приглашения">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <span className={s.folio}>{live ? "В публикации" : "Предпросмотр"}</span>
          {project.published && <button type="button" className={s.editorLink} aria-pressed={live} onClick={() => setLive(!live)}>
            {live ? "Показать черновик" : "Сравнить с публикацией"}
          </button>}
        </div>
        <div className="grid min-w-0 gap-4 py-8 text-center [overflow-wrap:anywhere]">
          <h2>{names(display) || "Ваши имена"}</h2>
          <p>{calendarDate(display.weddingDate)} · {display.ceremonyTime}</p>
          <p className="whitespace-pre-line">{display.invitationText}</p>
          <strong>{display.venueName}</strong>
        </div>
        <p className={s.empty}>Это локальный макет. Публикация в демо не создаёт общедоступную ссылку.</p>
      </section>
    </div>
  );
}
