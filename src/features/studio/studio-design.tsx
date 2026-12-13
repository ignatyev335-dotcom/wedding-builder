"use client";

import { ArrowRight, Check, ChevronRight, ImagePlus, Music2, SlidersHorizontal } from "lucide-react";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import type { StudioTab } from "./sections";
import s from "./studio.module.css";

export function DesignEditor({ go, focus }: { go: (tab: StudioTab) => void; focus: (block: "HERO") => void }) {
  const v = useWeddingStore();
  const theme = editorialThemes.find((item) => item.code === v.currentTheme);
  const photo = v.heroImageMobile || v.heroImageDesktop || v.coverPhoto;
  const music = v.customMusicName || v.musicTrackTitle;
  return <>
    <h1 className={s.heading}>Стиль приглашения</h1>
    <p className={s.caption}>Можно менять оформление в любой момент. Ваши тексты, фотографии и ответы гостей сохранятся.</p>
    <div className={s.designs} aria-label="Выберите дизайн">
      {editorialThemes.map((item) => {
        const chosen = item.code === v.currentTheme && !v.designTheme;
        return <button type="button" key={item.slug} className={s.theme} aria-pressed={chosen}
          data-editor-theme={item.slug} aria-label={item.name} onClick={() => {
            v.setCurrentTheme(item.code);
            focus("HERO");
          }}>
          <span className={s.thumb}>
            <InvitationCover compact theme={item.code} partnerOneName={v.partnerOneName}
              partnerTwoName={v.partnerTwoName} language={v.language} weddingDate={v.weddingDate} photo={photo}/>
            {chosen && <span className={s.mark}><Check size={14}/></span>}
          </span>
          <span className={s.themeTitle}>{item.name}</span>
        </button>;
      })}
    </div>
    <p className={s.caption} aria-live="polite">
      {v.designTheme?.name ?? theme?.note ?? "Текущий дизайн сохранён. Другие варианты доступны в дополнительных настройках."}
    </p>
    <h2 className={s.heading}>Ваши детали</h2>
    <div className={s.list}>
      <button className={s.link} type="button" onClick={() => go("media")}>
        <ImagePlus size={19}/><span>Обложка и галерея
          <small>{photo ? "Своя обложка" : "Фото для телефона и компьютера"} · {v.galleryPhotos.length}/30</small>
        </span><ChevronRight size={17}/>
      </button>
      <button className={s.link} type="button" onClick={() => go("music")}>
        <Music2 size={19}/><span>Музыка<small>{music || "Выберите трек или загрузите свой MP3"}</small></span><ChevronRight size={17}/>
      </button>
      <button className={s.link} type="button" onClick={() => go("styles")}>
        <SlidersHorizontal size={19}/><span>Расширенный дизайн<small>Темы, шрифты, формы фото и карточки</small></span><ChevronRight size={17}/>
      </button>
    </div>
    <button className={s.next} type="button" onClick={() => go("publish")}>К публикации <ArrowRight size={18}/></button>
  </>;
}
