"use client";

import { Check } from "lucide-react";
import { defaultPhotoChapterIcons, type PhotoChapterIcons } from "@/features/constructor/lib/photo-chapters";
import { photoChapterIconCodes, photoPalettes, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import type { CSSProperties } from "react";
import { PhotoChapterIcon } from "@/features/constructor/ui/theme/photo-chapter-icon";
import decor from "./studio-decor-panel.module.css";
import s from "./photo-chapter-picker.module.css";

export const iconLabels = {
  NONE: "Без иконок", INK: "Тушь", CUTOUT: "Силуэт", RELIEF: "Эмаль", PORCELAIN: "Фарфор", ETCHING: "Гравюра",
} satisfies Record<PhotoChapterIcons, string>;
const samples = ["COUNTDOWN", "TIMELINE", "RSVP"] as const;

export function PhotoChapterPicker({ settings, onChange }: {
  settings: PhotoComposer;
  onChange: (settings: PhotoComposer) => void;
}) {
  const selected = settings.chapterIcons ?? defaultPhotoChapterIcons;
  const tone = photoPalettes[settings.palette];
  return <section className={decor.group} data-decor-group="icons" role="group" aria-label="Иконки разделов">
    <h2>Иконки разделов</h2>
    <div className={s.packs}>
      {photoChapterIconCodes.map(pack => (
        <button key={pack} type="button" aria-pressed={selected === pack} data-chapter-icons-choice={pack}
          onClick={() => onChange({ ...settings, chapterIcons: pack })}>
          <span className={s.mark} aria-hidden="true">{selected === pack && <Check size={14} strokeWidth={2.6}/>}</span>
          {iconLabels[pack]}
          {pack !== "NONE" && <span className={s.strip} aria-hidden="true"
            style={{ "--theme-accent":tone.accent, "--theme-bg":tone.surface, "--theme-text":tone.ink } as CSSProperties}>
            {samples.map(chapter => <PhotoChapterIcon key={chapter} chapter={chapter} pack={pack}/>)}
          </span>}
        </button>
      ))}
    </div>
  </section>;
}
