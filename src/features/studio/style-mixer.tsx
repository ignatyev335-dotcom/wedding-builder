"use client";

import { CalendarDays, Check, ChevronDown, ChevronRight, Eye, LayoutTemplate, RotateCcw, ScanFace, Timer, Type } from "lucide-react";
import { memo, useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { tieredDesignPolicy, type CalendarStyleCode, type CountdownStyleCode, type CoverLayoutCode, type FontCode } from "@/entities/wedding/model";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { isAuthorDesign, isUniversalDesign, universalCalendar, universalTimer } from "@/features/constructor/lib/design-editions";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import { calendarLabels as calendars, timerLabels as timers, legacyCalendars, legacyTimers,
  universalCalendars, universalTimers } from "@/features/constructor/lib/chronology-collections";
import { photoPalettes } from "@/features/constructor/lib/photo-composer";
import { ChronologyRail } from "./chronology-rail";
import chronology from "./chronology-rail.module.css";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { resolveCalendarStyle, resolveCountdownStyle } from "@/features/constructor/ui/theme/guest-flow";
import { CountdownArt } from "@/features/constructor/ui/theme/countdown-art";
import { WeddingDateCard } from "@/features/constructor/ui/theme/guest-experience";
import { afterWedding, invitationDay } from "@/features/constructor/ui/theme/invitation-time";
import { isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { designProof } from "./design-proof";
import s from "./style-mixer.module.css";

// These decorative proofs do not change on selection, autosave or rail paging.
const CalendarProof = memo(WeddingDateCard);
const TimerProof = memo(CountdownArt);
const exampleTime = [28, 8, 30, 5] as const;
const exampleDate = new Date("2028-07-14T12:00:00Z");

const fonts = {
  AUTO: "По шаблону", CORMORANT: "Cormorant", ORANIENBAUM: "Oranienbaum", PLAYFAIR: "Playfair",
  MARCK: "Marck Script", CAVEAT: "Caveat", BAD_SCRIPT: "Bad Script", MONTSERRAT: "Montserrat",
} satisfies Record<FontCode | "AUTO", string>;
const layouts = {
  AUTO: "Авто", TOP: "Сверху", BOTTOM: "Снизу", LEFT: "Слева", RIGHT: "Справа", BELOW: "Вне фото",
} satisfies Record<CoverLayoutCode, string>;
const fields = {
  coverFont: { icon: Type, block: "HERO" },
  coverLayout: { icon: LayoutTemplate, block: "HERO" },
  calendarStyle: { icon: CalendarDays, block: "WELCOME" },
  timerStyle: { icon: Timer, block: "COUNTDOWN" },
} as const;
const previewLabels = {
  HERO: "Посмотреть обложку",
  WELCOME: "Посмотреть календарь",
  COUNTDOWN: "Посмотреть отсчёт",
};

type Props = {
  area: "cover" | "date";
  focus?: (block: keyof typeof previewLabels) => void;
  preview?: (block: keyof typeof previewLabels) => void;
  openMedia?: () => void;
  openContent?: () => void;
};

function PreviewAction({ block, preview }: Pick<Props, "preview"> & { block: keyof typeof previewLabels }) {
  if (!preview) return null;
  return <button type="button" className={s.action} data-style-preview={block} onClick={() => preview(block)}>
    <Eye size={16} aria-hidden="true"/>{previewLabels[block]}
  </button>;
}

function Picker<Code extends string>({
  name, title, labels, value, change, sample, exclude, choices: explicitChoices, children, focus, preview, visible = true, current, initiallyOpen,
}: Pick<Props, "focus" | "preview"> & {
  name: keyof typeof fields;
  initiallyOpen?: boolean;
  visible?: boolean;
  current?: string;
  title: string;
  labels: Record<Code, string>;
  value: Code | null;
  change: (choice: Code) => void;
  sample: (choice: Code) => ReactNode;
  exclude?: Code;
  choices?: readonly Code[];
  children?: ReactNode;
}) {
  const id = useId();
  const choices = (explicitChoices ?? Object.keys(labels) as Code[]).filter((code) => code !== exclude);
  const { icon: Icon, block } = fields[name];
  // Independent disclosures: opening a second setting must not collapse the first
  // or move the tapped row. Only the invitation preview follows a selection.
  return <details className={s.picker} data-mixer={name} open={initiallyOpen}>
    <summary className={s.row} onClick={(event) => {
      if (visible && !event.currentTarget.parentElement?.hasAttribute("open")) focus?.(block);
    }}>
      <Icon size={18} aria-hidden="true"/>
      <span className={s.label}>{title}
        <span className={s.current}>{visible ? current ?? (value === null ? "Исходное" : labels[value]) : "Скрыт"}</span>
      </span>
      <ChevronDown size={16} aria-hidden="true"/>
    </summary>
    <div className={s.body}>
      {!visible && children}
      <div className={s.choices} role="radiogroup" aria-label={title}>
        {choices.map((code) => (
          <label key={code} className={s.option} data-option={code}>
            <input type="radio" name={id} value={code} checked={value === code} onChange={() => {
              change(code);
              if (visible) focus?.(block);
            }}/>
            <span className={s.card}>
              <span className={s.sample} aria-hidden="true">{sample(code)}</span>
              <span>{labels[code]}</span>
              <Check className={s.tick} size={15} strokeWidth={2.6} aria-hidden="true"/>
            </span>
          </label>
        ))}
      </div>
      {visible && children}
      {visible && <PreviewAction block={block} preview={preview}/>}
    </div>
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

// Keep even very long or compound names inside the small type specimens.
function specimen(first: string, second: string) {
  const names = [first.trim(), second.trim()].filter(Boolean);
  return names.find((name) => [...name].length <= 8) || names.map((name) => [...name][0]).join(" & ") || "Любовь";
}

export function StyleMixer({ area, focus, preview, openMedia, openContent }: Props) {
  return area === "cover"
    ? <CoverStyles focus={focus} preview={preview} openMedia={openMedia}/>
    : <DateStyles focus={focus} preview={preview} openContent={openContent}/>;
}

function CoverStyles({ focus, preview, openMedia }: Pick<Props, "focus" | "preview" | "openMedia">) {
  const v = useWeddingStore();
  const [now] = useState(() => Date.now());
  if (v.designPolicy === tieredDesignPolicy) return null;
  const composer = v.currentTheme === "EDITORIAL" ? v.photoComposer : undefined;
  if (composer?.textMode === "HIDDEN") return null;
  const photo = isPhotoTheme(v.currentTheme);
  // Old portraits keep their original overlay until the owner explicitly picks a safe layout.
  const layout = !photo && v.coverLayout === "BELOW" ? "AUTO" :
    v.coverLayout ?? (photo && hasCoverPhoto(v) ? null : "AUTO");
  const name = specimen(v.partnerOneName, v.partnerTwoName);
  const proof = designProof(v, v.currentTheme, "draft", "mobile", now);
  const faceNote = proof.photo
    ? <><span>Отметить лица</span>, чтобы надпись их не закрыла</>
    : <><span>Загрузить снимок</span> и примерить надпись на нём</>;

  return <section className={s.mixer} aria-label="Надпись на обложке">
    <Picker initiallyOpen focus={focus} name="coverFont"
      title={composer ? "Шрифт надписи" : "Шрифт имён"} labels={fonts} value={v.coverFont ?? "AUTO"}
      change={(value) => v.setCoverFont(value === "AUTO" ? null : value)}
      sample={(font) => font === "AUTO" ? <RotateCcw size={21}/> :
        <span className={s.specimen} dir="auto" style={getCoverFontStyle(font)}>{name}</span>}/>
    {!composer && <Picker focus={focus} name="coverLayout" title="Текст на обложке" labels={layouts} value={layout}
      exclude={photo ? undefined : "BELOW"}
      change={v.setCoverLayout}
      sample={(placement) => proof.photo || !photo
        ? <span className={s.proof}><InvitationCover compact {...proof} coverLayout={placement}/></span>
        : <LayoutSample layout={placement} photo={photo}/>}>
      {photo && (!proof.postWedding || !v.postWeddingHeroImage) && (openMedia
        ? <button className={s.media} type="button" onClick={openMedia}>
            <span>{faceNote}</span><ChevronRight size={17} aria-hidden="true"/>
          </button>
        : <p className={s.note}>{faceNote}</p>)}
    </Picker>}
    <PreviewAction block="HERO" preview={preview}/>
  </section>;
}

function DateStyles({ focus, preview, openContent }: Pick<Props, "focus" | "preview" | "openContent">) {
  const v = useWeddingStore();
  const [now] = useState(() => Date.now());
  const date = useMemo(() => invitationDay(v.weddingDate), [v.weddingDate]);
  if (isAuthorDesign(v.currentTheme, v.designPolicy)) return null;
  const universal = isUniversalDesign(v.currentTheme, v.designPolicy);
  const calendar = universal ? universalCalendar(v.calendarStyle) : v.calendarStyle ?? "AUTO";
  const timer = universal ? universalTimer(v.timerStyle) : v.timerStyle ?? v.countdownStyle;
  const after = v.postWeddingMode || (v.postWeddingAutoEnabled && afterWedding(v.weddingDate, now));
  const calendarVisible = Boolean(date) && !after && v.platformContent.greetingEnabled && !v.hiddenBlocks?.includes("WELCOME");
  const timerVisible = !after && v.moduleVisibility.COUNTDOWN;
  const sampleDate = date ?? exampleDate;
  const calendarAuto = resolveCalendarStyle(v.currentTheme);
  const timerAuto = resolveCountdownStyle(v.currentTheme, "AUTO");

  const calendarControls = calendarVisible ? <PreviewAction block="WELCOME" preview={preview}/> :
    after ? <p className={s.note}>После свадьбы календарь скрыт.</p>
    : !date ? <button className={s.media} type="button" onClick={openContent}>Указать дату в разделе «Содержание» <ChevronRight size={17}/></button>
    : !v.platformContent.greetingEnabled ? <p className={s.note}>Календарь недоступен без блока «Приглашение».</p>
    : <button type="button" className={s.action} onClick={() => {
      v.toggleExtraBlock("WELCOME");
      focus?.("WELCOME");
    }}>Показать блок «Приглашение» с календарём</button>;
  const timerControls = timerVisible ? <PreviewAction block="COUNTDOWN" preview={preview}/> :
    after ? <p className={s.note}>После свадьбы таймер скрыт.</p>
    : <button type="button" className={s.action} onClick={() => {
      v.toggleModule("COUNTDOWN");
      focus?.("COUNTDOWN");
    }}>Показать обратный отсчёт гостям</button>;

  function calendarSample(style: CalendarStyleCode) {
    return <span className={s.calendarSpecimen}>
      <CalendarProof date={sampleDate} time="" language={v.language} theme={v.currentTheme} calendarStyle={style} compact/>
    </span>;
  }
  function timerSample(style: CountdownStyleCode) {
    return <span className={s.timerSpecimen}>
      <TimerProof style={style === "AUTO" ? timerAuto : style} values={exampleTime} language={v.language} collection={universal} compact/>
    </span>;
  }

  if (universal) {
    const tone = photoPalettes[v.photoComposer?.palette ?? "IVORY"];
    const previewPalette = {
      "--chronology-paper":tone.surface,
      "--chronology-accent":tone.accent,
      "--chronology-ink":tone.ink,
    } as CSSProperties;
    return <div className={chronology.collection} data-chronology-collection data-chronology-finish="relief" style={previewPalette}>
      <ChronologyRail field="calendarStyle" title="Календарь" previous="Предыдущие календари" next="Следующие календари"
        choices={universalCalendars} labels={calendars} value={calendar} render={calendarSample}
        choose={(value)=>{v.setCalendarStyle(value); if(calendarVisible) focus?.("WELCOME");}} controls={calendarControls}/>
      <ChronologyRail field="timerStyle" title="Таймер" previous="Предыдущие таймеры" next="Следующие таймеры"
        choices={universalTimers} labels={timers} value={timer} render={timerSample}
        choose={(value)=>{v.setTimerStyle(value); if(timerVisible) focus?.("COUNTDOWN");}} controls={timerControls}/>
    </div>;
  }

  return <section className={s.mixer} aria-label="Календарь и обратный отсчёт">
    <Picker initiallyOpen focus={focus} preview={preview} name="calendarStyle" title="Календарь" labels={calendars}
      choices={legacyCalendars} value={calendar}
      visible={calendarVisible} current={calendars[resolveCalendarStyle(v.currentTheme, calendar)]}
      change={v.setCalendarStyle}
      sample={(style) => <>{calendarSample(style)}
        {style === "AUTO" && <span className={s.adaptive}><RotateCcw size={12}/><span>{calendars[calendarAuto]}</span></span>}
      </>}>
      {!calendarVisible && calendarControls}
    </Picker>
    <Picker focus={focus} preview={preview} name="timerStyle" title="Обратный отсчёт" labels={timers}
      choices={legacyTimers} value={timer}
      visible={timerVisible} current={timers[resolveCountdownStyle(v.currentTheme, timer)]}
      change={v.setTimerStyle}
      sample={(style) => <>{timerSample(style)}
        {style === "AUTO" && <span className={s.adaptive}><RotateCcw size={12}/><span>{timers[timerAuto]}</span></span>}
      </>}>
      {!timerVisible && timerControls}
    </Picker>
  </section>;
}
