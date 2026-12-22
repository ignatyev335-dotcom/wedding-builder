import { MenuLabel } from "@/features/search/menu-label";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "@/features/landing/site-header";
import s from "@/features/planning/planning.module.css";

export default function PlanningLayout({ children }: { children: ReactNode }) {
  return <div className={s.page}>
    <SiteHeader/>
    <main>{children}</main>
    <footer>
      <Link prefetch={false} href="/"><MenuLabel>Пара зовёт</MenuLabel></Link>
      <Link prefetch={false} href="/create"><MenuLabel>Создать приглашение</MenuLabel></Link>
      <Link prefetch={false} href="/privacy"><MenuLabel>Конфиденциальность</MenuLabel></Link>
      <Link prefetch={false} href="/terms"><MenuLabel>Условия</MenuLabel></Link>
    </footer>
  </div>;
}
