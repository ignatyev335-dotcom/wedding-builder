import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import s from "@/features/planning/planning.module.css";

export default function PlanningLayout({ children }: { children: ReactNode }) {
  return <div className={s.page}>
    <header>
      <Link prefetch={false} className={s.brand} href="/">пара зовёт.</Link>
      <nav aria-label="Разделы сайта">
        <Link prefetch={false} href="/#templates">Оформление</Link>
        <Link prefetch={false} href="/articles">Статьи</Link>
        <Link prefetch={false} href="/tools">Инструменты</Link>
      </nav>
      <Link prefetch={false} className={s.action} href="/create">Создать приглашение <ArrowUpRight size={17}/></Link>
    </header>
    <main>{children}</main>
    <footer>
      <Link prefetch={false} href="/">Пара зовёт</Link>
      <Link prefetch={false} href="/dashboard">Личный кабинет</Link>
      <Link prefetch={false} href="/privacy">Конфиденциальность</Link>
      <Link prefetch={false} href="/terms">Условия</Link>
    </footer>
  </div>;
}
