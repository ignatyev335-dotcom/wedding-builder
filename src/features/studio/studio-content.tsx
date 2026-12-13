"use client";

import {
  ArrowDown, ArrowRight, ArrowUp, Check, ChevronDown, ChevronRight, Clock,
  Heart, ImagePlus, ListFilter, MapPin, PencilLine, Plus, Trash2, UsersRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import type {
  ContentBlockCode, CountdownStyleCode, LanguageCode, RsvpQuestionKey,
} from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { InvitationCover, isCoverTheme } from "@/features/constructor/ui/theme/invitation-cover";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { editorialThemes, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import {
  blockEnabled, blockTitles, isModule, moveBlock, retimeCeremony,
  type StudioBlock, type StudioTab,
} from "./sections";
import s from "./studio.module.css";

type View = { go: (tab: StudioTab, section?: ContentBlockCode | "HERO") => void; focus: (block: StudioBlock | "HERO") => void };
type Store = ReturnType<typeof useWeddingStore.getState>;

function Line({ label, value, change, limit, type = "text", name, placeholder, onFocus }: {
  label: string; value: string; change: (value: string) => void; limit?: number; type?: string;
  name?: string; placeholder?: string; onFocus?: () => void;
}) {
  return <label className={s.field}>
    <span>{label}</span>
    <input type={type} name={name} value={value} maxLength={limit} placeholder={placeholder}
      onFocus={onFocus} onChange={(event) => change(event.currentTarget.value)}/>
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

function Place({ state, focus }: { state: Store; focus: View["focus"] }) {
  return <>
    <Line label="Название площадки" value={state.venueName} name="venueName" limit={160}
      change={state.setVenueName} placeholder="Ресторан, усадьба или парк" onFocus={() => focus("MAP")}/>
    <Line label="Адрес" value={state.venueAddress} name="venueAddress" limit={300}
      placeholder="Город, улица, дом" onFocus={() => focus("MAP")}
      change={(venueAddress) => useWeddingStore.setState({ venueAddress, mapLatitude: null, mapLongitude: null })}/>
  </>;
}

const rsvpLabels: [RsvpQuestionKey, string][] = [
  ["plusOne", "Спутник"], ["food", "Меню и аллергии"], ["alcohol", "Напитки"],
  ["transport", "Трансфер"], ["music", "Заказ музыки"],
];

function BlockForm({ code, state: v, go, focus }: View & { code: StudioBlock; state: Store }) {
  switch (code) {
    case "WELCOME":
      return <>
        <Note label="Обращение к гостям" value={v.invitationText} change={v.setInvitationText} limit={1000}
          placeholder="Будем счастливы провести этот день вместе с вами."/>
        <Route click={() => go("details", "HERO")} icon={<PencilLine size={17}/>}>Выбрать готовый текст</Route>
      </>;
    case "GALLERY":
      return <>
        <p className={s.caption}>{v.galleryPhotos.length
          ? "Фотографий в галерее: " + v.galleryPhotos.length + " из 30."
          : "Галерея появится в приглашении после загрузки первой фотографии."}</p>
        <Route click={() => go("media")} icon={<ImagePlus size={18}/>}>Обложки и фотографии</Route>
      </>;
    case "MAP":
      return <>
        <Place state={v} focus={focus}/>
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
        {v.timelineEvents.map((event, index) => (
          <div className={s.event} key={event.id}>
            <Line type="time" label={"Время " + (index + 1)} value={event.time}
              change={(time) => v.updateTimelineEvent(event.id, "time", time)}/>
            <Line label={"Событие " + (index + 1)} value={event.title} limit={240}
              change={(title) => v.updateTimelineEvent(event.id, "title", title)}/>
            <button type="button" className={s.icon} aria-label={"Удалить событие " + (index + 1)}
              onClick={() => v.removeTimelineEvent(event.id)}><Trash2 size={16}/></button>
          </div>
        ))}
        <button type="button" className={s.add} disabled={v.timelineEvents.length >= 100} onClick={v.addTimelineEvent}>
          <Plus size={16}/> Добавить событие
        </button>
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
        <Line type="time" label="Время сбора" value={v.transferTime} change={v.setTransferTime}/>
        <Line label="Место сбора" value={v.transferMeetingPoint} change={v.setTransferMeetingPoint} limit={300}/>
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
        <button type="button" className={s.add} onClick={v.addFaqItem} disabled={v.faqItems.length >= 12}>
          <Plus size={16}/> Добавить вопрос
        </button>
      </>;
    case "RSVP":
      return <>
        {rsvpLabels.map(([key, title]) => <div className={s.pair} key={key}>
          <span>{title}</span>
          <Switch label={title} enabled={v.rsvpQuestionSettings[key]}
            change={() => v.setRsvpQuestionSetting(key, !v.rsvpQuestionSettings[key])}/>
        </div>)}
        <Route click={() => go("guests")} icon={<UsersRound size={17}/>}>Свои вопросы и ответы гостей</Route>
      </>;
  }
}

function Blocks({ go, focus }: View) {
  const v = useWeddingStore();
  const [open, setOpen] = useState<StudioBlock | null>(null);
  const [sort, setSort] = useState(false);
  const [moved, setMoved] = useState("");
  const enabled = (code: StudioBlock) => blockEnabled(v, code);
  const canSort = (code: StudioBlock): code is ContentBlockCode => code !== "WELCOME" && code !== "GALLERY";
  function move(code: ContentBlockCode, destination: ContentBlockCode) {
    v.reorderBlocks(code, destination);
    const order = useWeddingStore.getState().blockOrder;
    setMoved(blockTitles[code] + ": позиция " + (order.indexOf(code) + 1) + " из " + order.length);
    focus(code);
  }

  return <>
    <div className={s.headingRow}>
      <h2 className={s.heading}>Разделы</h2>
      <button type="button" className={s.textButton} aria-pressed={sort}
        onClick={() => { setSort(!sort); setOpen(null); }}>
        {sort ? <Check size={16}/> : <ListFilter size={16}/>} {sort ? "Готово" : "Порядок"}
      </button>
    </div>
    {sort && <p className={s.caption}>Меняйте порядок стрелками. Приветствие и галерея всегда идут сразу после обложки.</p>}
    <span className={s.visuallyHidden} role="status">{moved}</span>
    <div className={s.list}>
      {(["WELCOME", "GALLERY", ...v.blockOrder] as StudioBlock[]).map((code) => {
        const active = enabled(code);
        const title = blockTitles[code];
        const shown = !sort && code === open;
        const empty = code === "GALLERY" && !v.galleryPhotos.length || code === "FAQ" && !v.faqItems.length ||
          code === "COORDINATOR" && !v.coordinatorName.trim();
        return (
          <div className={s.block} key={code} data-studio-block={code} data-open={shown}>
            <div className={s.row}>
              {sort ? <span className={s.rowText}>{title}</span> :
                <button type="button" className={s.rowText} aria-expanded={shown}
                  onClick={() => { setOpen(shown ? null : code); if (!shown) focus(code); }}>
                  <ChevronDown size={16}/><span>{title}</span>
                  {active && empty && <small>Пусто</small>}
                </button>}
              {sort ? canSort(code) ? <div className={s.arrows}>
                {([-1, 1] as const).map((step) => {
                  const destination = moveBlock(v.blockOrder, code, step, enabled);
                  return <button key={step} type="button" className={s.icon} disabled={!destination}
                    data-block-move={step} aria-label={title + (step < 0 ? ": выше" : ": ниже")}
                    onClick={() => { if (destination) move(code, destination); }}>
                    {step < 0 ? <ArrowUp size={17}/> : <ArrowDown size={17}/>}
                  </button>;
                })}
              </div> : <small>В начале</small> : <Switch label={title} enabled={active} code={code}
                change={() => {
                  if (isModule(code)) v.toggleModule(code);
                  else v.toggleExtraBlock(code);
                  if (!active) {
                    focus(code);
                    if (empty) setOpen(code);
                  }
                }}/>}
            </div>
            {shown && <div className={s.inset}>
              {!active && <p className={s.caption}>Сейчас этот раздел скрыт от гостей. Правки сохранятся.</p>}
              <BlockForm code={code} state={v} go={go} focus={focus}/>
            </div>}
          </div>
        );
      })}
    </div>
  </>;
}

export function ContentEditor({ go, focus, preview }: View & { preview: () => void }) {
  const v = useWeddingStore();
  const theme = editorialThemes.find((item) => item.code === v.currentTheme);
  return <>
    <button type="button" className={s.mini} onClick={preview} aria-label="Открыть предпросмотр приглашения">
      <span className={s.swatch}>
        {isCoverTheme(v.currentTheme) ? <InvitationCover compact theme={v.currentTheme} language={v.language}
          partnerOneName={v.partnerOneName} partnerTwoName={v.partnerTwoName} weddingDate={v.weddingDate}
          {...coverSources(v, "mobile")} coverFont={v.coverFont} coverLayout={v.coverLayout}/> : <Heart size={28}/>}
      </span>
      <span className={s.miniText}>
        <strong>{[v.partnerOneName, v.partnerTwoName].filter(Boolean).join(" и ") || "Ваше приглашение"}</strong>
        <small>{v.designTheme?.name ?? theme?.name ?? "Мой дизайн"}</small>
      </span>
      <ChevronRight size={19}/>
    </button>
    {theme && isPhotoTheme(theme.code) && !hasCoverPhoto(v) && (
      <button type="button" className={s.coverAction} onClick={() => go("media")} data-cover-action>
        <ImagePlus size={20}/><span>Добавить фото на обложку
          <small>Для дизайна «{theme.name}» нужен ваш снимок.</small>
        </span><ChevronRight size={17}/>
      </button>
    )}
    <h1 className={s.heading}>Ваша свадьба</h1>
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
        <Line label="Начало" type="time" name="ceremonyTime" value={v.ceremonyTime}
          change={(ceremonyTime) => useWeddingStore.setState({
            ceremonyTime, timelineEvents: retimeCeremony(v.timelineEvents, v.ceremonyTime, ceremonyTime),
          })}/>
      </div>
      <Place state={v} focus={focus}/>
    </div>
    <Blocks go={go} focus={focus}/>
    <h2 className={s.heading}>Детали</h2>
    <div className={s.list}>
      <Route click={() => go("details")} icon={<PencilLine size={17}/>}>Тексты и все настройки разделов</Route>
      <Route click={() => go("guests")} icon={<UsersRound size={17}/>}>Список гостей и ответы</Route>
      <Route click={() => go("crew")} icon={<Clock size={17}/>}>План для команды</Route>
      <Route click={() => go("after")} icon={<Heart size={17}/>}>После свадьбы</Route>
    </div>
    <label className={s.field}>
      <span>Язык приглашения</span>
      <select value={v.language} onChange={(e) => v.setLanguage(e.target.value as LanguageCode)}>
        <option value="RU">Русский</option><option value="EN">English</option><option value="ZH">中文</option>
      </select>
    </label>
    <button type="button" className={s.next} onClick={() => go("design")}>Перейти к дизайну <ArrowRight size={18}/></button>
  </>;
}
