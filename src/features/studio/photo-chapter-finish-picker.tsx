"use client";

import { Check } from "lucide-react";
import { defaultPhotoChapterFinish, photoChapterFinishCodes, type PhotoChapterFinish, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import decor from "./studio-decor-panel.module.css";
import s from "./photo-chapter-finish-picker.module.css";

const finishes = {
  LINE: ["Линия", "Тонкий разделитель"],
  PAPER: ["Письмо", "Слоёная бумага"],
  RELIEF: ["Барельеф", "Объёмная рамка"],
  LACE: ["Кружево", "Ажурная тесьма"],
} satisfies Record<PhotoChapterFinish, [string, string]>;

export function PhotoChapterFinishPicker({ settings, onChange }: {
  settings: PhotoComposer;
  onChange: (settings: PhotoComposer) => void;
}) {
  const selected = settings.chapterFinish ?? defaultPhotoChapterFinish;
  return (
    <section className={decor.group} data-decor-group="chapter-finish" role="group" aria-label="Оформление разделов">
      <h2>Оформление разделов</h2>
      <div className={s.choices}>
        {photoChapterFinishCodes.map(code => (
          <button type="button" key={code} aria-pressed={selected === code}
            data-chapter-finish-choice={code} onClick={() => onChange({ ...settings, chapterFinish: code })}>
            <span className={s.proof} data-chapter-finish-sample={code} aria-hidden="true">
              <span className={s.sheet}><span>Программа</span><i/><i/></span>
              {selected === code && <span className={s.check}><Check size={12} strokeWidth={2.7}/></span>}
            </span>
            <strong>{finishes[code][0]}</strong>
            <small>{finishes[code][1]}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
