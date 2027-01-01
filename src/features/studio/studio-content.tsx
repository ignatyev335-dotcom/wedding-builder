"use client";

import {
  ArrowDown, ArrowUp, ChevronDown, ChevronRight, Eye,
  GripVertical, LockKeyhole, Heart, Mail, ImagePlus, Plus, Trash2, UsersRound,
} from "lucide-react";
import { designPreset, designOrder, separateCalendar, supportsGuestLetters } from "@/invitations/presets";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import type {
  ContentBlockCode,
} from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { WeddingDateField, WeddingTimeField } from "@/features/constructor/ui/wedding-date-field";
import {
  blockEnabled, blockTitles, isModule, moveBlock,
  type StudioTab,
} from "./sections";
import { Coordinates, CoordinatorTools, DressTools, Gifts, Photos, PlaceAddress } from "./studio-content-tools";
import { TextPicker } from "./text-picker";
import { isDressQuestion } from "./text-picker-state";
import { sectionNote, sectionSummary } from "./studio-content-state";
import { eventIconCodes, storyLimit, type TimelineEvent } from "@/entities/wedding/model";
import { ProgramIcon, eventLabels } from "@/invitations/program-icon";
import { rendererFor } from "@/invitations/registry";
import type { Target } from "./workflow";
import { ChapterHeading } from "./chapter-heading";
import { useSectionDrag } from "./use-section-drag";
import { book, isBook } from "@/invitations/russian-book/settings";
import { defaultNoFlowersText, legacyNoFlowersText } from "@/entities/wedding/invitation-defaults";
import s from "./studio.module.css";
import c from "./studio-content.module.css";

import { studioScrollPort } from "./studio-scroll-port";

type View = { go: (tab: StudioTab, section?: ContentBlockCode | "HERO") => void; focus: (block: Target["block"]) => void };
type Store = ReturnType<typeof useWeddingStore.getState>;
type EditorProps = View & {
  preview: (block?: Target["block"]) => void;
  editTarget?: Target;
  previewSections?: readonly string[];
};
type Selection = Target["block"] | null;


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

