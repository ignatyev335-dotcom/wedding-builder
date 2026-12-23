import { MenuLabel } from "@/features/search/menu-label";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader, Wordmark } from "@/features/landing/site-header";
import s from "@/features/planning/planning.module.css";

export default function PlanningLayout({ children }: { children: ReactNode }) {
  return <div className={s.page}>
    <SiteHeader/>
    <main>{children}</main>
    <footer className={s.footer}>
      <Link prefetch={false} href="/" aria-label="Пара зовёт"><Wordmark/></Link>
      <nav aria-label="Разделы в подвале">
        <Link prefetch={false} href="/articles"><MenuLabel>Статьи</MenuLabel></Link>
        <Link prefetch={false} href="/tools"><MenuLabel>Инструменты</MenuLabel></Link>
      </nav>
      <Link className={s.action} prefetch={false} href="/create"><MenuLabel>Создать приглашение</MenuLabel></Link>
      <div>
        <Link prefetch={false} href="/privacy"><MenuLabel>Конфиденциальность</MenuLabel></Link>
        <Link prefetch={false} href="/terms"><MenuLabel>Условия</MenuLabel></Link>
      </div>
    </footer>
  </div>;
}
