"use client";

import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import { defaultPhotoChapterFinish, photoChapterFinishCodes, photoPalettes, type PhotoChapterFinish, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { journalDate, journalStyle } from "@/features/constructor/lib/photo-studio-defaults";
import decor from "./studio-decor-panel.module.css";
import s from "./photo-chapter-finish-picker.module.css";

export const looks = {
  JOURNAL: { ...journalStyle, ...journalDate },
  LINE: { palette:"PORCELAIN", lettering:"LETTERPRESS", chapterIcons:"INK", calendarStyle:"PLEDGE", timerStyle:"CADENCE" },
  PAPER: { palette:"LINEN", lettering:"SIGNATURE", chapterIcons:"PORCELAIN", calendarStyle:"DUET", timerStyle:"VINTAGE" },
  RELIEF: { palette:"MERLOT", lettering:"PORTICO", chapterIcons:"CUTOUT", calendarStyle:"CAMEO", timerStyle:"CLOISTER" },
  LACE: { palette:"BLUSH", lettering:"RIBBON", chapterIcons:"PORCELAIN", calendarStyle:"KNOT", timerStyle:"SILHOUETTE" },
  BOTANIC: { palette:"OLIVE", lettering:"SERENADE", chapterIcons:"INK", calendarStyle:"HERBARIUM", timerStyle:"DEW" },
} as const;

const finishes = {
  JOURNAL: "Журнал",
  LINE: "Гравюра",
  PAPER: "Альбом",
  RELIEF: "Своды",
  LACE: "Шёлк",
  BOTANIC: "Сад",
} satisfies Record<PhotoChapterFinish, string>;

export function PhotoChapterFinishPicker({ settings, onPick }: {
  settings: PhotoComposer;
  onPick: (code: PhotoChapterFinish) => void;
}) {
  const selected = settings.chapterFinish ?? defaultPhotoChapterFinish;
  return (
    <section className={decor.group} data-decor-group="chapter-finish" role="group" aria-label="Готовые стили">
      <h2>Готовые стили</h2>
      <div className={s.choices}>
        {photoChapterFinishCodes.map(code => {
          const palette = looks[code].palette;
          const { surface, accent, ink } = photoPalettes[selected === code ? settings.palette : palette];
          const colors = { "--theme-bg": surface, "--theme-accent": accent, "--theme-text": ink } as CSSProperties;
          return <button type="button" key={code} aria-pressed={selected === code} style={colors}
            data-chapter-finish-choice={code} data-studio-look={palette} onClick={() => onPick(code)}>
            <strong>{finishes[code]}{selected === code && <Check size={16} aria-hidden="true"/>}</strong>
            <span className={s.proof} data-chapter-finish-sample={code} aria-hidden="true">
              <span className={s.sheet} data-finish-proof-panel="WELCOME">
                Дорогие гости!
              </span>
              <span className={s.sheet} data-finish-proof-panel="TIMELINE">
                <time>17:00</time>Церемония
              </span>
              <span className={s.sheet} data-finish-proof-panel="RSVP">
                <span>Ответить</span>
              </span>
            </span>
          </button>;
        })}
      </div>
    </section>
  );
}
