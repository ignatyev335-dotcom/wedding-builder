"use client";

import { revealCoverCrop, studioScrollPort } from "./studio-scroll-port";
import {
  ArrowLeftRight, ArrowRight, Check, Eye, Undo2,
} from "lucide-react";
import { useContext, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import type { ThemeCode } from "@/entities/wedding/model";
import { archivedDesign, canSelectTemplate, fixedSlug, editionForSlug } from "@/invitations/registry";
import { type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { journalDate, newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { MusicPanel } from "@/features/constructor/ui/music-panel";
import { DesignThumbnail } from "./design-thumbnail";
import { DesignCarousel } from "./design-carousel";
import { CollectionContext } from "./collection-context";
import { MediaPanel } from "./panels/media-panel";
import {
  editorialThemes, isPhotoTheme, themesFor, type EditorialTheme,
} from "@/features/onboarding/lib/editorial-themes";
import { CompareDesigns, type Comparison } from "./compare-designs";
import { composerForDesign, designPortrait } from "./design-proof";
import { PhotoComposerEditor } from "./photo-composer-editor";
import type { LookSnapshot } from "./photo-looks";
import { type DesignEdition, type DesignSection, type StudioTab } from "./sections";
import { StyleMixer } from "./style-mixer";
import d from "./studio-design.module.css";
import s from "./studio.module.css";

const panelLoading = () => <p role="status" className={s.caption}>Открываем настройки…</p>;
const StudioDecorPanel = dynamic(() => import("./studio-decor-panel").then(m=>m.StudioDecorPanel), {loading:panelLoading});

type Choice = { code: ThemeCode; composer?: PhotoComposer; russianEdition?: "SUMMER" | "BOOK"; minimalEdition?: "ALBUM" };
type Block = "HERO" | "WELCOME" | "COUNTDOWN";
type Props = {
  compare?: Comparison;
  setCompare: (value?: Comparison) => void;
  tool: "photo" | "text";
  setTool: (tool: "photo" | "text") => void;
  go: (tab: StudioTab) => void;
  section: DesignSection;
  available: readonly DesignSection[];
  edition: DesignEdition;
  canUpgrade: boolean;
  onChooseTemplate: () => void;
  focus: (block: Block) => void;
  preview?: (block: Block) => void;
  previewIntro?: (button: HTMLElement) => void;
};

const isPhone = () => window.matchMedia("(max-width:879px)").matches;
function watchWidth(update: () => void) {
  const phone = window.matchMedia("(max-width:879px)");
  phone.addEventListener("change", update);
  return () => phone.removeEventListener("change", update);
}

export function DesignEditor({ compare, setCompare, go, section, available, edition, canUpgrade, onChooseTemplate, focus, preview, previewIntro, tool, setTool }: Props) {
  const v = useWeddingStore();
  const mobile = useSyncExternalStore(watchWidth, isPhone, () => false);
  const [previous, setPrevious] = useState<Choice>();
  const [beforeLooks, rememberLook] = useState<LookSnapshot>();
  const coverPhoto = useRef<HTMLElement>(null);
  const toolSwitch = useRef<HTMLDivElement>(null);
  const composer = v.currentTheme === "EDITORIAL" ? v.photoComposer : undefined;
  const fixedDesign = fixedSlug(composer?.edition);
  const covers=useContext(CollectionContext);
  const designs=themesFor(covers);
  const all=[...designs,...editorialThemes];
  const selected = all.find(item=>fixedDesign ? item.slug===fixedDesign : item.code===v.currentTheme) ?? editorialThemes[0];
  const collectionList = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = collectionList.current;
    const active = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !active) return;
    const reveal = (behavior: ScrollBehavior) => {
      if (!list.clientHeight) return;
      const bounds = list.getBoundingClientRect();
      const row = active.getBoundingClientRect();
      const delta = row.top < bounds.top ? row.top - bounds.top
        : row.bottom > bounds.bottom ? row.bottom - bounds.bottom : 0;
      if (Math.abs(delta) > 1) list.scrollBy({top: delta, behavior});
    };
    reveal(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
    // A turn or a resized window changes the list height without changing the selection.
    let height = list.clientHeight, width = list.clientWidth;
    const observer = new ResizeObserver(() => {
      if (height === list.clientHeight && width === list.clientWidth) return;
      height = list.clientHeight;
      width = list.clientWidth;
      reveal("instant");
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [mobile, section, selected.slug]);
  const legacyPhoto = v.currentTheme === "EDITORIAL" && !composer;
  const previousFrame = !!composer && !composer.edition;
  const legacyRussian = v.currentTheme === "FIREBIRD" && v.russianEdition !== "BOOK";
  const legacyMinimal = v.currentTheme === "WHISPER" && !v.minimalEdition;
  const oldPrint = composer?.edition === "DUET" || composer?.edition === "AMALFI" || composer?.edition === "FIELDS";
  const selectedName = oldPrint ? selected.name + " · прежняя версия" : previousFrame ? "Фотоприглашение · прежняя версия" : legacyPhoto ? "В кадре" : legacyMinimal ? "Минимализм · прежняя версия" : legacyRussian ? "Русская свадьба · прежняя версия" : selected.name;
  const priorSlug = previous?.code==="EDITORIAL" && fixedSlug(previous.composer?.edition);
  const previousName = priorSlug ? all.find(item=>item.slug===priorSlug)?.name :
    previous?.code === "EDITORIAL" && !previous.composer ? "В кадре" :
    editorialThemes.find((item) => item.code === previous?.code)?.name;
  // Archived projects retain their current design outside the picker and comparison.
  const archived = oldPrint || previousFrame || legacyPhoto || legacyRussian || legacyMinimal || !designs.includes(selected);
  const hasPortrait = Boolean(designPortrait(v, "mobile").photo);
  const split = edition === "free" && !!composer && !fixedDesign;
  const changeTool = (next: typeof tool) => {
    setTool(next);
    requestAnimationFrame(() => {
      toolSwitch.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll:true });
      const panel = toolSwitch.current?.closest<HTMLElement>("[data-studio-page]");
      if (panel && window.matchMedia("(max-width:879px)").matches) {
        studioScrollPort(panel).move(0);
        if (next === "photo") revealCoverCrop(panel);
      }
    });
  };
  const openMedia = () => {
    if (split && window.matchMedia("(max-width:879px)").matches) return changeTool("photo");
    coverPhoto.current?.focus({ preventScroll:true });
    coverPhoto.current?.scrollIntoView({ block:"start", behavior:"instant" });
  };
  function choose(code: ThemeCode, undo = false, target: NonNullable<PhotoComposer["edition"]> = "MINIMAL") {
    const leavingArchive = archivedDesign(fixedDesign) || (code !== v.currentTheme && !canSelectTemplate(v.currentTheme));
    if (leavingArchive && !window.confirm("Перейти на новое оформление? Тексты и фотографии сохранятся, но вернуть архивный шаблон из каталога уже нельзя.")) return false;
    const next = code !== "EDITORIAL" ? v.photoComposer
      : undo ? previous?.composer : composerForDesign(v.photoComposer, target);
    const russianEdition = undo ? previous?.russianEdition : code === "FIREBIRD" ? "BOOK" : v.russianEdition;
    const minimalEdition = undo ? previous?.minimalEdition : code === "WHISPER" ? "ALBUM" : v.minimalEdition;
    if (code !== v.currentTheme || next !== v.photoComposer || russianEdition !== v.russianEdition || minimalEdition !== v.minimalEdition) {
      // Do not reopen an old hidden date/music tab when leaving an author theme.
      onChooseTemplate();
      setPrevious(leavingArchive ? undefined : { code: v.currentTheme, composer: v.photoComposer, russianEdition: v.russianEdition, minimalEdition: v.minimalEdition });
      if (minimalEdition !== v.minimalEdition) useWeddingStore.setState({ minimalEdition });
      if (russianEdition !== v.russianEdition) useWeddingStore.setState({ russianEdition });
      if (code !== v.currentTheme) v.setCurrentTheme(code);
      if (next !== v.photoComposer) {
        v.setPhotoComposer(next);
        if (edition === "author" && !undo && !v.photoComposer) {
          if (!v.calendarStyle || v.calendarStyle === "AUTO") v.setCalendarStyle(journalDate.calendarStyle);
          if (!v.timerStyle || v.timerStyle === "AUTO") v.setTimerStyle(journalDate.timerStyle);
        }
      }
    }
    focus("HERO");
    return true;
  }

  const applyDesign = (item: EditorialTheme) => choose(item.code, false, editionForSlug(item.slug));
  const freeCollection = designs.every(item => item.code === "EDITORIAL");
  const templates = section === "templates" && <div className={d.gallery} aria-label="Выберите дизайн">
      <h1 className={mobile ? s.visuallyHidden : d.collection}>Коллекция</h1>
      {mobile ? <DesignCarousel designs={designs} selected={archived ? undefined : selected}
        apply={applyDesign} openSample={item => setCompare({item, demo: true})}/> :
        <div ref={collectionList} className={d.designs} role="group" aria-label="Выберите дизайн">
          {designs.map(item => {
            const chosen = item.slug === selected.slug && !archived;
            return <div key={item.slug} className={d.tile}>
              <button type="button" className={d.theme} aria-pressed={chosen}
                data-editor-theme={item.slug} data-with-photo={isPhotoTheme(item.code)}
                data-template-tier={edition === "legacy" ? undefined : item.code === "EDITORIAL" ? "free" : "author"}
                aria-label={(chosen ? "Выбрано: " : "Выбрать: ") + item.name}
                aria-describedby={"cover-kind-" + item.slug}
                onClick={() => { if (!chosen) applyDesign(item); }}>
                <DesignThumbnail slug={item.slug} miniature/>
                <span className={d.themeTitle}>{item.name}</span>
                {chosen && <Check size={23} strokeWidth={2.3} aria-hidden/>}
                <span className={s.visuallyHidden} id={"cover-kind-" + item.slug}>
                  {item.note}
                </span>
              </button>
              <button type="button" className={d.compare} aria-haspopup="dialog"
                title={"Смотреть шаблон «" + item.name + "»"}
                aria-label={"Смотреть шаблон «" + item.name + "»"} onClick={() => setCompare({item, demo: true})}>
                <Eye size={18} aria-hidden/>
              </button>
            </div>;
          })}
        </div>}
      <div className={d.selection}>
        <div role="status" aria-atomic="true" className={!mobile && !archived ? s.visuallyHidden : undefined}>
          {!archived && <Check size={22} strokeWidth={2.5} aria-hidden/>}
          <div>
            {archived && <small>Текущий шаблон · из архива</small>}
            <strong title={selectedName}>{selectedName}</strong>
            {mobile && !archived && <small>Нажмите на открытку</small>}
            {edition !== "legacy" && !freeCollection && <small>{selected.code === "EDITORIAL" ? "Бесплатный" : "Премиум"}</small>}
          </div>
        </div>
        {!archived ? <button type="button" className={d.compareLink} aria-haspopup="dialog" onClick={() => setCompare({item: selected, demo: false})}>
          <ArrowLeftRight size={19} aria-hidden/>Сравнить
        </button> : preview && <button type="button" className={d.compareLink} aria-label="Посмотреть приглашение" onClick={() => preview("HERO")}>
          <Eye size={18}/>
        </button>}
        {previous && <button className={d.action} type="button"
          aria-label={"Вернуть шаблон «" + previousName + "»"} title={"Вернуть «" + previousName + "»"}
          onClick={() => choose(previous.code, true)}><Undo2 size={18}/></button>}
      </div>
      {edition === "legacy" && canUpgrade && <div className={d.editionNote}>
        <strong>Новый режим дизайна</strong>
        <span>Тексты и фото останутся. Настройки оформления, которые не подходят к шаблону, перестанут применяться.</span>
        <button type="button" className={s.textButton} onClick={() => {
          setPrevious(undefined);
          useWeddingStore.setState({
            designPolicy: "TEMPLATE_TIERS",
            ...(v.currentTheme === "EDITORIAL" && !v.photoComposer && {photoComposer:{...newPhotoStudioComposer,edition:"MINIMAL"}}),
          });
          focus("HERO");
        }}>Применить новый режим</button>
      </div>}
      {edition === "author" && <div className={d.editionNote} data-author-edition>
        <strong>Готовый авторский дизайн</strong>
        <span>{selected.code === "FIREBIRD" && !legacyRussian
          ? "На переплёте появятся ваши инициалы, внутри книги будут портрет и письмо гостям."
          : selected.code === "WHISPER"
          ? "Льняная бумага и тонкая веточка. Приглашение без музыки. В «Обложке» можно добавить портрет или оставить имена и дату."
          : "Палитра, календарь и таймер уже подобраны. Ваши имена, дата, тексты и фото остаются редактируемыми."}</span>
        {selected.music.url && <span>Музыка приглашения: «{selected.music.title}». Гость может выключить её вверху страницы.</span>}
      </div>}
      {compare && <CompareDesigns data={v} designs={designs} first={compare.item} showDemo={compare.demo && !hasPortrait} selected={archived ? undefined : selected.slug}
        dismiss={() => setCompare(undefined)} apply={applyDesign}/>}
    </div>;

  const cover = section === "cover" && <>
    {split ? (
      <div ref={toolSwitch} role="group" aria-label="Что настроить на обложке" className={d.tools}>
        <button type="button" data-cover-tool="photo" aria-pressed={tool === "photo"} onClick={() => changeTool("photo")}>Фото</button>
        <button type="button" data-cover-tool="text" aria-pressed={tool === "text"} onClick={() => changeTool("text")}>Надпись</button>
      </div>
    ) : fixedDesign || selected.code === "FIREBIRD" && !legacyRussian ? (
      <h1 className={fixedDesign ? s.visuallyHidden : s.heading}>{fixedDesign ? "Обложка" : "Портрет"}</h1>
    ) : <header className={d.chapter}>
      <h1 className={s.heading}>Обложка</h1>
      {isPhotoTheme(selected.code) && <p>{composer?.edition === "KADR" ? "Имена и дата будут на обложке с фотографиями или без них." : selected.code === "WHISPER" ? "Можно оставить льняную обложку без снимка или загрузить свой портрет." : selected.code === "VILLA_TOSCANA" ? "Добавьте свой портрет или оставьте тосканский пейзаж в каменной арке." : edition === "author" ? "Загрузите свой снимок. Он появится внутри готового дизайна."
        : "Фото и надпись на первом экране. Сейчас выбран шаблон «" + selectedName + "»."}</p>}
      {legacyPhoto && edition === "legacy" && <button type="button" className={d.edit} onClick={() => choose("EDITORIAL")}>
        Перейти на «Вдвоём» <ArrowRight size={17} aria-hidden="true"/>
      </button>}
      {selected.code === "VILLA_TOSCANA" && previewIntro && <button type="button" className={d.edit}
        onClick={(event) => previewIntro(event.currentTarget)}><Eye size={16} aria-hidden="true"/> Посмотреть открытие конверта</button>}
    </header>}
    <section ref={coverPhoto} tabIndex={-1} aria-label="Фото на обложке" className={d.coverTools} data-inactive={split && tool !== "photo" || undefined}>
      <MediaPanel scope="cover" design={archived ? undefined : selected}/>
    </section>
    {selected.code === "WHISPER" && hasPortrait && <section className={d.coverText} aria-label="Композиция Минимализм">
      <h2>Композиция обложки</h2>
      <div className={d.whisperChoices}>
        <button type="button" className={d.edit} aria-pressed={v.coverLayout !== "BELOW"}
          onClick={() => { v.setCoverLayout("AUTO"); focus("HERO"); }}>Большое фото</button>
        <button type="button" className={d.edit} aria-pressed={v.coverLayout === "BELOW"}
          onClick={() => { v.setCoverLayout("BELOW"); focus("HERO"); }}>Фото в арке</button>
      </div>
    </section>}
    {edition !== "author" && composer && !fixedDesign && <section className={d.coverText} aria-label="Оформление обложки" data-inactive={split && tool !== "text" || undefined}>
      <PhotoComposerEditor slug={selected.slug} settings={composer} focus={focus} openMedia={openMedia}/>
    </section>}
    {edition === "legacy" && !fixedDesign && <StyleMixer area="cover" focus={focus} preview={preview} openMedia={openMedia}/>}
  </>;

  const date = section === "date" && <>
    {edition === "legacy" && <header className={d.chapter}>
      <h1 className={s.heading}>Календарь и таймер</h1>
      <p>Выберите календарь и таймер. Их можно сочетать как угодно.</p>
    </header>}
    <StyleMixer area="date" focus={focus} preview={preview} openContent={() => go("content")}/>
  </>;

  const panels = {
    templates, cover, date,
    decor: section === "decor" && <div className={d.toolSheet}>
      <StudioDecorPanel previous={beforeLooks} remember={rememberLook}/>
    </div>,
    music: section === "music" && <>
      <h1 className={s.visuallyHidden}>Музыка</h1>
      <div className={d.toolSheet}><MusicPanel/></div>
    </>,
  };

  return <>
    {available.map(key => <section key={key} role="tabpanel" id={"studio-design-panel-" + key}
      aria-labelledby={"studio-design-tab-" + key} data-design-panel={key} hidden={key !== section}
      className={key === section ? d.panel : undefined}>
      {panels[key]}
    </section>)}
  </>;
}
