import { MenuLabel } from "@/features/search/menu-label";
import Link from "next/link";
import { UserRound } from "lucide-react";
import s from "./site-header.module.css";

export function SiteHeader() {
  return <header className={s.mast}>
    <Link className={s.brand} href="/" prefetch={false} aria-label="Пара зовёт"><MenuLabel>пара зовёт.</MenuLabel></Link>
    <nav aria-label="Разделы сайта">
      <Link prefetch={false} href="/articles"><MenuLabel>Статьи</MenuLabel></Link>
      <Link prefetch={false} href="/tools"><MenuLabel>Полезные инструменты</MenuLabel></Link>
    </nav>
    <Link className={s.account} href="/dashboard" prefetch={false}>
      <UserRound size={17} strokeWidth={1.45} aria-hidden/><MenuLabel>Личный кабинет</MenuLabel>
    </Link>
  </header>;
}
