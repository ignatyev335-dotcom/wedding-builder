import Link from "next/link";
import { UserRound } from "lucide-react";
import s from "./site-header.module.css";

export function SiteHeader() {
  return <header className={s.mast}>
    <Link className={s.brand} href="/" prefetch={false} aria-label="Пара зовёт">пара зовёт.</Link>
    <nav aria-label="Разделы сайта">
      <Link prefetch={false} href="/articles">Статьи</Link>
      <Link prefetch={false} href="/tools">Полезные инструменты</Link>
    </nav>
    <Link className={s.account} href="/dashboard" prefetch={false}>
      <UserRound size={17} strokeWidth={1.45} aria-hidden/>Личный кабинет
    </Link>
  </header>;
}
