"use client";

import { Check, ChevronDown, ChevronRight, RotateCcw, ScanFace } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import type { CalendarStyleCode, CountdownStyleCode, CoverLayoutCode, FontCode } from "@/entities/wedding/model";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { monthGrid, weekStrip } from "@/features/constructor/ui/theme/guest-flow";
import { afterWedding, invitationDay } from "@/features/constructor/ui/theme/invitation-time";
import { isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import s from "./style-mixer.module.css";

const fonts = {
  AUTO: "По шаблону", CORMORANT: "Cormorant", ORANIENBAUM: "Oranienbaum", PLAYFAIR: "Playfair",
  MARCK: "Marck Script", CAVEAT: "Caveat", BAD_SCRIPT: "Bad Script", MONTSERRAT: "Montserrat",
} satisfies Record<FontCode | "AUTO", string>;
const layouts = {
  AUTO: "Авто", TOP: "Сверху", BOTTOM: "Снизу", LEFT: "Слева", RIGHT: "Справа", BELOW: "Вне фото",
} satisfies Record<CoverLayoutCode, string>;
const calendars = {
  AUTO: "По шаблону", MONTH: "Месяц", DATE: "Крупная дата", STRIP: "Неделя",
} satisfies Record<CalendarStyleCode, string>;
const timers = {
  AUTO: "По шаблону", MINIMAL: "Минимализм", TILES: "Карточки", FLIP: "Табло",
} satisfies Record<CountdownStyleCode, string>;

type Props = {
  focus?: (block: "HERO" | "WELCOME" | "COUNTDOWN") => void;
  openMedia?: () => void;
};

function Picker<Code extends string>({ name, title, labels, value, change, sample, exclude, children }: {
  name: "coverFont" | "coverLayout" | "calendarStyle" | "timerStyle";
  title: string;
  labels: Record<Code, string>;
  value: Code | null;
  change: (choice: Code) => void;
  sample: (choice: Code) => ReactNode;
  exclude?: Code;
  children?: ReactNode;
}) {
  const id = useId();
  const choices = (Object.keys(labels) as Code[]).filter((code) => code !== exclude);
  return <details className={s.picker} data-mixer={name}>
    <summary className={s.row}>
      <span>{title}</span>
      <span className={s.current} data-custom={value !== null && value !== "AUTO"}>
        {value === null ? "Исходное" : labels[value]}
      </span>
      <ChevronDown size={16} aria-hidden="true"/>
    </summary>
    <div className={s.choices} role="radiogroup" aria-label={title}>
      {choices.map((code) => (
        <label key={code} className={s.option} data-option={code}>
          <input type="radio" name={id} value={code} checked={value === code} onChange={() => change(code)}/>
          <span className={s.card}>
            <span className={s.sample} aria-hidden="true">{sample(code)}</span>
            <span>{labels[code]}</span>
            <Check className={s.tick} size={15} strokeWidth={2.6} aria-hidden="true"/>
          </span>
        </label>
      ))}
    </div>
    {children}
  </details>;
}

function LayoutSample({ layout, photo }: { layout: CoverLayoutCode; photo: boolean }) {
  if (layout === "AUTO") return photo ? <ScanFace size={25} strokeWidth={1.4}/> : <RotateCcw size={21}/>;
  return <span className={s.layout} data-layout={layout}>
    {photo && <svg viewBox="0 0 58 42" preserveAspectRatio="none" fill="currentColor">
      <circle cx="40" cy="12" r="5"/>
      <path d="M0 29 18 13 32 27 43 20 58 31V42H0Z"/>
    </svg>}
    <span/>
  </span>;
}

function CalendarSample({ style, date }: { style: CalendarStyleCode; date: Date }) {
  const day = date.getUTCDate();
  if (style === "AUTO") return <RotateCcw size={21}/>;
  if (style === "DATE") return <span className={s.date}>
    {date.toLocaleDateString("ru-RU", { month: "long", timeZone: "UTC" })}<b>{day}</b>
  </span>;
  if (style === "STRIP") return <span className={s.week}>
    {weekStrip(date).map((item) => <span key={item.getTime()} data-active={item.getUTCDate() === day}>
      {item.getUTCDate()}
    </span>)}
  </span>;
  return <span className={s.month}>
    {monthGrid(date).map((item, index) => <span key={index} data-active={item === day} data-empty={!item}/>)}
  </span>;
}

function TimerSample({ style }: { style: CountdownStyleCode }) {
  return style === "AUTO" ? <RotateCcw size={21}/> : (
    <span className={s.timer} data-timer={style}>
      {["12", "08", "30", "05"].map((unit) => <span key={unit}>{unit}</span>)}
    </span>
  );
}

// Keep even very long or compound names inside the small type specimens.
function specimen(first: string, second: string) {
  const names = [first.trim(), second.trim()].filter(Boolean);
  return names.find((name) => [...name].length <= 8) || names.map((name) => [...name][0]).join(" & ") || "Любовь";
}

export function StyleMixer({ focus, openMedia }: Props) {
  const v = useWeddingStore();
  const [now] = useState(() => Date.now());
  const photo = isPhotoTheme(v.currentTheme);
  // Old portraits keep their original overlay until the owner explicitly picks a safe layout.
  const layout = !photo && v.coverLayout === "BELOW" ? "AUTO" :
    v.coverLayout ?? (photo && hasCoverPhoto(v) ? null : "AUTO");
  const date = invitationDay(v.weddingDate);
  const after = v.postWeddingMode || (v.postWeddingAutoEnabled && afterWedding(v.weddingDate, now));
  const calendarVisible = date && !after && v.platformContent.greetingEnabled && !v.hiddenBlocks?.includes("WELCOME");
  const timerVisible = !after && v.moduleVisibility.COUNTDOWN;
  const name = specimen(v.partnerOneName, v.partnerTwoName);
  const faceNote = <>Отметьте лица в разделе <span>«Обложка и галерея»</span>, чтобы текст их не перекрывал.</>;

  return <section className={s.mixer} aria-label="Детали стиля">
    <Picker name="coverFont" title="Шрифт имён" labels={fonts} value={v.coverFont ?? "AUTO"}
      change={(value) => { v.setCoverFont(value === "AUTO" ? null : value); focus?.("HERO"); }}
      sample={(font) => font === "AUTO" ? <RotateCcw size={21}/> :
        <span className={s.specimen} dir="auto" style={getCoverFontStyle(font)}>{name}</span>}/>
    <Picker name="coverLayout" title="Текст на обложке" labels={layouts} value={layout}
      exclude={photo ? undefined : "BELOW"}
      change={(layout) => { v.setCoverLayout(layout); focus?.("HERO"); }}
      sample={(layout) => <LayoutSample layout={layout} photo={photo}/>}>
      {photo && (openMedia
        ? <button className={s.media} type="button" onClick={openMedia}>
            <span>{faceNote}</span><ChevronRight size={17} aria-hidden="true"/>
          </button>
        : <p className={s.note}>{faceNote}</p>)}
    </Picker>
    <Picker name="calendarStyle" title="Календарь" labels={calendars} value={v.calendarStyle ?? "AUTO"}
      change={(style) => { v.setCalendarStyle(style); if (calendarVisible) focus?.("WELCOME"); }}
      sample={(style) => <CalendarSample style={style} date={date ?? new Date("2028-07-14T12:00:00Z")}/>}>
      {!calendarVisible && <p className={s.note}>{after ? "После свадьбы календарь скрыт." :
        !date ? "Для календаря укажите дату свадьбы в разделе «Содержание»." :
        "Календарь появится, когда вы включите блок «Приглашение» в разделе «Содержание»."}</p>}
    </Picker>
    <Picker name="timerStyle" title="Обратный отсчёт" labels={timers} value={v.timerStyle ?? v.countdownStyle}
      change={(style) => { v.setTimerStyle(style); if (timerVisible) focus?.("COUNTDOWN"); }}
      sample={(style) => <TimerSample style={style}/>}>
      {!timerVisible && <p className={s.note}>{after ? "После свадьбы таймер скрыт." :
        "Включите «Обратный отсчёт» в разделе «Содержание», чтобы видеть таймер."}</p>}
    </Picker>
  </section>;
}
