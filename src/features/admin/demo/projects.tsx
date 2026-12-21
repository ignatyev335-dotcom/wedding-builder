"use client";

import { Archive, ArchiveRestore, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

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
      <label className="visual-field">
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
