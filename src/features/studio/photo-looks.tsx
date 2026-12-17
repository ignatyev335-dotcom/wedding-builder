"use client";

import { Undo2 } from "lucide-react";
import { defaultPhotoComposer } from "@/features/constructor/lib/photo-composer";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { looks, PhotoChapterFinishPicker } from "./photo-chapter-finish-picker";
import s from "./photo-looks.module.css";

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

  return <div className={s.look}>
    <PhotoChapterFinishPicker settings={v.photoComposer ?? defaultPhotoComposer} onPick={code => {
      const chosen = { ...looks[code], chapterFinish:code, coverFont:null };
      if ((Object.keys(chosen) as (keyof LookSnapshot)[]).every(key => current[key] === chosen[key])) return;
      remember(current);
      apply(chosen);
    }}/>
    {previous && <button type="button" className={s.undo} data-undo-look onClick={() => { apply(previous); remember(); }}>
      <Undo2 size={16}/>Отменить
    </button>}
  </div>;
}
