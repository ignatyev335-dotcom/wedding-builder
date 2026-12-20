import { ArrowUpRight, FlaskConical, LogOut, PanelsTopLeft, Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { AdminMobileMenu } from "./admin-mobile-menu";
import { AdminLogoutButton } from "./admin-logout-button";
import { demoHref, workspaceGroups, workspaceHref, type WorkspaceSection } from "./workspace-nav";
import s from "./workspace.module.css";

export function AdminBrand({ href = "/admin/dashboard" }: { href?: string }) {
  return (
    <Link href={href} className={s.brand} prefetch={false}>
      <strong>пара зовёт.</strong>
    </Link>
  );
}

type Area = WorkspaceSection | "editor";

function Navigation({ active, demo, compact = false }: { active: Area; demo: boolean; compact?: boolean }) {
  return (
    <nav className={s.navigation} aria-label="Разделы админки">
      {workspaceGroups.filter((_, i) => !compact || i > 0).map(group => (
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
  const home = demo ? "/admin/demo" : "/admin/dashboard";
  const actions = <>
    <Link className={s.openSite} href="/" target="_blank" rel="noreferrer">Сайт <ArrowUpRight size={14} aria-hidden/></Link>
    {demo ? <Link className={s.logout} href="/admin" prefetch={false}><LogOut size={15} aria-hidden/> Выйти</Link> : <AdminLogoutButton />}
  </>;
  return (
    <div data-admin-workspace="" className={s.workspace}>
      <a href="#admin-main" className={s.skip}>К содержимому</a>
      <aside className={s.rail} aria-label="Панель управления">
        <AdminBrand href={home} />
        {demo && <span className={s.demoLabel}><FlaskConical size={14} aria-hidden/>Учебные данные</span>}
        {!demo && <Link className={s.find} prefetch={false} href={workspaceHref("projects") + "#search-projects"}>
          <Search size={16} aria-hidden/> Найти приглашение
        </Link>}
        <Navigation active={active} demo={demo} />
        <div className={s.railFoot}>{actions}</div>
      </aside>
      <div className={s.surface}>
        <header className={s.mobileHeader}>
          <div className={s.topbar}><AdminBrand href={home}/>{actions}</div>
          <div className={s.shortcuts}>
            {workspaceGroups[0].sections.map(({id, icon: Icon, label}) =>
              <Link key={id} href={demo ? demoHref(id) : workspaceHref(id)} prefetch={false}
                aria-current={active === id || (active === "editor" && id === "projects") ? "page" : undefined}>
                <Icon size={18} aria-hidden/>{id === "projects" ? "Проекты" : label}
              </Link>)}
            <AdminMobileMenu key={active} current={!workspaceGroups[0].sections.some(item => item.id === active) && active !== "editor"}>
              <Navigation active={active} demo={demo} compact={!demo}/>
            </AdminMobileMenu>
          </div>
        </header>
        <main className={s.main} id="admin-main" data-admin-section={active}>
          {children}
        </main>
      </div>
    </div>
  );
}

export function WorkspaceHeading({ title, description, children }: {
  index: string; title: string; description?: string; children?: ReactNode;
}) {
  return (
    <header className={s.heading}>
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {children}
    </header>
  );
}
