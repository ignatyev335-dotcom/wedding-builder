"use client";

import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import { defaultPhotoChapterFinish, photoChapterFinishCodes, photoPalettes, type PhotoChapterFinish, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import decor from "./studio-decor-panel.module.css";
import s from "./photo-chapter-finish-picker.module.css";

export const finishes = {
  JOURNAL: ["Журнал", "Крупный курсив и расписание в две колонки"],
  LINE: ["Линия", "Светлые листы и тонкие линии"],
  PAPER: ["Письмо", "Слои бумаги и тональные вкладки"],
  RELIEF: ["Барельеф", "Мягкий свет и глубокие рамки"],
  LACE: ["Кружево", "Узорная тесьма и акцентный финал"],
} satisfies Record<PhotoChapterFinish, [string, string]>;
const proofChapters = [
  ["WELCOME", "Встреча"],
  ["TIMELINE", "Программа"],
  ["RSVP", "Ответ"],
] as const;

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
      <p>Одна палитра на всё приглашение, свои оттенки и детали в каждом разделе.</p>
      <div className={s.choices} style={colors}>
        {photoChapterFinishCodes.map(code => (
          <button type="button" key={code} aria-pressed={selected === code}
            data-chapter-finish-choice={code} onClick={() => onChange({ ...settings, chapterFinish: code })}>
            <span className={s.proof} data-chapter-finish-sample={code} aria-hidden="true">
              {proofChapters.map(([chapter, label]) => (
                <span key={chapter} className={s.sheet} data-finish-proof-panel={chapter}>
                  <span>{label}</span><i/>
                </span>
              ))}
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
