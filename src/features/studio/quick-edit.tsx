"use client";

import { Check, ImageIcon, CalendarDays } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import type { ContentBlockCode } from "@/entities/wedding/model";
import { flushPendingEdits, type EditorSaveStatus } from "@/features/constructor/lib/persist-site-extras";
import { ChapterFields } from "./studio-content";
import { book, isBook } from "@/invitations/russian-book/settings";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { separateCalendar } from "@/invitations/presets";
import { chapterTitles } from "./use-preview-chapters";
import { studioScrollPort } from "./studio-scroll-port";
import type { Target } from "./workflow";
import type { DesignSection, StudioTab } from "./sections";
import s from "./studio.module.css";
import q from "./quick-edit.module.css";

type Props = {
  block: Target["block"];
  sync: EditorSaveStatus;
  go: (tab: StudioTab, section?: ContentBlockCode | "HERO") => void;
  design: (area: DesignSection) => void;
  done: () => void;
};

// The invitation above the sheet stays scrollable. Use the existing editor
// fields and save queue; the sheet never takes a second copy of the draft.
export function QuickEdit({ block, sync, go, design, done }: Props) {
  const family = useWeddingStore(isBook);
  const independent = useWeddingStore(separateCalendar);
  const album = useWeddingStore(v=>v.currentTheme==="WHISPER" && v.minimalEdition==="ALBUM");
  const panel = useRef<HTMLElement>(null);
  const fields = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const sheet = panel.current!;
    const paper = document.querySelector<HTMLElement>("#studio-preview [data-interactive]")!;
    const viewport = window.visualViewport;
    const wide = matchMedia("(min-width:880px)");
    const returnTo = paper.querySelector<HTMLElement>('[data-edit-chapter="' + block + '"]');
    const resize = () => {
      const height = viewport?.height ?? window.innerHeight;
      const bottom = (viewport?.offsetTop ?? 0) + height;
      sheet.style.bottom = Math.max(0, window.innerHeight - bottom) + "px";
      sheet.style.maxHeight = Math.round(height * (height < 550 ? .58 : .46)) + "px";
      const field = document.activeElement;
      if (field && fields.current?.contains(field)) {
        const rect = field.getBoundingClientRect();
        const box = fields.current.getBoundingClientRect();
        if (rect.bottom > box.bottom) fields.current.scrollTop += rect.bottom - box.bottom + 10;
        else if (rect.top < box.top) fields.current.scrollTop += rect.top - box.top - 10;
      }
    };
    const position = () => {
      resize();
      const section = paper.querySelector<HTMLElement>('[data-vowly-block="' + block + '"]');
      if (!section) return;
      const port = studioScrollPort(paper);
      const top = Math.max(port.top, viewport?.offsetTop ?? 0);
      const free = sheet.getBoundingClientRect().top - top;
      // When the keyboard is open, keep the actual copy above it, not the ornament.
      const letter = family && (block === "WELCOME" || block === "HERO")
        ? paper.querySelector<HTMLElement>(block === "WELCOME" ? "[data-letter] p" : "[data-book-signature]") : null;
      const text = letter ?? (free < 240 && (block === "WELCOME" || block === "HERO")
        ? section.querySelector<HTMLElement>(block === "HERO" ? "[data-photo-content]:not([hidden])" : "p")
        : null);
      const box = (text ?? section).getBoundingClientRect();
      const offset = !text && block === "HERO" ? box.height - free : Math.min(0, (box.height - free) / 2);
      port.move(port.position + box.top - top + offset);
    };
    const leave = () => { if (wide.matches) done(); };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) {
        event.preventDefault();
        done();
      }
    };
    sheet.focus({ preventScroll:true });
    position();
    viewport?.addEventListener("resize", position);
    viewport?.addEventListener("scroll", resize);
    wide.addEventListener("change", leave);
    window.addEventListener("keydown", escape);
    return () => {
      viewport?.removeEventListener("resize", position);
      viewport?.removeEventListener("scroll", resize);
      wide.removeEventListener("change", leave);
      window.removeEventListener("keydown", escape);
      returnTo?.focus({ preventScroll:true });
    };
  }, [block, done, family]);

  return <section ref={panel} tabIndex={-1} data-quick-edit={block} aria-labelledby="quick-title" className={q.sheet}
    onBlur={event => { if (event.target.matches("input,textarea,select")) flushPendingEdits(); }}>
    <header>
      <div>
        <h2 id="quick-title">{block === "HERO" ? "Имена и дата" : family && block !== "FOOTER" && block !== "CALENDAR" ? book.chapters[block] : chapterTitles[block]}</h2>
        <small role="status">{sync.phase === "idle" ? "Автосохранение включено" : sync.message}</small>
      </div>
      <button type="button" onClick={done}><Check size={17} aria-hidden/>Готово</button>
    </header>
    <div ref={fields} className={s.inset} data-studio-block={block} data-open="true">
      <ChapterFields block={block} go={go}/>
      {block === "HERO" && <button className={s.add} type="button" onClick={() => design("cover")}>
        <ImageIcon size={17} aria-hidden/>{family || album ? "Портрет" : "Фото и надпись"}
      </button>}
      {!family && !album && !independent && block === "COUNTDOWN" && <button className={s.add} type="button" onClick={() => design("date")}>
        <CalendarDays size={17} aria-hidden/>Календарь и таймер
      </button>}
    </div>
  </section>;
}
