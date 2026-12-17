"use client";

import type { CSSProperties } from "react";
import { Check, Undo2 } from "lucide-react";
import type { CalendarStyleCode, CountdownStyleCode } from "@/entities/wedding/model";
import { defaultPhotoComposer, photoPalettes, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { journalStyle } from "@/features/constructor/lib/photo-studio-defaults";
import { PhotoChapterIcon } from "@/features/constructor/ui/theme/photo-chapter-icon";
import { coverDate, PhotoLetteringSample } from "@/features/constructor/ui/theme/photo-composer-cover";
import decor from "./studio-decor-panel.module.css";
import s from "./photo-looks.module.css";

type Look = Required<Pick<PhotoComposer, "palette" | "chapterFinish" | "chapterIcons" | "lettering">> & {
  name: string; calendarStyle: CalendarStyleCode; timerStyle: CountdownStyleCode;
};
const looks = [
  { name:"Журнал", ...journalStyle, calendarStyle:"ARCH", timerStyle:"MINIMAL" },
  { name:"Оливковый сад", palette:"OLIVE", lettering:"MUSE", chapterFinish:"PAPER", chapterIcons:"ETCHING", calendarStyle:"BOTANICAL", timerStyle:"BOTANICAL" },
  { name:"Белый шёлк", palette:"IVORY", lettering:"PORTICO", chapterFinish:"RELIEF", chapterIcons:"PORCELAIN", calendarStyle:"ARCH", timerStyle:"ARCH" },
  { name:"После заката", palette:"BLUE", lettering:"MOON", chapterFinish:"LINE", chapterIcons:"INK", calendarStyle:"ORBIT", timerStyle:"CONSTELLATION" },
  { name:"Письма", palette:"ROSE", lettering:"PROMISE", chapterFinish:"LACE", chapterIcons:"RELIEF", calendarStyle:"RIBBON", timerStyle:"RIBBON" },
  { name:"Киноплёнка", palette:"INK", lettering:"FILM", chapterFinish:"LINE", chapterIcons:"CUTOUT", calendarStyle:"STRIP", timerStyle:"TILES" },
  { name:"Бархат", palette:"WINE", lettering:"OPERA", chapterFinish:"RELIEF", chapterIcons:"ETCHING", calendarStyle:"SEAL", timerStyle:"SEAL" },
] as const satisfies readonly Look[];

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
  const date = coverDate(v.weddingDate, v.language);
  const active = looks.find(item => !current.coverFont && item.palette === current.palette &&
    item.chapterFinish === current.chapterFinish && item.chapterIcons === current.chapterIcons &&
    item.lettering === current.lettering && item.calendarStyle === current.calendarStyle && item.timerStyle === current.timerStyle);

  return <section className={decor.group} aria-label="Готовые образы">
    <h2>Готовые образы</h2>
    <p>Выберите сочетание надписи, палитры и деталей. Всё можно настроить отдельно.</p>
    <div className={s.actions} aria-live="polite">
      <span>{active?.name ?? "Свой стиль"}</span>
      {previous && <button type="button" data-undo-look onClick={() => { apply(previous); remember(); }}>
        <Undo2 size={16}/>Вернуть свой стиль
      </button>}
    </div>
    <div className={s.looks}>
      {looks.map(({ name, ...look }) => {
        const tone = photoPalettes[look.palette];
        const selected = active?.name === name;
        return <button type="button" key={name} data-studio-look={look.palette} aria-pressed={selected}
          style={{ "--sample-bg":tone.surface, "--sample-text":tone.ink, "--theme-accent":tone.accent,
            "--theme-bg":tone.surface, "--theme-text":tone.ink } as CSSProperties}
          onClick={() => {
            if (selected) return;
            if (!previous) remember(current);
            apply({ ...look, coverFont:null });
          }}>
          <span className={s.print}>
            <PhotoLetteringSample lettering={look.lettering} first={v.partnerOneName} second={v.partnerTwoName}
              language={v.language} date={date}/>
            <span className={s.seal}><PhotoChapterIcon chapter="WELCOME" pack={look.chapterIcons}/></span>
          </span>
          <span className={s.title}>{name}</span>
          <small>{tone.label}</small>
          {selected && <span className={s.selected}><Check size={14} aria-hidden="true"/></span>}
        </button>;
      })}
    </div>
  </section>;
}
