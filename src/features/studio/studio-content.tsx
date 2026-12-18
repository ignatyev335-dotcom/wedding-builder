"use client";

import {
  ArrowDown, ArrowRight, ArrowUp, Camera, ChevronDown, ChevronRight, Expand, Eye,
  GripVertical, Heart, ImagePlus, Pencil, Plus, Trash2, UsersRound, X,
} from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import type {
  ContentBlockCode,
} from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { WeddingDateField } from "@/features/constructor/ui/wedding-date-field";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { invitationDay } from "@/features/constructor/ui/theme/invitation-time";
import { editorialThemes, requiresCoverPhoto } from "@/features/onboarding/lib/editorial-themes";
import { designProof } from "./design-proof";
import {
  blockEnabled, blockTitles, isModule, moveBlock,
  type StudioBlock, type StudioTab,
} from "./sections";
import { Coordinates, CoordinatorTools, DressTools, Gifts, Photos, PlaceAddress, ReadyTexts } from "./studio-content-tools";
import { sectionNote, sectionSummary } from "./studio-content-state";
import { useSectionDrag } from "./use-section-drag";
import { book, isBook } from "@/invitations/russian-book/settings";
import { BookEditor } from "./book-editor";
import { defaultNoFlowersText, legacyNoFlowersText } from "./invitation-copy";
import s from "./studio.module.css";
import c from "./studio-content.module.css";

import { studioScrollPort } from "./studio-scroll-port";

type View = { go: (tab: StudioTab, section?: ContentBlockCode | "HERO") => void; focus: (block: StudioBlock | "HERO") => void };
type Store = ReturnType<typeof useWeddingStore.getState>;
type Target = { block: StudioBlock | "HERO" };
type EditorProps = View & {
  pickSection?: (target?: Target["block"]) => void;
  editCover?: (pickPhoto?: boolean) => void;
  preview: (block?: Target["block"]) => void;
  editTarget?: Target;
  previewSections?: readonly string[];
};
type Selection = Target["block"] | null;

const weekday = new Intl.DateTimeFormat("ru-RU", { weekday: "long", timeZone: "UTC" });

function CoverPrint({ v, preview, editCover, pickSection }: Pick<EditorProps, "preview" | "editCover" | "pickSection"> & { v: Store }) {
  const [enlarged, setEnlarged] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const draft = designProof(v, v.currentTheme, "draft");
  const sample = !draft.photo && !draft.postWedding && requiresCoverPhoto(v.currentTheme);
  const proof = sample ? designProof(v, v.currentTheme, "catalog") : draft;
  const theme = editorialThemes.find(item => item.code === v.currentTheme);
  const day = invitationDay(v.weddingDate);
  const title = v.currentTheme === "EDITORIAL" && !v.photoComposer ? "В кадре" : theme?.name;
  const example = sample && Boolean(proof.photo);
  return <div className={c.atelier} data-live-print={pickSection && !draft.postWedding ? "" : undefined}
    style={draft.photo && pickSection
      ? { "--print-image": `url(${JSON.stringify(draft.photo)})` } as CSSProperties : undefined}>
    <div className={c.caption}>
      <span>{day ? weekday.format(day) + " · " + day.getUTCFullYear() : "Приглашение"}</span>
      <h1>{day ? <time dateTime={v.weddingDate}>{day.toLocaleDateString("ru-RU", {
        day: "numeric", month: "long", timeZone: "UTC",
      })}</time> : "Ваша свадьба"}</h1>
      <small>{title}{example && " · Пример фото"}</small>
      {editCover && !draft.postWedding && <button type="button" onClick={() => editCover(example)}>
        <Camera size={16} aria-hidden/>{draft.photo ? "Изменить фото" : "Добавить фото"}
      </button>}
    </div>
    <button className={c.print} type="button" aria-label={example ? "Увеличить пример" : "Посмотреть обложку"}
      onClick={() => {
        if (!example) return preview("HERO");
        setEnlarged(true);
        dialog.current?.showModal();
      }}>
      <span aria-hidden="true">
        <InvitationCover compact mobileComposition={!!pickSection} {...proof}/>
      </span>
      {pickSection && !draft.postWedding && <span className={c.expand}><Expand size={17} aria-hidden/></span>}
    </button>
    {pickSection && <button type="button" className={c.pick} data-pick-section onClick={()=>pickSection()}>
      <Pencil size={16} aria-hidden/> Править вживую
    </button>}
    <dialog ref={dialog} className={c.proof} aria-label="Пример обложки" onClose={() => setEnlarged(false)}>
      <header>Пример обложки
        <button type="button" aria-label="Закрыть пример" onClick={() => dialog.current?.close()}><X size={20}/></button>
      </header>
      {enlarged && <InvitationCover compact {...proof}/>}
      <p>Фото для примера. Гости увидят только ваш снимок.</p>
      {editCover && <button className={s.next} type="button" onClick={() => {
        dialog.current?.close();
        editCover(true);
      }}><Camera size={17} aria-hidden/> Добавить своё фото</button>}
    </dialog>
  </div>;
}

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

