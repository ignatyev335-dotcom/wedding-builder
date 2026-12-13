"use client";

import { ArrowRight, Check, ChevronRight, ImagePlus, Music2, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { isCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { demoCoverPhoto } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import type { StudioTab } from "./sections";
import { StyleMixer } from "./style-mixer";
import s from "./studio.module.css";

// Preview assets never enter the customer's draft, even when a style is selected.
const collection = editorialThemes.map((item) => {
  const withPhoto = isPhotoTheme(item.code);
  return { ...item, withPhoto, sample: withPhoto ? demoCoverPhoto(item) : undefined };
});
const photoCount = collection.filter((item) => item.withPhoto).length;
const filters = [
  ["all", "Все", collection.length],
  ["photo", "С фото", photoCount],
  ["art", "Без фото", collection.length - photoCount],
] as const;

export function DesignEditor({ go, focus }: { go: (tab: StudioTab) => void; focus: (block: "HERO" | "WELCOME" | "COUNTDOWN") => void }) {
  const v = useWeddingStore();
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const theme = collection.find((item) => item.code === v.currentTheme);
  const photo = [v.heroImageMobile, v.heroImageDesktop, v.coverPhoto].find(isCoverPhoto);
  const music = v.customMusicName || v.musicTrackTitle;
  const visible = collection.filter((item) => filter === "all" || item.withPhoto === (filter === "photo"));
  return <>
    <h1 className={s.heading}>Стиль приглашения</h1>
    <p className={s.caption}>Меняйте шаблон или смешивайте детали. Ваши настройки, тексты и фото останутся на месте.</p>
    <StyleMixer focus={focus} openMedia={() => go("media")}/>
    <div className={s.filters} role="group" aria-label="Фотография на обложке">
      {filters.map(([id, label, count]) => (
        <button type="button" key={id} aria-pressed={filter === id} data-photo-filter={id}
          onClick={() => setFilter(id)}>{label} <span>{count}</span></button>
      ))}
    </div>
    <div className={s.selection}>
      <div role="status">
        <small>Выбрано</small>
        <strong>{theme?.name || v.designTheme?.name || "Мой дизайн"}</strong>
      </div>
      {theme?.withPhoto
        ? <button type="button" onClick={() => go("media")} data-cover-action>
            <ImagePlus size={16}/> {photo ? "Заменить фото" : "Добавить фото"}
          </button>
        : <small>{theme ? "Без фото" : "Своя тема"}</small>}
    </div>
    {!photo && filter !== "art" && <p className={s.photoNote}>Снимки здесь для примера. На обложке будет только ваше фото.</p>}
    <div className={s.designs} role="group" aria-label="Выберите дизайн">
      {visible.map((item) => {
        const chosen = item.code === v.currentTheme;
        return <button type="button" key={item.slug} className={s.theme} aria-pressed={chosen}
          data-editor-theme={item.slug} data-with-photo={item.withPhoto} aria-label={item.name}
          aria-describedby={"cover-kind-" + item.slug} onClick={() => {
            v.setCurrentTheme(item.code);
            focus("HERO");
          }}>
          <span className={s.thumb} aria-hidden="true">
            <InvitationCover compact theme={item.code} partnerOneName={v.partnerOneName}
              partnerTwoName={v.partnerTwoName} language={v.language} weddingDate={v.weddingDate}
              {...(chosen && item.withPhoto && photo ? coverSources(v, "mobile") : {
                photo: item.withPhoto ? photo || item.sample : undefined,
              })}
              coverFont={chosen ? v.coverFont : undefined}
              coverLayout={chosen && (!item.withPhoto || photo) ? v.coverLayout : undefined}/>
            {chosen && <span className={s.mark}><Check size={14}/></span>}
          </span>
          <span className={s.themeTitle}>{item.name}</span>
          <span className={s.kind} id={"cover-kind-" + item.slug}>{item.withPhoto ? "С фото" : "Без фото"}</span>
        </button>;
      })}
    </div>
    <h2 className={s.heading}>Ваши детали</h2>
    <div className={s.list}>
      <button className={s.link} type="button" onClick={() => go("media")}>
        <ImagePlus size={19}/><span>Обложка и галерея
          <small>{theme?.withPhoto ? (photo ? "Своя обложка" : "Для телефона и компьютера") : "Фотографии в галерее"} · {v.galleryPhotos.length}/30</small>
        </span><ChevronRight size={17}/>
      </button>
      <button className={s.link} type="button" onClick={() => go("music")}>
        <Music2 size={19}/><span>Музыка<small>{music || "Выберите трек или загрузите свой MP3"}</small></span><ChevronRight size={17}/>
      </button>
      <button className={s.link} type="button" onClick={() => go("styles")}>
        <SlidersHorizontal size={19}/><span>Расширенный дизайн<small>Дополнительные темы, декор и карточки</small></span><ChevronRight size={17}/>
      </button>
    </div>
    <button className={s.next} type="button" onClick={() => go("publish")}>К публикации <ArrowRight size={18}/></button>
  </>;
}
