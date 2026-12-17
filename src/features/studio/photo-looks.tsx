"use client";

import { Check, Undo2 } from "lucide-react";
import { defaultPhotoComposer } from "@/features/constructor/lib/photo-composer";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { journalDate, journalStyle } from "@/features/constructor/lib/photo-studio-defaults";
import s from "./photo-looks.module.css";

const journal = { ...journalStyle, ...journalDate, coverFont:null } as const;

// Store only the parts a look owns. Changing or undoing a look must never
// restore an older crop, text, guest list or visibility setting.
type State = ReturnType<typeof useWeddingStore.getState>;
function snapshot(v: State) {
  const { palette, chapterFinish, chapterIcons, lettering } = v.photoComposer ?? defaultPhotoComposer;
  return { palette, chapterFinish, chapterIcons, lettering,
    calendarStyle:v.calendarStyle, timerStyle:v.timerStyle, coverFont:v.coverFont };
}
export type LookSnapshot = ReturnType<typeof snapshot>;
function apply({ calendarStyle, timerStyle, coverFont, ...appearance }: LookSnapshot) {
  useWeddingStore.setState(v => ({
    calendarStyle, timerStyle, coverFont,
    photoComposer: { ...(v.photoComposer ?? defaultPhotoComposer), ...appearance },
  }));
}

export function PhotoLooks({ previous, remember }: {
  previous?: LookSnapshot; remember: (look?: LookSnapshot) => void;
}) {
  const v = useWeddingStore();
  const current = snapshot(v);
  const selected = (Object.keys(journal) as (keyof typeof journal)[]).every(key => current[key] === journal[key]);

  return <section className={s.look} aria-label="Готовый стиль">
    <button type="button" className={s.journal} data-studio-look={journal.palette} aria-pressed={selected}
      onClick={() => {
        if (selected) return;
        remember(current);
        apply(journal);
      }}>
      <span>Журнал</span>
      <small>{selected ? <><Check size={15} aria-hidden="true"/>Выбран</> : "Применить"}</small>
    </button>
    {previous && <button type="button" className={s.undo} data-undo-look onClick={() => { apply(previous); remember(); }}>
      <Undo2 size={16}/>Вернуть свой стиль
    </button>}
  </section>;
}
