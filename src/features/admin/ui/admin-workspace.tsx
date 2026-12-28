import { ArrowUpRight, FlaskConical, LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Wordmark } from "@/features/landing/site-header";
import { CommandBar } from "./command-bar";
import { AdminMobileMenu } from "./admin-mobile-menu";
import { AdminLogoutButton } from "./admin-logout-button";
import { shortcuts, demoHref, workspaceGroups, workspaceHref, type WorkspaceSection } from "./workspace-nav";
import s from "./workspace.module.css";

export function AdminBrand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className={s.brand} prefetch={false}>
      <Wordmark />
    </Link>
  );
}

type Area = WorkspaceSection;

function Navigation({ active, demo, compact = false }: { active: Area; demo: boolean; compact?: boolean }) {
  return (
    <nav className={s.navigation} aria-label="Разделы админки">
      {workspaceGroups.map(group => {
        const items = group.sections.filter(({id}) =>
          (!demo || ["overview","projects","users","insights","logs"].includes(id)) &&
          (!compact || !shortcuts.some(item=>item.id===id)));
        return items.length ? <details className={s.navGroup} key={group.label} open>
          <summary className={s.navLabel}>{group.label}</summary>
          {items.map(({id,label,icon:Icon}) =>
            <Link key={id} href={demo ? demoHref(id) : workspaceHref(id)} aria-current={id===active ? "page" : undefined} prefetch={false}>
              <Icon size={17} aria-hidden/><span>{label}</span>
            </Link>)}
        </details> : null;
      })}
    </nav>
  );
}

export function AdminWorkspace({ active, children, demo = false }: { active: Area; children: ReactNode; demo?: boolean }) {
  const actions = <>
    <Link className={s.openSite} href="/" target="_blank" rel="noreferrer">Сайт <ArrowUpRight size={14} aria-hidden/></Link>
    {demo ? <Link className={s.logout} href="/admin" prefetch={false}><LogOut size={15} aria-hidden/> Выйти</Link> : <AdminLogoutButton />}
  </>;
  return (
    <div data-admin-workspace="" className={s.workspace}>
      <a href="#admin-main" className={s.skip}>К содержимому</a>
      <aside className={s.rail} aria-label="Панель управления">
        <AdminBrand />
        {demo && <span className={s.demoLabel}><FlaskConical size={14} aria-hidden/>Учебные данные</span>}
        <Navigation active={active} demo={demo} />
        <div className={s.railFoot}>{actions}</div>
      </aside>
      <div className={s.surface}>
        <header className={s.mobileHeader}>
          <div className={s.topbar}><AdminBrand />{actions}</div>
          <div className={s.shortcuts}>
            {shortcuts.map(({id, icon: Icon, label}) =>
              <Link key={id} href={demo ? demoHref(id) : workspaceHref(id)} prefetch={false}
                aria-current={active === id ? "page" : undefined}>
                <Icon size={18} aria-hidden/>{id==="insights" ? "Этапы" : label}
              </Link>)}
            <AdminMobileMenu key={active} current={!shortcuts.some(item => item.id === active)}>
              <Navigation active={active} demo={demo} compact/>
            </AdminMobileMenu>
          </div>
        </header>
        {!demo && <CommandBar active={active}/>}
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