function IconPicker({event,index,change,theme}:{event:TimelineEvent;index:number;change:Store["setEventIcon"];theme:ReturnType<typeof rendererFor>}) {
  const [open,setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const picker = trigger.current?.parentElement;
    if (!open || !picker) return;
    const frame = requestAnimationFrame(() => {
      const area = picker.closest<HTMLElement>('[data-studio-page="content"]');
      if (!area) return;
      const port = studioScrollPort(area);
      const bounds = picker.getBoundingClientRect();
      const bottom = Math.min(port.bottom, area.closest("[data-vowly-studio]")
        ?.querySelector("[data-studio-next]")?.getBoundingClientRect().top ?? Infinity);
      if (bounds.bottom > bottom - 16 || bounds.top < port.top) reveal(picker);
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  return <div className={c.picker}>
    <button type="button" ref={trigger} aria-expanded={open} aria-label={"Иконка события " + index}
      onClick={()=>setOpen(!open)}>
      <ProgramIcon icon={event.icon} title={event.title} theme={theme} size={26}/>
      Иконка: {event.icon ? eventLabels[event.icon] : "Авто"} <ChevronDown size={16}/>
    </button>
    {open && <div role="group" aria-label="Выберите иконку">
      {[undefined,...eventIconCodes].map(icon=><button type="button" key={icon ?? "auto"}
        aria-pressed={icon === event.icon} onClick={()=>{
          change(event.id, icon);
          setOpen(false);
          trigger.current?.focus();
        }}>
        <ProgramIcon icon={icon} title={event.title} theme={theme} size={32}/>
        {icon ? eventLabels[icon] : "Авто"}
      </button>)}
    </div>}
  </div>;
}

function WeddingFields({ v, focus }: { v: Store; focus?: View["focus"] }) {
  const longest = Math.max(v.partnerOneName.trim().length, v.partnerTwoName.trim().length);
  return <div className={s.fields}>
    <div className={`${s.split} ${c.names}`} data-long-names={longest > 19 ? "wide" : longest > 11 || undefined}>
      <Line label="Имя жениха" name="partnerOneName" value={v.partnerOneName} change={(value) => v.setNames(value, v.partnerTwoName)}
        limit={60} placeholder="Михаил" onFocus={() => focus?.("HERO")}/>
      <Line label="Имя невесты" name="partnerTwoName" value={v.partnerTwoName} change={(value) => v.setNames(v.partnerOneName, value)}
        limit={60} placeholder="Анна" onFocus={() => focus?.("HERO")}/>
    </div>
    <div className={c.when}>
      <label className={s.field}>
        <span>Дата свадьбы</span>
        <WeddingDateField value={v.weddingDate} onChange={v.setWeddingDate} onFocus={() => focus?.("HERO")}/>
      </label>
      <label className={s.field}>
        <span>Время</span>
        <WeddingTimeField value={v.ceremonyTime} onChange={v.setCeremonyTime}/>
      </label>
    </div>
  </div>;
}

function Note({ label, value, change, limit, placeholder, rows = 4 }: {
  rows?: number;
  label: string; value: string; change: (value: string) => void; limit: number; placeholder?: string;
}) {
  return <label className={s.field}>
    <span>{label}</span>
    <textarea rows={rows} maxLength={limit} value={value} placeholder={placeholder}
      onChange={(event) => change(event.currentTarget.value)}/>
  </label>;
}

function Switch({ label, enabled, change, code }: {
  label: string; enabled: boolean; change: (button: HTMLButtonElement) => void; code?: ContentBlockCode | "FOOTER";
}) {
  return <button type="button" className={s.toggle} aria-label={label} data-block-switch={code}
    role="switch" aria-checked={enabled} onClick={(event) => change(event.currentTarget)}><span/></button>;
}

function Route({ children, click, icon }: { children: ReactNode; click: () => void; icon?: ReactNode }) {
  return <button type="button" className={s.link} onClick={click}>
    {icon}<span>{children}</span><ChevronRight size={17}/>
  </button>;
}

// The store supplies sample text for a new item. Select it so the first
// keystroke replaces the example without touching previously entered rows.
function selectNewEntry(button: HTMLButtonElement, selector: string) {
  requestAnimationFrame(() => {
    const field = button.previousElementSibling?.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
    if (!field) return;
    field.focus({ preventScroll: true });
    field.select();
    if (field.closest("[data-quick-edit]")) field.scrollIntoView({ block:"nearest" });
    else reveal(field, "center");
  });
}

// Keep the app bar and mobile tab strip in place. scrollIntoView can move
// the outer page as well as the editor, especially with a keyboard open.
function reveal(node: HTMLElement, align: "start" | "center" | "nearest" = "start") {
  const area = node.closest<HTMLElement>('[data-studio-page="content"]');
  if (!area) return;
  const box = node.getBoundingClientRect();
  const port = studioScrollPort(area);
  const height = port.bottom - port.top;
  const top = box.top - port.top;
  const bottom = top + box.height;
  const offset = align === "center" ? top - (height - box.height) / 2
    : align === "nearest" ? (top < 60 ? top - 60 : Math.max(0, bottom - height + 10))
    : top - 12;
  port.move(port.position + offset);
}

const commonQuestions = [
  { question:"Во сколько лучше приехать?", answer:"Приезжайте за 15 минут до начала, чтобы успеть познакомиться и найти своё место." },
  { question:"Что надеть на свадьбу?", answer:"Выбирайте то, в чём вам будет удобно провести весь день и танцевать вечером." },
  { question:"Можно ли прийти с детьми?", answer:"Напишите нам заранее, если планируете приехать с детьми. Обсудим всё вместе." },
];

function BlockForm(props: Pick<View, "go"> & {code: ContentBlockCode; state: Store}) {
  return <><ChapterHeading code={props.code}/><BlockContent {...props}/></>;
}

function StoryText({ v }: { v: Store }) {
  return <Note label="Ваша история (необязательно)" value={v.storyText ?? ""}
    change={v.setStoryText} limit={storyLimit} rows={5} placeholder="Как вы познакомились? Что запомнилось с первой встречи?"/>;
}

function GuestIntro({ v, go }: { v: Store; go: View["go"] }) {
  const composer = v.photoComposer;
  if (!composer) return null;
  const story = !!composer.vowStoryIntro;
  const hidden = !blockEnabled(v, "GALLERY");
  return <>
    <div className={c.introChoice}>
      <span>Для гостей без личного письма</span>
      <div role="group" aria-label="Для гостей без личного письма">
        {["Общий текст", "Love Story"].map((label, index) => <button key={label} type="button"
          aria-pressed={story === (index === 1)}
          onClick={() => v.setPhotoComposer({ ...composer, vowStoryIntro: index === 1 })}>
          {label}
        </button>)}
      </div>
    </div>
    {story ? <>
      <StoryText v={v}/>
      {hidden ? <div className={s.caption}>
        Love Story скрыта. Пока гости видят общий текст.{" "}
        <button className={c.showStory} type="button" onClick={()=>v.toggleExtraBlock("GALLERY")}>
          Показать Love Story
        </button>
      </div> : <p className={s.caption}>{v.storyText?.trim()
        ? "Текст появится сразу после имён. Фотографии останутся в разделе Love Story."
        : "Пока история пуста, гости увидят общий текст."}</p>}
    </> : <InvitationText v={v}/>}
    <Route click={() => go("guests", "WELCOME")} icon={<Mail size={18}/>}>
      Именные приглашения
      <small>Имя появится по личной ссылке. Нажмите на конверт рядом с гостем, чтобы добавить письмо вместо общего текста.</small>
    </Route>
  </>;
}

function InvitationText({ v }: { v: Store }) {
  return <>
    <Note label="Общий текст приглашения" value={v.invitationText} change={v.setInvitationText} limit={1000}
      placeholder="Мы женимся! Очень хотим, чтобы вы были рядом."/>
    <TextPicker field="invitation" value={v.invitationText} change={v.setInvitationText}
      one={v.partnerOneName} two={v.partnerTwoName}/>
  </>;
}

function BlockContent({ code, state: v, go }: Pick<View, "go"> & {
  code: ContentBlockCode; state: Store;
}) {
  switch (code) {
    case "WELCOME":
      return v.currentTheme === "EDITORIAL" && supportsGuestLetters(v.photoComposer?.edition)
        ? <GuestIntro v={v} go={go}/> : <InvitationText v={v}/>;
    case "GALLERY":
      return <>
        {v.currentTheme === "EDITORIAL" && <StoryText v={v}/>}
        {v.currentTheme === "EDITORIAL" && supportsGuestLetters(v.photoComposer?.edition) &&
          <p className={s.caption}>{v.photoComposer?.vowStoryIntro && blockEnabled(v, "WELCOME") && blockEnabled(v, "GALLERY")
            ? "Гости без личного письма прочитают историю в начале. Остальные увидят её здесь."
            : "Чтобы начать с истории, выберите Love Story в разделе «Приглашение»."}</p>}
        <Route click={() => go("media", "GALLERY")} icon={<ImagePlus size={18}/>}>
          {isBook(v) ? v.galleryPhotos.length ? "Изменить альбом" : "Добавить фото в альбом"
            : v.galleryPhotos.length ? "Изменить фотографии" : "Добавить фото в Love Story"}
          <small>{v.galleryPhotos.length ? v.galleryPhotos.length + " из 30" : "Можно выбрать до 30 фото"}</small>
        </Route>
      </>;
    case "MAP":
      return <>
        <Line label="Название площадки" value={v.venueName} name="venueName" limit={160}
          selectDefault={v.venueName === "Место проведения"} change={v.setVenueName}
          placeholder="Ресторан, усадьба или парк"/>
        <PlaceAddress value={v.venueAddress} change={v.setVenueAddress}
          pick={(suggestion) => v.setVenueAddress(suggestion.address,suggestion)}/>
        <Coordinates v={v}/>
        <Photos v={v} venue/>
      </>;
    case "CALENDAR":
      return <p className={s.caption}>Дата отмечается автоматически. Изменить её можно в разделе «Имена и дата».</p>;
    case "COUNTDOWN":
      if (v.currentTheme !== "EDITORIAL" || !v.photoComposer?.edition) return null;
      return <p className={s.caption}>Отсчёт идёт до даты и времени из раздела «Имена и дата».</p>;
    case "TIMELINE":
      return <>
        {!v.timelineEvents.length && <p className={s.caption}>Добавьте, например, сбор гостей или церемонию.</p>}
        {!v.timelineEvents.some(event => event.id === "ceremony") && v.moduleVisibility.COUNTDOWN && (
          <Line label="Время для обратного отсчёта" type="time" name="ceremonyTime" value={v.ceremonyTime}
            change={v.setCeremonyTime}/>
        )}
        {v.timelineEvents.map((event, index) => (
          <div className={c.event} key={event.id}>
            <Line label={"Событие " + (index + 1)} value={event.title} limit={240}
              change={(title) => v.updateTimelineEvent(event.id, "title", title)}/>
            <Line type="time" label="Время"
              name={event.id === "ceremony" ? "ceremonyTime" : undefined} value={event.time}
              change={(time) => v.setProgramEventTime(event.id, time)}/>
            <button type="button" className={s.icon} aria-label={"Удалить событие " + (index + 1)}
              onClick={() => v.removeTimelineEvent(event.id)}><Trash2 size={16}/></button>
            {v.currentTheme === "EDITORIAL" && <IconPicker event={event} index={index+1} theme={rendererFor(v)} change={v.setEventIcon}/>}
          </div>
        ))}
        <button type="button" className={s.add} disabled={v.timelineEvents.length >= 100} onClick={(event) => {
          v.addTimelineEvent();
          selectNewEntry(event.currentTarget, 'input[type="text"]');
        }}>
          <Plus size={16}/> Добавить событие
        </button>
      </>;
    case "DRESS_CODE":
      return <>
        {v.currentTheme === "EDITORIAL" && <TextPicker field="dressTitle" value={v.blockHeadings?.DRESS_CODE ?? ""}
          change={text => v.setBlockHeading("DRESS_CODE", text)}/>}
        <DressTools v={v}/>
      </>;
    case "TRANSFER":
      return <>
        <p className={s.caption}>Время и место сбора можно указать позже.</p>
        <Line type="time" label="Время сбора" value={v.transferTime} change={v.setTransferTime}/>
        <Line label="Место сбора" value={v.transferMeetingPoint} change={v.setTransferMeetingPoint} limit={300}
          placeholder="Метро, площадь или отель"/>
        <Note label="Как добраться" value={v.transferDescription} change={v.setTransferDescription} limit={700}/>
        <TextPicker field="transfer" value={v.transferDescription} change={v.setTransferDescription}/>
      </>;
    case "WISHLIST":
      return <>
        <Note label="Пожелания" value={v.wishlistText} change={v.setWishlistText} limit={500}/>
        <TextPicker field="wishes" value={v.wishlistText} change={v.setWishlistText}/>
        <div className={s.pair}><span>Попросить прийти без цветов</span>
          <Switch label="Попросить прийти без цветов" enabled={v.noFlowersEnabled} change={() => v.setNoFlowersEnabled(!v.noFlowersEnabled)}/>
        </div>
        {v.noFlowersEnabled && <>
          <Note label="Текст о цветах" value={v.noFlowersText} change={v.setNoFlowersText} limit={700}/>
          <TextPicker field="flowers" value={v.noFlowersText} change={v.setNoFlowersText}/>
          {(!v.noFlowersText.trim() || v.noFlowersText === legacyNoFlowersText) &&
          <button className={s.textButton} type="button" onClick={() => v.setNoFlowersText(defaultNoFlowersText)}>
            {v.noFlowersText.trim() ? "Заменить на новый пример" : "Вставить пример"}
          </button>}
        </>}
        <Gifts v={v}/>
      </>;
    case "COORDINATOR": return <CoordinatorTools v={v}/>;
    case "FAQ":
      return <>
        {!v.faqItems.length && <button type="button" className={s.add} onClick={() => v.addFaqItem(commonQuestions)}>
          <Plus size={16}/> Добавить 3 готовых вопроса
        </button>}
        {v.faqItems.map((item, index) => <div className={s.faq} key={item.id}>
          <Note rows={2} label={"Вопрос " + (index + 1)} value={item.question} limit={240}
            change={(value) => v.updateFaqItem(item.id, "question", value)}/>
          <Note label="Ответ" value={item.answer} limit={1000} change={(value) => v.updateFaqItem(item.id, "answer", value)}/>
          {isDressQuestion(item.question) && <TextPicker field="dressAnswer" value={item.answer}
            change={text => v.updateFaqItem(item.id, "answer", text)}/>}
          <button type="button" className={s.remove} onClick={() => v.removeFaqItem(item.id)}><Trash2 size={14}/>Удалить вопрос</button>
        </div>)}
        <button type="button" className={s.add} onClick={(event) => {
          v.addFaqItem();
          selectNewEntry(event.currentTarget, "textarea");
        }} disabled={v.faqItems.length >= 12}>
          <Plus size={16}/> Добавить свой вопрос
        </button>
      </>;
    case "RSVP":
      return <Route click={() => go("guests", "RSVP")} icon={<UsersRound size={17}/>}>Настроить анкету гостей</Route>;
  }
}

export function ChapterFields({ block, go }: Pick<View, "go"> & Target) {
  const v = useWeddingStore();
  if (block === "FOOTER") return <>
    <ChapterHeading code="FOOTER"/>
    {v.currentTheme === "EDITORIAL" && (v.photoComposer?.edition === "FLASH" || (v.photoComposer?.edition === "SEA" && v.photoComposer.seaEdition === "PIER")) && <Photos v={v} footer/>}
  </>;
  return block === "HERO" ? <WeddingFields v={v}/> : <BlockForm code={block} state={v} go={go}/>;
}

export function ContentEditor({ go, focus, preview, editTarget, previewSections }: EditorProps) {
  const v = useWeddingStore();
  const panel = useRef<HTMLDivElement>(null);
  const prefix = useId();
  const [moved, setMoved] = useState("");
  const order = designOrder(v);
  const preset = designPreset(v.currentTheme === "EDITORIAL" ? v.photoComposer?.edition : undefined);
  const rows: (ContentBlockCode | "FOOTER")[] = v.currentTheme === "EDITORIAL" && v.photoComposer?.edition
    ? [...order, "FOOTER"] : order;
  const movable = order.filter(code => !preset.pinned.includes(code));
  const drag = useSectionDrag(movable, move);
  const { dragged, over } = drag;
  const tappedRow = useRef<{ node: HTMLElement; top: number } | null>(null);

  // A fresh object from the preview is a new request, even for the same
  // chapter. Subsequent local changes take precedence until the next request.
  const [local, setLocal] = useState<{ source?: Target; block: Selection }>({ block: null });
  const family = isBook(v);
  const selected = editTarget && editTarget !== local.source ? editTarget.block : local.block;
  const titles = family ? {...blockTitles, ...book.chapters} : v.currentTheme === "EDITORIAL" && v.photoComposer?.edition && !separateCalendar(v)
    ? {...blockTitles, COUNTDOWN: "Календарь и таймер"} : blockTitles;
  const [moveOptions, setMoveOptions] = useState<ContentBlockCode>();

  useLayoutEffect(() => {
    const root = panel.current;
    if (!root) return;
    const tapped = tappedRow.current;
    tappedRow.current = null;
    // Keep the clicked row in place if opening it collapses a larger form above.
    if (tapped?.node.isConnected) {
      const area = root.closest<HTMLElement>('[data-studio-page="content"]');
      if (area) {
        const port = studioScrollPort(area);
        port.move(port.position + tapped.node.getBoundingClientRect().top - tapped.top);
      }
      return;
    }
    if (!editTarget || editTarget === local.source || !selected) return;
    if (selected === "HERO") {
      root.querySelector<HTMLInputElement>('[name="partnerOneName"]')?.focus({ preventScroll: true });
      reveal(root);
      return;
    }
    const node = root.querySelector<HTMLElement>('[data-studio-block="' + selected + '"]');
    if (!node) return;
    if (!node.contains(document.activeElement)) {
      node.querySelector<HTMLElement>("button[aria-expanded]")?.focus({ preventScroll: true });
    }
    reveal(node);
  }, [selected, editTarget, local]);

  function select(block: Selection, button?: HTMLElement) {
    if (block && previewSections?.includes(block)) focus(block);
    const row = button?.closest<HTMLElement>("[data-studio-block]")?.firstElementChild;
    tappedRow.current = row instanceof HTMLElement ? { node: row, top: row.getBoundingClientRect().top } : null;
    setMoveOptions(undefined);
    setLocal({ source: editTarget, block });
  }
  function move(code: ContentBlockCode, destination: ContentBlockCode, restoreFocus = false) {
    v.reorderBlocks(code, destination);
    const order = designOrder(useWeddingStore.getState());
    setMoved(titles[code] + ": позиция " + (order.indexOf(code) + 1) + " из " + order.length);
    if (previewSections?.includes(code)) focus(code);
    setMoveOptions(undefined);
    // Keep the new position visible when the mobile action bar returns after a drag.
    requestAnimationFrame(() => {
      const grip = panel.current?.querySelector<HTMLButtonElement>('[data-block-drag="' + code + '"]');
      if (restoreFocus) grip?.focus({ preventScroll: true });
      if (grip) reveal(grip, "nearest");
    });
  }
  function step(code: ContentBlockCode, direction: -1 | 1) {
    const target = moveBlock(movable, code, direction, () => true);
    if (target) move(code, target, true);
  }

  return <div className={c.content} ref={panel}>
    <section className={c.wedding} aria-label="Имена и дата">
      <h1 className={s.heading}>Имена и <em>дата</em></h1>
      <WeddingFields v={v} focus={focus}/>
    </section>
    <section className={c.sections} data-section-list="">
      <h2 tabIndex={-1} className={c.toolbar}>{family ? "Главы книги" : "Разделы"}</h2>
      <span className={s.visuallyHidden} role="status">{moved}</span>
      <div className={`${s.list} ${c.list}`}>
        {rows.map(code => {
          const footer = code === "FOOTER";
          const index = footer ? -1 : movable.indexOf(code);
          const active = blockEnabled(v, code);
          const title = footer ? "Финальная фраза" : titles[code];
          const shown = code === selected;
          const note = footer
            ? !active ? "Скрыта от гостей" : previewSections?.includes("POST_WEDDING") ? "Скрыта после свадьбы" : null
            : sectionNote(v, code, previewSections);
          const id = prefix + code;
          const options = moveOptions === code;
          const edge = dragged && over === code
            ? order.indexOf(dragged) < order.indexOf(over) ? "after" : "before"
            : undefined;
          return (
            <div className={s.block} key={code} data-studio-block={code} data-open={shown}
              data-visibility={!active ? "hidden" : note ? "pending" : "shown"}
              data-movable={index < 0 ? undefined : ""} data-drop-edge={edge}
              data-dragging={dragged === code || undefined}>
              <div className={`${s.row} ${c.summary}`}>
                {footer || index < 0 ? <span className={c.drag} title={footer ? "Закреплено в конце" : "Закреплено под обложкой"} style={{cursor:"default"}}><LockKeyhole size={15}/></span> :
                <button type="button" className={c.drag} data-block-drag={code}
                  aria-label={"Переместить раздел «" + title + "»"} aria-pressed={options}
                  aria-keyshortcuts="ArrowUp ArrowDown" title="Перетащите или нажмите для перемещения"
                  onPointerDown={(event) => drag.begin(event, code)}
                  onPointerMove={drag.track} onPointerUp={drag.finish}
                  onPointerCancel={drag.stop} onLostPointerCapture={drag.stop}
                  onClick={event => {
                    if (event.detail && drag.didDrag()) return;
                    setMoveOptions(options ? undefined : code);
                  }}
                  onKeyDown={event => {
                    if (event.key === "Escape") setMoveOptions(undefined);
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                    event.preventDefault();
                    step(code, event.key === "ArrowUp" ? -1 : 1);
                  }}>
                  <GripVertical size={20} aria-hidden/>
                </button>}
                <button type="button" className={s.rowText} aria-expanded={shown} aria-label={title}
                  aria-controls={shown ? id : undefined} aria-describedby={id + "-summary"}
                  onClick={(event) => select(shown ? null : code, event.currentTarget)}>
                  <span className={c.rowLabel}>{title}
                    <small id={id + "-summary"}>
                      {!note && code === "DRESS_CODE" && <span className={c.colors} aria-hidden="true">
                        {v.colorPalette.map((color, index) => <i key={index} style={{ backgroundColor: color }}/>)}
                      </span>}
                      {note || (!shown && code !== "CALENDAR" && code !== "COUNTDOWN" && v.blockHeadings?.[code]?.trim()) || (footer ? "В конце приглашения" : sectionSummary(v, code))}
                    </small>
                  </span>
                  <ChevronDown size={16}/>
                </button>
                <Switch label={title} enabled={active} code={code}
                  change={(button) => {
                    if (isModule(code)) v.toggleModule(code);
                    else v.toggleExtraBlock(code);
                    if (!active && !shown) select(code, button);
                  }}/>
              </div>
              {!footer && options && !dragged && <div className={c.moveOptions}>
                <button type="button" disabled={index === 0} onClick={() => step(code, -1)}>
                  <ArrowUp size={16}/> Выше
                </button>
                <button type="button" disabled={index === movable.length - 1} onClick={() => step(code, 1)}>
                  <ArrowDown size={16}/> Ниже
                </button>
              </div>}
              {shown && <div className={`${s.inset} ${c.form}`} id={id}>
                {!active && <p className={c.note}>Включите раздел, когда будете готовы показать его гостям.</p>}
                {footer ? <ChapterFields block="FOOTER" go={go}/> : <BlockForm code={code} state={v} go={go}/>}
                {!note && <button className={c.preview} data-block-preview={code} type="button"
                  onClick={() => preview(code)}><Eye size={16}/> В приглашении</button>}
              </div>}
            </div>
          );
        })}
      </div>
    </section>

    <div className={c.after}>
      <Route click={() => go("after")} icon={<Heart size={17}/>}>После свадьбы</Route>
    </div>

  </div>;
}
