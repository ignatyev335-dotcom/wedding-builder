"use client";

import { MenuLabel } from "@/features/search/menu-label";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import s from "./site-header.module.css";

export function Wordmark() {
  return <span className={s.mark}>
    <svg viewBox="0 0 47 40" fill="none" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" aria-hidden>
      <ellipse cx="16" cy="21" rx="10" ry="15" transform="rotate(-39 16 21)"/>
      <ellipse cx="31" cy="21" rx="10" ry="15" transform="rotate(39 31 21)"/>
      <path d="M24 7V2"/>
    </svg>
    <MenuLabel>пара зовёт</MenuLabel>
  </span>;
}

export function SiteHeader({ compact = false, start = {href:"/create"} }: {
  compact?: boolean; start?: {href:string; onClick?:React.MouseEventHandler<HTMLAnchorElement>};
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const mast = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: Event) {
      if (!mast.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <header className={s.mast} data-compact={compact} ref={mast} onClick={event => {
    if ((event.target as Element).closest("a")) setOpen(false);
  }}>
    <Link href={pathname === "/" ? "#top" : "/"} prefetch={false} aria-label="Пара зовёт"><Wordmark/></Link>
    <Link className={s.account} href="/dashboard" prefetch={false} aria-label="Личный кабинет">
      <UserRound size={21} strokeWidth={1.5} aria-hidden/><MenuLabel>Личный кабинет</MenuLabel>
    </Link>
    {!compact && <Link className={s.start} {...start} prefetch={false}>Создать приглашение</Link>}
    <button ref={toggle} type="button" className={s.toggle} aria-label={open ? "Закрыть меню" : "Меню"}
      aria-controls="site-menu" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? <X size={24}/> : <Menu size={24}/>}
    </button>
    <nav id="site-menu" aria-label="Разделы сайта" data-open={open}>
      <Link href={pathname === "/" ? "#templates" : "/#templates"} prefetch={false}><MenuLabel>Приглашения</MenuLabel></Link>
      <Link href={pathname === "/" ? "#how" : "/#how"} prefetch={false}><MenuLabel>Как работает</MenuLabel></Link>
      <Link prefetch={false} href="/articles" aria-current={pathname === "/articles" ? "page" : pathname.startsWith("/articles/") ? "location" : undefined}><MenuLabel>Статьи</MenuLabel></Link>
      <Link prefetch={false} href="/tools" aria-current={pathname === "/tools" ? "page" : pathname.startsWith("/tools/") ? "location" : undefined}><MenuLabel>Инструменты</MenuLabel></Link>
      {pathname !== "/create" && <Link className={s.mobileStart} {...start} prefetch={false}>
        {pathname === "/" ? "К примерке" : "Создать приглашение"}
      </Link>}
    </nav>
  </header>;
}
