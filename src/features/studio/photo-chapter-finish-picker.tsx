"use client";

import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import { defaultPhotoChapterFinish, photoChapterFinishCodes, photoPalettes, type PhotoChapterFinish, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import decor from "./studio-decor-panel.module.css";
import s from "./photo-chapter-finish-picker.module.css";

export const finishes = {
  JOURNAL: "Журнал",
  LINE: "Гравюра",
  PAPER: "Альбом",
  RELIEF: "Своды",
  LACE: "Шёлк",
} satisfies Record<PhotoChapterFinish, string>;

export function PhotoChapterFinishPicker({ settings, onChange }: {
  settings: PhotoComposer;
  onChange: (settings: PhotoComposer) => void;
}) {
  const selected = settings.chapterFinish ?? defaultPhotoChapterFinish;
  const { surface, accent, ink } = photoPalettes[settings.palette];
  const colors = { "--theme-bg": surface, "--theme-accent": accent, "--theme-text": ink } as CSSProperties;
  return (
    <section className={decor.group} data-decor-group="chapter-finish" role="group" aria-label="Оформление разделов">
      <h2>Оформление разделов</h2>
      <div className={s.choices} style={colors}>
        {photoChapterFinishCodes.map(code => (
          <button type="button" key={code} aria-pressed={selected === code}
            data-chapter-finish-choice={code} onClick={() => onChange({ ...settings, chapterFinish: code })}>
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
            <strong>{finishes[code]}{selected === code && <Check size={16} aria-hidden="true"/>}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
