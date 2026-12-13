"use client";

import {
  ArrowDown, ArrowDownUp, ArrowRight, ArrowUp, Check, ChevronDown, ChevronRight, Clock,
  Eye, Globe2, Heart, ImagePlus, MapPin, PencilLine, Plus, Trash2, UsersRound,
} from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import type {
  ContentBlockCode, CountdownStyleCode, LanguageCode, RsvpQuestionKey,
} from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { InvitationCover, isCoverTheme } from "@/features/constructor/ui/theme/invitation-cover";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { editorialThemes, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import {
  blockEnabled, blockTitles, isModule, moveBlock,
  type StudioBlock, type StudioTab,
} from "./sections";
import { sectionNote, sectionSummary } from "./studio-content-state";
import s from "./studio.module.css";
import c from "./studio-content.module.css";

type View = { go: (tab: StudioTab, section?: ContentBlockCode | "HERO") => void; focus: (block: StudioBlock | "HERO") => void };
type Store = ReturnType<typeof useWeddingStore.getState>;
type Target = { block: StudioBlock | "HERO" };
type EditorProps = View & {
  preview: (block?: Target["block"]) => void;
  editTarget?: Target;
  previewSections?: readonly string[];
};
type Selection = Target["block"] | "SORT" | null;

function Line({ label, value, change, limit, type = "text", name, placeholder, onFocus, selectDefault }: {
  label: string; value: string; change: (value: string) => void; limit?: number; type?: string;
  name?: string; placeholder?: string; onFocus?: () => void; selectDefault?: boolean;
}) {
  return <label className={s.field}>
    <span>{label}</span>
    <input type={type} name={name} value={value} maxLength={limit} placeholder={placeholder} data-default={selectDefault || undefined}
      onFocus={(event) => { if (selectDefault) event.currentTarget.select(); onFocus?.(); }}
      onChange={(event) => change(event.currentTarget.value)}/>
  </label>;
}

function Note({ label, value, change, limit, placeholder }: {
  label: string; value: string; change: (value: string) => void; limit: number; placeholder?: string;
}) {
  return <label className={s.field}>
    <span>{label}</span>
    <textarea rows={4} maxLength={limit} value={value} placeholder={placeholder}
      onChange={(event) => change(event.currentTarget.value)}/>
  </label>;
}

function Switch({ label, enabled, change, code }: {
  label: string; enabled: boolean; change: () => void; code?: StudioBlock;
}) {
  return <button type="button" className={s.toggle} aria-label={label} data-block-switch={code}
    role="switch" aria-checked={enabled} onClick={change}><span/></button>;
}

function Route({ children, click, icon }: { children: ReactNode; click: () => void; icon?: ReactNode }) {
  return <button type="button" className={s.link} onClick={click}>
    {icon}<span>{children}</span><ChevronRight size={17}/>
  </button>;
}

const rsvpLabels: [RsvpQuestionKey, string][] = [
  ["plusOne", "Спутник"], ["food", "Меню и аллергии"], ["alcohol", "Напитки"],
  ["transport", "Трансфер"], ["music", "Заказ музыки"],
];

// The store supplies sample text for a new item. Select it so the first
// keystroke replaces the example without touching previously entered rows.
function selectNewEntry(button: HTMLButtonElement, selector: string) {
  requestAnimationFrame(() => {
    const field = button.previousElementSibling?.querySelector<HTMLInputElement>(selector);
    if (!field) return;
    field.focus({ preventScroll: true });
    field.select();
    reveal(field, "center");
  });
}

// Keep the app bar and mobile tab strip in place. scrollIntoView can move
// the outer page as well as the editor, especially with a keyboard open.
function reveal(node: HTMLElement, align: "start" | "center" | "nearest" = "start") {
  const area = node.closest<HTMLElement>('[data-studio-page="content"]');
  if (!area) return;
  const box = node.getBoundingClientRect();
  const top = box.top - area.getBoundingClientRect().top;
  const bottom = top + box.height;
  const offset = align === "center" ? top - (area.clientHeight - box.height) / 2
    : align === "nearest" ? (top < 60 ? top - 60 : Math.max(0, bottom - area.clientHeight + 10))
    : top - 12;
  area.scrollTop += offset;
}

function BlockForm({ code, state: v, go, editPlace }: Pick<View, "go"> & {
  code: StudioBlock; state: Store; editPlace: () => void;
}) {
  switch (code) {
    case "WELCOME":
      return <>
        <Note label="Обращение к гостям" value={v.invitationText} change={v.setInvitationText} limit={1000}
          placeholder="Будем счастливы провести этот день вместе с вами."/>
        <Route click={() => go("details", "HERO")} icon={<PencilLine size={17}/>}>Выбрать готовый текст</Route>
      </>;
    case "GALLERY":
      return <Route click={() => go("media")} icon={<ImagePlus size={18}/>}>
        {v.galleryPhotos.length ? "Изменить галерею" : "Добавить фото в галерею"}
        <small>{v.galleryPhotos.length ? v.galleryPhotos.length + " из 30" : "Можно выбрать до 30 фото"}</small>
      </Route>;
    case "MAP":
      return <>
        <Route click={editPlace} icon={<PencilLine size={17}/>}>
          Изменить название и адрес
          {v.venueAddress && <small>{v.venueAddress}</small>}
        </Route>
        <Route click={() => go("details", "MAP")} icon={<MapPin size={17}/>}>Поиск адреса и точка на карте</Route>
      </>;
    case "COUNTDOWN":
      return <>
        <Line label="Заголовок" value={v.countdownTitle} limit={160} change={v.setCountdownTitle}/>
        <label className={s.field}><span>Стиль таймера</span>
          <select value={v.timerStyle ?? v.countdownStyle} onChange={(e) => v.setTimerStyle(e.target.value as CountdownStyleCode)}>
            <option value="AUTO">По шаблону</option><option value="MINIMAL">Минимализм</option><option value="TILES">Карточки</option><option value="FLIP">Табло</option>
          </select>
        </label>
      </>;
    case "TIMELINE":
      return <>
        {!v.timelineEvents.length && <p className={s.caption}>Добавьте, например, сбор гостей или церемонию.</p>}
        {v.timelineEvents.map((event, index) => (
          <div className={c.event} key={event.id}>
            <Line type="time" label={"Время " + (index + 1)} value={event.time}
              change={(time) => v.updateTimelineEvent(event.id, "time", time)}/>
            <Line label={"Событие " + (index + 1)} value={event.title} limit={240}
              change={(title) => v.updateTimelineEvent(event.id, "title", title)}/>
            <button type="button" className={s.icon} aria-label={"Удалить событие " + (index + 1)}
              onClick={() => v.removeTimelineEvent(event.id)}><Trash2 size={16}/></button>
            {event.id === "ceremony" && v.ceremonyTime && event.time !== v.ceremonyTime &&
              <button type="button" className={s.textButton}
                onClick={() => v.updateTimelineEvent(event.id, "time", v.ceremonyTime)}>
                Взять время с обложки · {v.ceremonyTime}
              </button>}
          </div>
        ))}
        <button type="button" className={s.add} disabled={v.timelineEvents.length >= 100} onClick={(event) => {
          v.addTimelineEvent();
          selectNewEntry(event.currentTarget, 'input[type="text"]');
        }}>
          <Plus size={16}/> Добавить событие
        </button>
        <Route click={() => go("crew")} icon={<Clock size={17}/>}>Отдельный план для команды</Route>
      </>;
    case "DRESS_CODE":
      return <>
        <p className={s.caption}>Нажмите на оттенок, чтобы заменить его.</p>
        <div className={s.palette}>
          {v.colorPalette.map((color, n) => <label key={n} style={{ backgroundColor: color }}>
            <input type="color" aria-label={"Цвет " + (n + 1)} value={color}
              onChange={(e) => v.setPaletteColor(n, e.currentTarget.value)}/>
          </label>)}
        </div>
        <Route click={() => go("details", "DRESS_CODE")}>Готовые палитры и примеры одежды</Route>
      </>;
    case "TRANSFER":
      return <>
        <p className={s.caption}>Если время и место сбора ещё неизвестны, оставьте поля пустыми. Гости увидят, что детали появятся позже.</p>
        <Line type="time" label="Время сбора" value={v.transferTime} change={v.setTransferTime}/>
        <Line label="Место сбора" value={v.transferMeetingPoint} change={v.setTransferMeetingPoint} limit={300}
          placeholder="Метро, площадь или отель"/>
        <Note label="Как добраться" value={v.transferDescription} change={v.setTransferDescription} limit={700}/>
      </>;
    case "WISHLIST":
      return <>
        <Note label="Пожелания" value={v.wishlistText} change={v.setWishlistText} limit={500}/>
        <div className={s.pair}><span>Пожелание о цветах</span>
          <Switch label="Не дарить цветы" enabled={v.noFlowersEnabled} change={() => v.setNoFlowersEnabled(!v.noFlowersEnabled)}/>
        </div>
        {v.noFlowersEnabled && <Note label="Текст о цветах" value={v.noFlowersText} change={v.setNoFlowersText} limit={700}/>}
        <Route click={() => go("details", "WISHLIST")}>Список подарков и ссылки</Route>
      </>;
    case "COORDINATOR":
      return <>
        <Line label="Имя координатора" value={v.coordinatorName} limit={160} change={(name) => v.setCoordinatorField("coordinatorName", name)}/>
        <Line label="Телефон" type="tel" value={v.coordinatorPhone} limit={80} change={(phone) => v.setCoordinatorField("coordinatorPhone", phone)}/>
        <Route click={() => go("details", "COORDINATOR")}>Фото, мессенджеры и карта</Route>
      </>;
    case "FAQ":
      return <>
        {v.faqItems.map((item, index) => <div className={s.faq} key={item.id}>
          <Line label={"Вопрос " + (index + 1)} value={item.question} limit={240}
            change={(value) => v.updateFaqItem(item.id, "question", value)}/>
          <Note label="Ответ" value={item.answer} limit={1000} change={(value) => v.updateFaqItem(item.id, "answer", value)}/>
          <button type="button" className={s.remove} onClick={() => v.removeFaqItem(item.id)}><Trash2 size={14}/>Удалить вопрос</button>
        </div>)}
        <button type="button" className={s.add} onClick={(event) => {
          v.addFaqItem();
          selectNewEntry(event.currentTarget, "input");
        }} disabled={v.faqItems.length >= 12}>
          <Plus size={16}/> Добавить вопрос
        </button>
      </>;
    case "RSVP":
      return <>
        <p className={s.caption}>Сначала гости подтвердят участие. О чём ещё их спросить?</p>
        {rsvpLabels.map(([key, title]) => <div className={s.pair} key={key}>
          <span>{title}</span>
          <Switch label={title} enabled={v.rsvpQuestionSettings[key]}
            change={() => v.setRsvpQuestionSetting(key, !v.rsvpQuestionSettings[key])}/>
        </div>)}
        <Route click={() => go("guests")} icon={<UsersRound size={17}/>}>Свои вопросы и ответы гостей</Route>
      </>;
  }
}

const shortcuts = [
  ["WELCOME", "Текст", PencilLine],
  ["TIMELINE", "Программа", Clock],
  ["RSVP", "Анкета", UsersRound],
] as const;

function Cover({ state: v, go, preview }: Pick<EditorProps, "go" | "preview"> & { state: Store }) {
  const theme = editorialThemes.find((item) => item.code === v.currentTheme);
  const title = v.designTheme?.name ?? theme?.name ?? "Мой дизайн";
  const portrait = theme && isPhotoTheme(theme.code);
  const needsPhoto = portrait && !hasCoverPhoto(v);
  return <div className={c.cover}>
    <button className={c.sample} type="button" onClick={() => preview("HERO")}
      aria-label="Открыть предпросмотр приглашения">
      {needsPhoto ? <span className={c.monogram} aria-hidden="true">
        <span>{Array.from(v.partnerOneName.trim())[0]}</span><i>&amp;</i><span>{Array.from(v.partnerTwoName.trim())[0]}</span>
      </span> : isCoverTheme(v.currentTheme) ? <InvitationCover compact theme={v.currentTheme} language={v.language}
        partnerOneName={v.partnerOneName} partnerTwoName={v.partnerTwoName} weddingDate={v.weddingDate}
        ceremonyTime={v.ceremonyTime}
        venueName={v.moduleVisibility.MAP && v.platformContent.mapEnabled && v.venueName !== "Место проведения" ? v.venueName : undefined}
        {...coverSources(v, "mobile")} coverFont={v.coverFont} coverLayout={v.coverLayout}/> : <Heart size={22}/>}
    </button>
    <button type="button" className={c.coverLink} onClick={() => go(portrait ? "media" : "design")}
      data-cover-action={portrait || undefined}>
      <span>{needsPhoto ? "Добавить фото на обложку" : portrait ? "Заменить фото на обложке" : "Изменить дизайн"}
        <small>«{title}»{needsPhoto ? " · Фото нужно для публикации" : !portrait ? " · Без фото" : null}</small>
      </span>
      {needsPhoto ? <ImagePlus size={20}/> : <ChevronRight size={18}/>}
    </button>
  </div>;
}

function SortArrows({ code, state: v, move }: {
  code: ContentBlockCode; state: Store; move: (code: ContentBlockCode, to: ContentBlockCode) => void;
}) {
  return <div className={s.arrows}>
    {([-1, 1] as const).map((step) => {
      const destination = moveBlock(v.blockOrder, code, step, (id) => blockEnabled(v, id));
      return <button key={step} type="button" className={s.icon} disabled={!destination}
        data-block-move={step} aria-label={blockTitles[code] + (step < 0 ? ": выше" : ": ниже")}
        onClick={() => { if (destination) move(code, destination); }}>
        {step < 0 ? <ArrowUp size={17}/> : <ArrowDown size={17}/>}
      </button>;
    })}
  </div>;
}

export function ContentEditor({ go, focus, preview, editTarget, previewSections }: EditorProps) {
  const v = useWeddingStore();
  const panel = useRef<HTMLDivElement>(null);
  const prefix = useId();
  const [moved, setMoved] = useState("");
  const mapNote = sectionNote(v, "MAP", previewSections);
  const hasPoint = v.mapLatitude !== null && v.mapLongitude !== null;

  // A fresh object from the preview is a new request, even for the same
  // chapter. Subsequent local changes take precedence until the next request.
  const [local, setLocal] = useState<{ source?: Target; block: Selection }>({ block: null });
  const selected = editTarget && editTarget !== local.source ? editTarget.block : local.block;
  const sort = selected === "SORT";

  useLayoutEffect(() => {
    const root = panel.current;
    if (!root || !selected) return;
    if (selected === "HERO") {
      root.querySelector<HTMLInputElement>('[name="partnerOneName"]')?.focus({ preventScroll: true });
      reveal(root);
      return;
    }
    const node = root.querySelector<HTMLElement>(selected === "SORT" ? "[data-section-list]"
      : '[data-studio-block="' + selected + '"]');
    if (!node) return;
    if (!node.contains(document.activeElement)) {
      node.querySelector<HTMLElement>("button[aria-expanded]")?.focus({ preventScroll: true });
    }
    reveal(node);
  }, [selected, editTarget, local]);

  function select(block: Selection) {
    setLocal({ source: editTarget, block });
    if (block && block !== "SORT") focus(block);
  }
  function editPlace() {
    const field = panel.current?.querySelector<HTMLInputElement>('[name="venueName"]');
    if (field) {
      field.focus({ preventScroll: true });
      reveal(field, "center");
    }
  }
  function move(code: ContentBlockCode, destination: ContentBlockCode) {
    v.reorderBlocks(code, destination);
    const order = useWeddingStore.getState().blockOrder;
    setMoved(blockTitles[code] + ": позиция " + (order.indexOf(code) + 1) + " из " + order.length);
    focus(code);
    requestAnimationFrame(() => {
      const item = panel.current?.querySelector<HTMLElement>('[data-studio-block="' + code + '"]');
      if (item) reveal(item, "nearest");
    });
  }

  return <div className={c.content} ref={panel}>
    <div className={c.title}>
      <h1 className={s.heading}>Ваша свадьба</h1>
      <label className={c.language}>
        <Globe2 size={16}/><span className={s.visuallyHidden}>Язык приглашения</span>
        <select value={v.language} onChange={(e) => v.setLanguage(e.target.value as LanguageCode)}>
          <option value="RU">Русский</option><option value="EN">English</option><option value="ZH">中文</option>
        </select>
        <ChevronDown size={15}/>
      </label>
    </div>
    {v.language !== "RU" && <p className={c.note}>Язык меняет подписи и формат даты. Свой текст переведите отдельно.</p>}

    <div className={s.fields}>
      <div className={s.split}>
        <Line label="Первое имя" name="partnerOneName" value={v.partnerOneName} change={(value) => v.setNames(value, v.partnerTwoName)}
          limit={60} placeholder="Анна" onFocus={() => focus("HERO")}/>
        <Line label="Второе имя" name="partnerTwoName" value={v.partnerTwoName} change={(value) => v.setNames(v.partnerOneName, value)}
          limit={60} placeholder="Михаил" onFocus={() => focus("HERO")}/>
      </div>
      <div className={s.date}>
        <Line label="Дата свадьбы" type="date" name="weddingDate" value={v.weddingDate}
          change={v.setWeddingDate} onFocus={() => focus("HERO")}/>
        <Line label="Церемония" type="time" name="ceremonyTime" value={v.ceremonyTime}
          change={v.setCeremonyTime} onFocus={() => focus("HERO")}/>
      </div>
      <Line label="Название площадки" value={v.venueName} name="venueName" limit={160}
        selectDefault={v.venueName === "Место проведения"} change={v.setVenueName}
        placeholder="Ресторан, усадьба или парк" onFocus={() => focus("MAP")}/>
      <Line label="Адрес" value={v.venueAddress} name="venueAddress" limit={300}
        placeholder="Город, улица, дом" onFocus={() => focus("MAP")} change={v.setVenueAddress}/>
      <div className={c.location}>
        <button className={s.textButton} type="button" onClick={() => go("details", "MAP")}>
          <MapPin size={16}/> {hasPoint ? "Изменить точку на карте" : "Уточнить на карте"}
        </button>
        {mapNote && <span>Раздел «Место встречи» скрыт</span>}
        {!mapNote && !v.venueAddress && !hasPoint && <span>Адрес можно добавить позже</span>}
      </div>
    </div>
    <Cover state={v} preview={preview} go={go}/>

    <section className={c.sections} data-section-list="" data-sorting={sort}>
      <div className={c.toolbar}>
        <h2 className={s.heading}>Разделы</h2>
        <button type="button" className={s.textButton} aria-pressed={sort}
          onClick={() => select(sort ? null : "SORT")}>
          {sort ? <Check size={16}/> : <ArrowDownUp size={16}/>} {sort ? "Готово" : "Порядок"}
        </button>
      </div>
      {sort
        ? <p className={c.note}>Меняйте порядок стрелками. Текст приглашения и галерея всегда идут сразу после обложки.</p>
        : <div className={c.shortcuts} role="group" aria-label="Быстрая правка">
          {shortcuts.map(([code, title, Icon]) => <button key={code} type="button" data-block-jump={code}
            onClick={() => select(code)}><Icon size={16}/>{title}</button>)}
        </div>}
      <span className={s.visuallyHidden} role="status">{moved}</span>
      <div className={s.list}>
        {(["WELCOME", "GALLERY", ...v.blockOrder] as StudioBlock[]).map((code) => {
          const active = blockEnabled(v, code);
          const title = blockTitles[code];
          const shown = code === selected;
          const note = sectionNote(v, code, previewSections);
          const id = prefix + code;
          return (
            <div className={s.block} key={code} data-studio-block={code} data-open={shown}
              data-visibility={!active ? "hidden" : note ? "pending" : "shown"}>
              <div className={s.row}>
                {sort ? <span className={s.rowText}>{title}{note && <span className={s.visuallyHidden}> · {note}</span>}</span> :
                  <button type="button" className={s.rowText} aria-expanded={shown} aria-label={title}
                    aria-controls={shown ? id : undefined} aria-describedby={id + "-summary"}
                    onClick={() => select(shown ? null : code)}>
                    <ChevronDown size={16}/>
                    <span className={c.rowLabel}>{title}
                      <small id={id + "-summary"}>
                        {!note && code === "DRESS_CODE" && <span className={c.colors} aria-hidden="true">
                          {v.colorPalette.map((color, index) => <i key={index} style={{ backgroundColor: color }}/>)}
                        </span>}
                        {note || sectionSummary(v, code)}
                      </small>
                    </span>
                  </button>}
                {sort ? code === "WELCOME" || code === "GALLERY" ? <small>В начале</small> :
                  <SortArrows code={code} state={v} move={move}/> :
                  <Switch label={title} enabled={active} code={code}
                    change={() => {
                      if (isModule(code)) v.toggleModule(code);
                      else v.toggleExtraBlock(code);
                      if (!active && !shown) select(code);
                      else if (!active) focus(code);
                    }}/>}
              </div>
              {shown && <div className={s.inset} id={id}>
                {!active && <p className={c.note}>Можно редактировать скрытый раздел. Чтобы показать его, включите переключатель.</p>}
                <BlockForm code={code} state={v} go={go} editPlace={editPlace}/>
                {!note && <button className={c.preview} data-block-preview={code} type="button"
                  onClick={() => preview(code)}><Eye size={16}/> Посмотреть в приглашении</button>}
              </div>}
            </div>
          );
        })}
      </div>
    </section>

    <h2 className={s.heading}>Детали</h2>
    <div className={s.list}>
      <Route click={() => go("details")} icon={<PencilLine size={17}/>}>Тексты и все настройки разделов</Route>
      <Route click={() => go("guests")} icon={<UsersRound size={17}/>}>Список гостей и ответы</Route>
      <Route click={() => go("crew")} icon={<Clock size={17}/>}>План для команды</Route>
      <Route click={() => go("after")} icon={<Heart size={17}/>}>После свадьбы</Route>
    </div>
    <button type="button" className={s.next} onClick={() => go("design")}>Перейти к дизайну <ArrowRight size={18}/></button>
  </div>;
}
