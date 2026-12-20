"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import s from "./workspace.module.css";

export function AdminMobileMenu({ current, children }: { current: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    function closeOutside(event: Event) {
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape" || !menu?.open) return;
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", dismiss);
    };
  }, []);
  return <details className={s.mobileNav} ref={ref} onClick={event => {
    if (event.target instanceof Element && event.target.closest("a")) event.currentTarget.open = false;
  }}>
    <summary data-current={current}><ChevronDown size={18} aria-hidden/>Ещё</summary>
    {children}
  </details>;
}
