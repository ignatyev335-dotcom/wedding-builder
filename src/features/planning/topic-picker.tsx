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

  return <details ref={ref} className={s.picker} onToggle={event => {
    const menu = event.currentTarget;
    if (!menu.open || menu.querySelector("button:focus")) return;
    const selected = menu.querySelector<HTMLButtonElement>("button[aria-pressed=true]");
    const list = selected?.parentElement;
    if (selected && list) {
      list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2;
    }
  }} onKeyDown={event => {
    const menu = event.currentTarget;
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary")?.focus();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    if (!menu.open && (event.key === "Home" || event.key === "End")) return;
    event.preventDefault();
    const buttons = Array.from(menu.querySelectorAll("button"));
    const current = buttons.findIndex(button => button === document.activeElement);
    const selected = buttons.findIndex(button => button.value === topic);
    const direction = event.key === "ArrowDown" ? 1 : -1;
    let next = current < 0 ? selected : current + direction;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = buttons.length - 1;
    menu.open = true;
    buttons[Math.max(0, Math.min(next, buttons.length - 1))]?.focus();
  }}>
    <summary>
      <span className={s.mobileTopic}>{topic || "Все темы"}</span>
      <span className={s.allTopics}>Все темы</span>
      <ChevronDown size={16} aria-hidden/>
    </summary>
    <div className={s.options}>
      {["", ...topics].map(name =>
        <button type="submit" name="topic" value={name} key={name}
          aria-pressed={name === topic}>
          {name || "Все темы"}{name === topic && <Check size={16} aria-hidden/>}
        </button>)}
    </div>
  </details>;
}
