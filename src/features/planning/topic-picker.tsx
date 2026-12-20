"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import s from "./articles.module.css";

export function TopicPicker({ topic, topics }: { topic: string; topics: string[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(event: Event) {
      const menu = ref.current;
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  return <details ref={ref} className={s.picker} onKeyDown={event => {
    if (event.key === "Escape") {
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }
  }}>
    <summary><span>{topic || "Все темы"}</span><ChevronDown size={16} aria-hidden/></summary>
    <div className={s.options}>
      {["", ...topics].map(name =>
        <button type="submit" name="topic" value={name} key={name}
          aria-pressed={name === topic}>
          {name || "Все темы"}{name === topic && <Check size={16} aria-hidden/>}
        </button>)}
    </div>
  </details>;
}
