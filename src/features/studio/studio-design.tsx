"use client";

import {
  ArrowRight, ArrowUp, Check, ChevronRight, Columns2, Eye, ImagePlus, Images,
  LayoutGrid, Music2, SlidersHorizontal, Undo2,
} from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { ThemeCode } from "@/entities/wedding/model";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { catalogThemes, designCues } from "@/features/onboarding/lib/design-cues";
import { editorialThemes, isFolkCollectionTheme, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import { CompareDesigns } from "./compare-designs";
import { designPortrait, designProof } from "./design-proof";
import type { StudioTab } from "./sections";
import { StyleMixer } from "./style-mixer";
import d from "./studio-design.module.css";
import s from "./studio.module.css";

const photoCount = editorialThemes.filter((item) => isPhotoTheme(item.code)).length;
const folkCount = editorialThemes.filter((item) => isFolkCollectionTheme(item.code)).length;
const filters = [
  ["all", "Все", editorialThemes.length],
  ["photo", "С фото", photoCount],
  ["art", "Без фото", editorialThemes.length - photoCount],
  ["folk", "Русские", folkCount],
] as const;

type Block = "HERO" | "WELCOME" | "COUNTDOWN";
type Props = {
  go: (tab: StudioTab) => void;
  focus: (block: Block) => void;
  preview?: (block: Block) => void;
  openTimer?: boolean;
};

function jump(target: RefObject<HTMLElement | null>) {
  target.current?.focus({ preventScroll: true });
  target.current?.scrollIntoView({
    block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

export function DesignEditor({ go, focus, preview, openTimer }: Props) {
  const v = useWeddingStore();
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const [compare, setCompare] = useState<ThemeCode>();
  const [previous, setPrevious] = useState<ThemeCode>();
  const settings = useRef<HTMLElement>(null);
  const gallery = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!openTimer) return;
    const field = settings.current?.parentElement?.querySelector<HTMLDetailsElement>('[data-mixer="timerStyle"]');
    if (!field) return;
    field.open = true;
    const frame = requestAnimationFrame(() => field.querySelector("summary")?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [openTimer]);
  const selected = editorialThemes.find((item) => item.code === v.currentTheme) ?? editorialThemes[0];
  const previousName = editorialThemes.find((item) => item.code === previous)?.name;
  const visible = catalogThemes.filter(({code}) => filter === "all" || (filter === "folk"
    ? isFolkCollectionTheme(code) : isPhotoTheme(code) === (filter === "photo")));
  const portrait = isPhotoTheme(selected.code);
  const proof = designProof(v, selected.code, "draft");
  const hasPhoto = hasCoverPhoto(v);
  const hasPortrait = Boolean(designPortrait(v, "mobile").photo);
  const music = v.customMusicName || v.musicTrackTitle;
  const openMedia = () => go("media");
  const showCover = () => (preview ?? focus)("HERO");
  function configure() {
    jump(settings);
    focus("HERO");
  }
  function choose(code: ThemeCode) {
    if (code !== v.currentTheme) {
      setPrevious(v.currentTheme);
      v.setCurrentTheme(code);
    }
    focus("HERO");
  }

  return <>
    <section className={d.current} tabIndex={-1} ref={settings} aria-label="Выбранный шаблон">
      <button type="button" className={d.cover} data-current-cover={selected.slug}
        aria-label="Посмотреть обложку" onClick={showCover}>
        <InvitationCover compact {...proof}/>
        <span className={d.eye}><Eye size={16} aria-hidden="true"/></span>
      </button>
      <div className={d.identity}>
        <span>Ваш шаблон</span>
        <h1 className={s.heading}>{selected.name}</h1>
        <p>{designCues[selected.code]}</p>
        <button type="button" className={d.browse} onClick={() => jump(gallery)}>
          <LayoutGrid size={16} aria-hidden="true"/> Сменить шаблон
        </button>
      </div>
    </section>

    <div className={d.settings}>
      <button type="button" className={d.tool} onClick={openMedia} data-cover-action={portrait || undefined}>
        {portrait && !hasPhoto ? <ImagePlus size={19}/> : <Images size={19}/>}
        <span>Обложка и галерея
          <small>{!portrait
            ? (hasPhoto ? "Фото сохранено. На обложке иллюстрация" : "Иллюстрация вместо фото")
            : !hasPhoto ? "Для публикации нужно ваше фото"
            : v.heroImageMobile && v.heroImageMobile !== (v.heroImageDesktop || v.coverPhoto) && (v.heroImageDesktop || v.coverPhoto)
              ? "Отдельные фото для телефона и компьютера" : "Один снимок для двух экранов"}</small>
        </span>
        {portrait && !hasPhoto ? <strong>Добавить фото</strong> : <ChevronRight size={17}/>}
      </button>
      <StyleMixer focus={focus} preview={preview} openMedia={openMedia} openContent={() => go("content")}/>
      <button className={d.tool} type="button" onClick={() => go("music")}>
        <Music2 size={18}/><span>Музыка<small>{music || "Трек из коллекции или ваш MP3"}</small></span><ChevronRight size={17}/>
      </button>
      <button className={d.tool} type="button" onClick={() => go("styles")}>
        <SlidersHorizontal size={18}/><span>Расширенный дизайн
          <small>{v.designTheme ? "Палитра: " + v.designTheme.name : "Палитра, декор и карточки"}</small>
        </span><ChevronRight size={17}/>
      </button>
    </div>

    <section ref={gallery} tabIndex={-1} className={d.gallery} aria-label="Коллекция шаблонов">
      <h2 className={s.heading}>Шаблоны</h2>
      <p className={s.caption}>Выберите обложку или сравните две рядом. Тексты, фото и настройки сохранятся.</p>
      <div className={s.filters} role="group" aria-label="Фильтры шаблонов">
        {filters.map(([id, label, count]) => (
          <button type="button" key={id} aria-pressed={filter === id} data-photo-filter={id}
            onClick={() => setFilter(id)}>{label} <span>{count}</span></button>
        ))}
      </div>
      <div className={d.selection}>
        <div role="status" aria-atomic="true">
          <small>Выбрано</small>
          <strong>{selected.name}</strong>
        </div>
        {previous && <button className={d.action} type="button"
          aria-label={"Вернуть шаблон «" + previousName + "»"} title={"Вернуть «" + previousName + "»"}
          onClick={() => choose(previous)}><Undo2 size={18}/></button>}
        <button type="button" className={d.action} aria-label="Посмотреть приглашение" onClick={showCover}><Eye size={18}/></button>
        <button type="button" className={d.edit} onClick={configure}><ArrowUp size={15}/> Настроить</button>
      </div>
      <div className={d.designs} role="group" aria-label="Выберите дизайн">
        {visible.map((item) => {
          const chosen = item.code === v.currentTheme;
          const withPhoto = isPhotoTheme(item.code);
          const example = withPhoto && !hasPortrait;
          return <div key={item.slug} className={d.tile}>
            <button type="button" className={d.theme} aria-pressed={chosen}
              data-editor-theme={item.slug} data-with-photo={withPhoto}
              aria-label={item.name} aria-describedby={"cover-kind-" + item.slug}
              onClick={() => choose(item.code)}>
              <span className={d.thumb} aria-hidden="true">
                <InvitationCover compact {...designProof(v, item.code, "catalog")}/>
                {chosen && <span className={d.mark}><Check size={17}/></span>}
              </span>
              <span className={d.themeTitle}>{item.name}</span>
              <span className={d.kind} id={"cover-kind-" + item.slug}>
                {example ? "Фото для примера" : withPhoto ? "Ваше фото" : "Без фото"}
              </span>
            </button>
            {!chosen && <button type="button" className={d.compare}
              aria-label={"Сравнить «" + item.name + "» с текущим шаблоном"} title="Сравнить с текущим шаблоном"
              onClick={() => setCompare(item.code)}><Columns2 size={17}/></button>}
          </div>;
        })}
      </div>
      {compare && <CompareDesigns selected={selected} candidate={compare} choices={visible.filter(({ code }) => code !== selected.code)}
        dismiss={() => setCompare(undefined)}
        change={setCompare} apply={() => { choose(compare); setCompare(undefined); configure(); }}/>}
    </section>
    <button className={s.next} type="button" onClick={() => go("publish")}>К публикации <ArrowRight size={18}/></button>
  </>;
}
