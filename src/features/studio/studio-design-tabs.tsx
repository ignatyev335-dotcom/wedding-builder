"use client";

import { CalendarDays, ImageIcon, LayoutGrid, Music2, Palette } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import { type DesignEdition, type DesignSection } from "./sections";
import d from "./studio-design-tabs.module.css";

const labels = {
  templates: ["Шаблоны", LayoutGrid],
  cover: ["Обложка", ImageIcon],
  date: ["Дата", CalendarDays],
  decor: ["Оформление", Palette],
  music: ["Музыка", Music2],
} as const;

export function DesignTabs({ section, available, edition, onChange, portrait }: {
  portrait?:boolean;
  section: DesignSection; available: readonly DesignSection[]; edition: DesignEdition; onChange: (next: DesignSection) => void;
}) {
  const tabs = useRef<Partial<Record<DesignSection, HTMLButtonElement>>>({});

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const n = available.length;
    const i = available.indexOf(section);
    const target = event.key === "ArrowRight" ? (i + 1) % n : event.key === "ArrowLeft" ? (i + n - 1) % n :
      event.key === "Home" ? 0 : event.key === "End" ? n - 1 : -1;
    if (target < 0) return;
    event.preventDefault();
    const next = available[target];
    onChange(next);
    tabs.current[next]?.focus({ preventScroll: true });
  }

  return <div className={d.rail}>
    <div className={d.tabs} role="tablist" data-tab-count={available.length} aria-label="Разделы дизайна">
      {available.map(key => {
        const [legacyLabel, Icon] = labels[key];
        const label = portrait && key === "cover" ? "Портрет" : edition === "free" && key === "decor" ? "Стиль" : legacyLabel;
        return <button key={key} type="button" ref={node => { if (node) tabs.current[key] = node; }}
          role="tab" data-design-tab={key} id={"studio-design-tab-" + key} aria-controls={"studio-design-panel-" + key}
          aria-selected={section === key} tabIndex={section === key ? 0 : -1}
          onClick={() => onChange(key)} onKeyDown={navigate}>
          <Icon size={17} strokeWidth={1.7} aria-hidden="true"/>{label}
        </button>;
      })}
    </div>
  </div>;
}
