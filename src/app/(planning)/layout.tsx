import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "@/features/landing/site-header";
import s from "@/features/planning/planning.module.css";

export default function PlanningLayout({ children }: { children: ReactNode }) {
  return <div className={s.page}>
    <SiteHeader/>
    <main>{children}</main>
    <footer>
      <Link prefetch={false} href="/">Пара зовёт</Link>
      <Link prefetch={false} href="/create">Создать приглашение</Link>
      <Link prefetch={false} href="/privacy">Конфиденциальность</Link>
      <Link prefetch={false} href="/terms">Условия</Link>
    </footer>
  </div>;
}
