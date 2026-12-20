import { ArrowDown, ArrowUpRight, FlaskConical, LockKeyhole, LogOut, PanelsTopLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { AdminLogoutButton } from "./admin-logout-button";
import { demoHref, workspaceGroups, workspaceHref, workspaceSections, type WorkspaceSection } from "./workspace-nav";
import s from "./workspace.module.css";

export function AdminBrand({ href = "/admin/dashboard" }: { href?: string }) {
  return (
    <Link href={href} className={s.brand} prefetch={false}>
      <span><strong>пара зовёт.</strong><small>Панель управления</small></span>
    </Link>
  );
}

type Area = WorkspaceSection | "editor";

function Navigation({ active, demo }: { active: Area; demo: boolean }) {
  return (
    <nav className={s.navigation} aria-label="Разделы админки">
      {workspaceGroups.map(group => (
        <div className={s.navGroup} key={group.label}>
          <div className={s.navLabel}>{group.label}</div>
          {group.sections.filter(section => !demo || section.id !== "telegram").map(({ id, label, icon: Icon }) => (
            <Link key={id} href={demo ? demoHref(id) : workspaceHref(id)} aria-current={id === active || (!demo && active === "editor" && id === "projects") ? "page" : undefined} prefetch={false}>
              <Icon size={16} aria-hidden="true"/><span>{label}</span>
            </Link>
          ))}
          {demo && group.label === "Рабочий стол" &&
            <Link href={demoHref("editor")} aria-current={active === "editor" ? "page" : undefined} prefetch={false}>
              <PanelsTopLeft size={16} aria-hidden="true"/><span>Редактор приглашений</span>
            </Link>}
        </div>
      ))}
    </nav>
  );
}

export function AdminWorkspace({ active, children, demo = false }: { active: Area; children: ReactNode; demo?: boolean }) {
  const title = active === "editor" ? "Редактор приглашений" : workspaceSections.find(section => section.id === active)?.label;
  return (
    <div data-admin-workspace="" className={s.workspace}>
      <a href="#admin-main" className={s.skip}>К содержимому</a>
      <aside className={s.rail} aria-label="Панель управления">
        <AdminBrand href={demo ? "/admin/demo" : undefined} />
        <Navigation active={active} demo={demo} />
        <div className={s.railFoot}>{demo
          ? <><FlaskConical size={13} aria-hidden="true"/> Учебные данные</>
          : <><LockKeyhole size={13} aria-hidden="true"/> Только для администратора</>}
        </div>
      </aside>
      <div className={s.surface}>
        <header className={s.topbar}>
          <div className={s.trail}><span>Управление</span><i aria-hidden="true">/</i><b>{title}</b></div>
          <div className={s.topActions}>
            <Link className={s.openSite} href="/" target="_blank" rel="noreferrer">Сайт <ArrowUpRight size={14} aria-hidden="true"/></Link>
            {demo
              ? <Link className={s.logout} href="/admin" prefetch={false}><LogOut size={15} aria-hidden="true"/> Выйти</Link>
              : <AdminLogoutButton />}
          </div>
        </header>
        <details key={active} className={s.mobileNav}>
          <summary><PanelsTopLeft size={17} aria-hidden="true"/> Разделы <ArrowDown size={14} aria-hidden="true"/></summary>
          <Navigation active={active} demo={demo} />
        </details>
        <main className={s.main} id="admin-main" data-admin-section={active}>
          {children}
        </main>
      </div>
    </div>
  );
}

export function WorkspaceHeading({ index, title, description, children }: {
  index: string; title: string; description?: string; children?: ReactNode;
}) {
  return (
    <header className={s.heading}>
      <div><span className={s.folio}>{index}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {children}
    </header>
  );
}
