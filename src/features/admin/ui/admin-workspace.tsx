import { ArrowDown, ArrowUpRight, FlaskConical, LockKeyhole, LogOut, PanelsTopLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { AdminLogoutButton } from "./admin-logout-button";
import { demoHref, workspaceGroups, workspaceHref, workspaceSections, type WorkspaceSection } from "./workspace-nav";
import s from "./workspace.module.css";

export function AdminBrand({ href = "/admin/dashboard" }: { href?: string }) {
  return (
    <Link href={href} className={s.brand}>
      <svg aria-hidden="true" viewBox="0 0 42 42" width="38" height="38" fill="none">
        <path d="M4 21 21 4l17 17-17 17L4 21Z" stroke="currentColor" />
        <path d="M12 14h6m6 0h6M14 14l7 16 7-16m-9 10 2-5 2 5" stroke="currentColor" strokeLinejoin="round" />
        <path d="M21 0v7m0 28v7M0 21h7m28 0h7" stroke="currentColor" />
      </svg>
      <span><strong>Vowly</strong><small>Панель управления</small></span>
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
          {group.sections.map(({ id, label, icon: Icon }) => (
            <Link key={id} href={demo ? demoHref(id) : workspaceHref(id)} aria-current={id === active ? "page" : undefined} prefetch={false}>
              <Icon size={16} aria-hidden="true"/><span>{label}</span>
            </Link>
          ))}
          {group.label === "Рабочий стол" &&
            <Link href={demo ? demoHref("editor") : "/admin/visual-editor"} aria-current={active === "editor" ? "page" : undefined} prefetch={false}>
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
  index: string; title: string; description: string; children?: ReactNode;
}) {
  return (
    <header className={s.heading}>
      <div><span className={s.folio}>{index}</span><h1>{title}</h1><p>{description}</p></div>
      {children}
    </header>
  );
}