function WeddingFields({ v, focus }: { v: Store; focus?: View["focus"] }) {
  return <div className={s.fields}>
    <div className={s.split}>
      <Line label="Имя жениха" name="partnerOneName" value={v.partnerOneName} change={(value) => v.setNames(value, v.partnerTwoName)}
        limit={60} placeholder="Михаил" onFocus={() => focus?.("HERO")}/>
      <Line label="Имя невесты" name="partnerTwoName" value={v.partnerTwoName} change={(value) => v.setNames(v.partnerOneName, value)}
        limit={60} placeholder="Анна" onFocus={() => focus?.("HERO")}/>
    </div>
    <label className={s.field}>
      <span>Дата свадьбы</span>
      <WeddingDateField value={v.weddingDate} onChange={v.setWeddingDate} onFocus={() => focus?.("HERO")}/>
    </label>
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
  label: string; enabled: boolean; change: (button: HTMLButtonElement) => void; code?: StudioBlock;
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

function BlockForm({ code, state: v, go }: Pick<View, "go"> & {
  code: StudioBlock; state: Store;
}) {
  switch (code) {
    case "WELCOME":
      return <>
        <Note label="Обращение к гостям" value={v.invitationText} change={v.setInvitationText} limit={1000}
          placeholder="Будем счастливы провести этот день вместе с вами."/>
        <ReadyTexts v={v}/>
      </>;
    case "GALLERY":
      return <Route click={() => go("media", "GALLERY")} icon={<ImagePlus size={18}/>}>
        {isBook(v) ? v.galleryPhotos.length ? "Изменить альбом" : "Добавить фото в альбом"
          : v.galleryPhotos.length ? "Редактировать Love Story" : "Добавить фото в Love Story"}
        <small>{v.galleryPhotos.length ? v.galleryPhotos.length + " из 30" : "Можно выбрать до 30 фото"}</small>
      </Route>;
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
    case "COUNTDOWN":
      return <>
        <Line label="Заголовок" value={v.countdownTitle} limit={160} change={v.setCountdownTitle}/>
      </>;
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
      return <DressTools v={v}/>;
    case "TRANSFER":
      return <>
        <p className={s.caption}>Время и место сбора можно указать позже.</p>
        <Line type="time" label="Время сбора" value={v.transferTime} change={v.setTransferTime}/>
        <Line label="Место сбора" value={v.transferMeetingPoint} change={v.setTransferMeetingPoint} limit={300}
          placeholder="Метро, площадь или отель"/>
        <Note label="Как добраться" value={v.transferDescription} change={v.setTransferDescription} limit={700}/>
      </>;
    case "WISHLIST":
      return <>
        <Note label="Пожелания" value={v.wishlistText} change={v.setWishlistText} limit={500}/>
        <div className={s.pair}><span>Попросить прийти без цветов</span>
          <Switch label="Попросить прийти без цветов" enabled={v.noFlowersEnabled} change={() => v.setNoFlowersEnabled(!v.noFlowersEnabled)}/>
        </div>
        {v.noFlowersEnabled && <>
          <Note label="Текст о цветах" value={v.noFlowersText} change={v.setNoFlowersText} limit={700}/>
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
  return block === "HERO" ? <WeddingFields v={v}/> : <BlockForm code={block} state={v} go={go}/>;
}

export function ContentEditor({ go, focus, preview, editCover, pickSection, editTarget, previewSections }: EditorProps) {
  const v = useWeddingStore();
  const panel = useRef<HTMLDivElement>(null);
  const prefix = useId();
  const [moved, setMoved] = useState("");
  const drag = useSectionDrag(v.blockOrder, move);
  const { dragged, over } = drag;
  const tappedRow = useRef<{ node: HTMLElement; top: number } | null>(null);

  // A fresh object from the preview is a new request, even for the same
  // chapter. Subsequent local changes take precedence until the next request.
  const [local, setLocal] = useState<{ source?: Target; block: Selection }>({ block: null });
  const family = isBook(v);
  const [contents, setContents] = useState(false);
  const target = editTarget && editTarget !== local.source ? editTarget.block : local.block;
  const selected = family ? target ?? (contents ? null : "HERO") : target;
  const titles = family ? book.chapters : blockTitles;
  const [moveOptions, setMoveOptions] = useState<ContentBlockCode>();

  useLayoutEffect(() => {
    const root = panel.current;
    if (!root) return;
    if (family) {
      const field = root.querySelector<HTMLElement>("[data-book-page] h2, [data-section-list] h2");
      if (field && editTarget && editTarget !== local.source) field.focus({preventScroll:true});
      if (selected) requestAnimationFrame(()=>{ if (root.isConnected) reveal(root); });
      return;
    }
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
    reveal(node.querySelector<HTMLElement>("button[aria-expanded]") ?? node, "nearest");
  }, [selected, editTarget, local, family]);

  function select(block: Selection, button?: HTMLElement) {
    if (family) {
      setContents(!block);
      if (block) focus(block);
      requestAnimationFrame(() => {
        if (panel.current) reveal(panel.current);
        panel.current?.querySelector<HTMLElement>("[data-book-page] h2, [data-section-list] h2")?.focus({preventScroll:true});
      });
    }
    const row = button?.closest<HTMLElement>("[data-studio-block]")?.firstElementChild;
    tappedRow.current = row instanceof HTMLElement ? { node: row, top: row.getBoundingClientRect().top } : null;
    setMoveOptions(undefined);
    setLocal({ source: editTarget, block });
  }
  function move(code: ContentBlockCode, destination: ContentBlockCode) {
    v.reorderBlocks(code, destination);
    const order = useWeddingStore.getState().blockOrder;
    setMoved(titles[code] + ": позиция " + (order.indexOf(code) + 1) + " из " + order.length);
    if (previewSections?.includes(code)) focus(code);
    setMoveOptions(undefined);
  }
  function step(code: ContentBlockCode, direction: -1 | 1) {
    const target = moveBlock(v.blockOrder, code, direction, () => true);
    if (!target) return;
    move(code, target);
    requestAnimationFrame(() => {
      const grip = panel.current?.querySelector<HTMLButtonElement>('[data-block-drag="' + code + '"]');
      grip?.focus({ preventScroll: true });
      if (grip) reveal(grip, "nearest");
    });
  }

  if (family && selected) {
    const code = selected === "HERO" ? null : selected;
    const photo = Boolean(v.heroImageMobile || v.heroImageDesktop || v.coverPhoto);
    return <div className={c.content} ref={panel}>
      <BookEditor page={selected} name={[v.partnerOneName,v.partnerTwoName]} date={v.weddingDate} photo={photo}
        change={select} portrait={editCover} read={()=>preview(selected)} pick={pickSection && (()=>pickSection(selected))}
        finish={()=>go("guests")} note={code && sectionNote(v,code,previewSections)}
        toggle={code && <Switch label={titles[code]} code={code} enabled={blockEnabled(v,code)}
          change={()=>isModule(code) ? v.toggleModule(code) : v.toggleExtraBlock(code)}/>}>
        {code ? <BlockForm code={code} state={v} go={go}/> : <WeddingFields v={v} focus={focus}/>}
      </BookEditor>
    </div>;
  }
  return <div className={c.content} ref={panel}>
    {family ? <button className={s.link} type="button" onClick={()=>select("HERO")}>
      <Camera size={17}/> Имена, дата и портрет <ChevronRight size={17}/>
    </button> : <section className={c.details} aria-label="Ваша свадьба">
      <CoverPrint v={v} preview={preview} editCover={editCover} pickSection={pickSection}/>
      <WeddingFields v={v} focus={focus}/>
    </section>}

    <section className={c.sections} data-section-list="">
      <h2 tabIndex={-1} className={c.toolbar}>{family ? "Главы книги" : "Разделы"}</h2>
      <span className={s.visuallyHidden} role="status">{moved}</span>
      <div className={s.list}>
        {v.blockOrder.map((code, index) => {
          const active = blockEnabled(v, code);
          const title = titles[code];
          const shown = code === selected;
          const note = sectionNote(v, code, previewSections);
          const id = prefix + code;
          const options = moveOptions === code;
          const edge = dragged && over === code
            ? v.blockOrder.indexOf(dragged) < v.blockOrder.indexOf(over) ? "after" : "before"
            : undefined;
          return (
            <div className={s.block} key={code} data-studio-block={code} data-open={shown}
              data-visibility={!active ? "hidden" : note ? "pending" : "shown"}
              data-movable="" data-drop-edge={edge}
              data-dragging={dragged === code || undefined}>
              <div className={s.row}>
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
                </button>
                <button type="button" className={s.rowText} aria-expanded={shown} aria-label={title}
                  aria-controls={shown ? id : undefined} aria-describedby={id + "-summary"}
                  onClick={(event) => select(shown ? null : code, event.currentTarget)}>
                  <span className={c.rowLabel}>{title}
                    <small id={id + "-summary"}>
                      {!note && code === "DRESS_CODE" && <span className={c.colors} aria-hidden="true">
                        {v.colorPalette.map((color, index) => <i key={index} style={{ backgroundColor: color }}/>)}
                      </span>}
                      {note || sectionSummary(v, code)}
                    </small>
                  </span>
                  <ChevronDown size={16}/>
                </button>
                <Switch label={title} enabled={active} code={code}
                  change={(button) => {
                    if (isModule(code)) v.toggleModule(code);
                    else v.toggleExtraBlock(code);
                    if (!family && !active && !shown) select(code, button);
                  }}/>
              </div>
              {options && !dragged && <div className={c.moveOptions}>
                <button type="button" disabled={index === 0} onClick={() => step(code, -1)}>
                  <ArrowUp size={16}/> Выше
                </button>
                <button type="button" disabled={index === v.blockOrder.length - 1} onClick={() => step(code, 1)}>
                  <ArrowDown size={16}/> Ниже
                </button>
              </div>}
              {shown && <div className={s.inset} id={id}>
                {!active && <p className={c.note}>Включите раздел, когда будете готовы показать его гостям.</p>}
                <BlockForm code={code} state={v} go={go}/>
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
    <button type="button" className={s.next} onClick={() => go("design")}>Перейти к дизайну <ArrowRight size={18}/></button>
  </div>;
}
