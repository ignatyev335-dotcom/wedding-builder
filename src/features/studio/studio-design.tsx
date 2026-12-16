"use client";

import {
  ArrowRight, Check, Columns2, Eye, SlidersHorizontal, Undo2,
} from "lucide-react";
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { ThemeCode } from "@/entities/wedding/model";
import { defaultPhotoComposer, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { MediaPanel } from "@/features/constructor/ui/media-panel";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import {
  editorialThemes, isFolkCollectionTheme, isPhotoTheme, selectableEditorialThemes,
} from "@/features/onboarding/lib/editorial-themes";
import { CompareDesigns } from "./compare-designs";
import { designPortrait, designProof } from "./design-proof";
import { PhotoComposerEditor } from "./photo-composer-editor";
import { type DesignEdition, type DesignSection, type StudioTab } from "./sections";
import { StyleMixer } from "./style-mixer";
import d from "./studio-design.module.css";
import s from "./studio.module.css";

const panelLoading = () => <p role="status" className={s.caption}>Открываем настройки…</p>;
const StudioDecorPanel = dynamic(() => import("./studio-decor-panel").then(m=>m.StudioDecorPanel), {loading:panelLoading});
const Music = dynamic(() => import("@/features/constructor/ui/constructor-sidebar").then(m=>m.ConstructorSidebar), {loading:panelLoading});

type Choice = { code: ThemeCode; composer?: PhotoComposer };
type Block = "HERO" | "WELCOME" | "COUNTDOWN";
type Props = {
  go: (tab: StudioTab) => void;
  section: DesignSection;
  available: readonly DesignSection[];
  edition: DesignEdition;
  canUpgrade: boolean;
  openSection: (section: DesignSection, focusTab?: boolean) => void;
  focus: (block: Block) => void;
  preview?: (block: Block) => void;
};

export function DesignEditor({ go, section, available, edition, canUpgrade, openSection, focus, preview }: Props) {
  const v = useWeddingStore();
  const [filter, setFilter] = useState<"all" | "photo" | "art" | "folk">("all");
  const [compare, setCompare] = useState<ThemeCode>();
  const [previous, setPrevious] = useState<Choice>();
  const coverPhoto = useRef<HTMLElement>(null);
  const selected = editorialThemes.find((item) => item.code === v.currentTheme) ?? editorialThemes[0];
  const composer = v.currentTheme === "EDITORIAL" ? v.photoComposer : undefined;
  const legacyPhoto = edition === "legacy" && v.currentTheme === "EDITORIAL" && !composer;
  const selectedName = legacyPhoto ? "В кадре" : selected.name;
  const previousName = previous?.code === "EDITORIAL" && !previous.composer ? "В кадре" :
    editorialThemes.find((item) => item.code === previous?.code)?.name;
  // Keep the exact old design visible to its owner, never as a choice on new invitations.
  const designs = edition === "legacy" ? selectableEditorialThemes : [
    editorialThemes.find(({code})=>code === "EDITORIAL")!, editorialThemes.find(({code})=>code === "FOLK")!,
    ...selectableEditorialThemes.filter(({code})=>code !== "EDITORIAL" && code !== "FOLK"),
  ];
  const collection = designs.some(({code}) => code === selected.code) ? designs : [selected, ...designs];
  const photoCount = collection.filter(({code}) => isPhotoTheme(code)).length;
  const filters = [
    ["all", "Все", collection.length],
    ["photo", "С фото", photoCount],
    ["art", "Без фото", collection.length - photoCount],
    ["folk", "Русские", collection.filter(({code}) => isFolkCollectionTheme(code)).length],
  ] as const;
  const visible = collection.filter(({code}) => filter === "all" || (filter === "folk"
    ? isFolkCollectionTheme(code) : isPhotoTheme(code) === (filter === "photo")));
  const hasPortrait = Boolean(designPortrait(v, "mobile").photo);
  const openMedia = () => {
    coverPhoto.current?.focus({ preventScroll:true });
    coverPhoto.current?.scrollIntoView({ block:"start", behavior:"instant" });
  };
  function choose(code: ThemeCode, undo = false) {
    // The old «В кадре» shares its code with the studio. Only an explicit pick
    // opts it in. Undo can restore the old cover, including the missing marker.
    const next = code !== "EDITORIAL" ? v.photoComposer
      : undo ? previous?.composer : v.photoComposer ?? defaultPhotoComposer;
    if (code !== v.currentTheme || next !== v.photoComposer) {
      setPrevious({ code: v.currentTheme, composer: v.photoComposer });
      if (code !== v.currentTheme) v.setCurrentTheme(code);
      if (next !== v.photoComposer) v.setPhotoComposer(next);
    }
    focus("HERO");
  }

  const templates = section === "templates" && <div className={d.gallery} aria-label="Коллекция шаблонов">
      <header className={d.chapter}>
        <h1 className={s.heading}>Шаблоны</h1>
        <p>{edition === "legacy" ? "Меняйте шаблон или сравните два рядом. Тексты, фото и настройки останутся."
          : "Фотостудия бесплатная: свои фото, палитра и оформление даты. Авторские шаблоны уже собраны и не требуют настройки стиля."}</p>
      </header>
      {edition === "legacy" && canUpgrade && <div className={d.editionNote}>
        <strong>Новый режим дизайна</strong>
        <span>Гибкая Фотостудия и готовые авторские шаблоны. Тексты и фото останутся. Настройки стиля, которые не подходят к выбранному шаблону, перестанут применяться.</span>
        <button type="button" className={s.textButton} onClick={() => {
          setPrevious(undefined);
          useWeddingStore.setState({
            designPolicy: "TEMPLATE_TIERS",
            ...(v.currentTheme === "EDITORIAL" && !v.photoComposer && {photoComposer:defaultPhotoComposer}),
          });
          focus("HERO");
        }}>Применить новый режим</button>
      </div>}
      {edition === "author" && <div className={d.editionNote} data-author-edition>
        <strong>Готовый авторский дизайн</strong>
        <span>Палитра, календарь и таймер уже подобраны. Ваши имена, дата, тексты и фото остаются редактируемыми.</span>
      </div>}
      <div className={s.filters} role="group" aria-label="Фильтры шаблонов">
        {filters.map(([id, label, count]) => (
          <button type="button" key={id} aria-pressed={filter === id} data-photo-filter={id}
            onClick={() => setFilter(id)}>{label} <span>{count}</span></button>
        ))}
      </div>
      <div className={d.selection}>
        <div role="status" aria-atomic="true">
          <small>Выбрано</small>
          <strong>{selectedName}</strong>
        </div>
        {previous && <button className={d.action} type="button"
          aria-label={"Вернуть шаблон «" + previousName + "»"} title={"Вернуть «" + previousName + "»"}
          onClick={() => choose(previous.code, true)}><Undo2 size={18}/></button>}
        {preview && <button type="button" className={d.mobileView} aria-label="Посмотреть приглашение" onClick={() => preview("HERO")}><Eye size={18}/></button>}
        {available.includes("cover") && <button type="button" className={d.edit} onClick={() => openSection("cover",true)}>
          <SlidersHorizontal size={15}/>{edition === "author" ? "Фото обложки" : "Настроить"}
        </button>}
      </div>
      <div className={d.designs} role="group" aria-label="Выберите дизайн">
        {visible.map((item) => {
          const chosen = item.code === v.currentTheme && !legacyPhoto;
          const withPhoto = isPhotoTheme(item.code);
          const example = withPhoto && !hasPortrait;
          return <div key={item.slug} className={d.tile}>
            <button type="button" className={d.theme} aria-pressed={chosen}
              data-editor-theme={item.slug} data-with-photo={withPhoto}
              data-template-tier={edition === "legacy" ? undefined : item.code === "EDITORIAL" ? "free" : "author"}
              aria-label={item.name} aria-describedby={"cover-kind-" + item.slug}
              onClick={() => choose(item.code)}>
              <span className={d.thumb} aria-hidden="true">
                <InvitationCover compact {...designProof(v, item.code, "catalog")}/>
                {chosen && <span className={d.mark}><Check size={17}/></span>}
              </span>
              <span className={d.themeTitle}>{item.name}</span>
              {edition !== "legacy" && <span className={d.tier} data-tier={item.code === "EDITORIAL" ? "free" : "author"}>
                {item.code === "EDITORIAL" ? "Бесплатный" : "Авторский"}
              </span>}
              <span className={d.kind} id={"cover-kind-" + item.slug}>
                {example ? "Фото для примера" : withPhoto ? "Ваше фото" : "Без фото"}
              </span>
            </button>
            {item.code !== v.currentTheme && <button type="button" className={d.compare}
              aria-label={"Сравнить «" + item.name + "» с текущим шаблоном"} title="Сравнить с текущим шаблоном"
              onClick={() => setCompare(item.code)}><Columns2 size={17}/></button>}
          </div>;
        })}
      </div>
      {compare && <CompareDesigns selected={selected} candidate={compare} choices={visible.filter(({ code }) => code !== selected.code)}
        dismiss={() => setCompare(undefined)}
        change={setCompare} apply={() => { choose(compare); setCompare(undefined); }}/>}
    </div>;

  const cover = section === "cover" && <>
    <header className={d.chapter}>
      <h1 className={s.heading}>Обложка</h1>
      {isPhotoTheme(selected.code) && <p>{edition === "author" ? "Загрузите свой снимок. Он появится внутри готового дизайна."
        : edition === "free" ? "Загрузите фото и выберите, как его кадрировать для телефона и компьютера."
        : "Фото и надпись на первом экране. Сейчас выбран шаблон «" + selectedName + "»."}</p>}
      {legacyPhoto && edition === "legacy" && <button type="button" className={d.edit} onClick={() => choose("EDITORIAL")}>
        Перейти на Фотостудию <ArrowRight size={17} aria-hidden="true"/>
      </button>}
    </header>
    <section ref={coverPhoto} tabIndex={-1} aria-label="Фото на обложке" className={d.coverTools}>
      <MediaPanel scope="cover"/>
    </section>
    {edition === "legacy" && composer && <section className={d.coverText} aria-label="Расположение надписи">
      <h2>Надпись на фото</h2>
      <PhotoComposerEditor slug={selected.slug} settings={composer} focus={focus} openMedia={openMedia}/>
    </section>}
    {edition === "legacy" && <StyleMixer area="cover" focus={focus} preview={preview} openMedia={openMedia}/>}
  </>;

  const date = section === "date" && <>
    <header className={d.chapter}>
      <h1 className={s.heading}>Календарь и таймер</h1>
      <p>Выберите календарь и таймер. Их можно сочетать как угодно.</p>
      {edition === "free" && <p className={d.mouseNote}>Листайте колесом над образцами или тяните плитки в сторону.</p>}
    </header>
    <StyleMixer area="date" focus={focus} preview={preview} openContent={() => go("content")}/>
  </>;

  const panels = {
    templates, cover, date,
    decor: section === "decor" && <StudioDecorPanel/>,
    music: section === "music" && <Music activeTab="music"/>,
  };

  return <>
    {available.map(key => <section key={key} role="tabpanel" id={"studio-design-panel-" + key}
      aria-labelledby={"studio-design-tab-" + key} data-design-panel={key} hidden={key !== section}
      className={key === section ? d.panel : undefined}>
      {panels[key]}
    </section>)}
    <button className={s.next} type="button" onClick={() => go("publish")}>К публикации <ArrowRight size={18}/></button>
  </>;
}
