"use client";

import { AlignCenter, AlignLeft, AlignRight, ArrowDown, Check, ImagePlus, Monitor, Move, RotateCcw, Smartphone } from "lucide-react";
import { fontCodes, tieredDesignPolicy, type FontCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { useStudioCoverDevice, type StudioCoverDevice } from "./studio-cover-device";
import { memo, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Minus, Plus } from "lucide-react";
import {
  coverFrameRatio, photoComposerTextLimit, photoOverlayCodes,
  photoKickerLimit, letteringGroups, photoLetterings, photoPalettes, photoTextAlignment,
  photoTextModes, type PhotoComposer, type PhotoLettering,
} from "@/features/constructor/lib/photo-composer";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { coverDate, PhotoComposerCover, PhotoLetteringSample } from "@/features/constructor/ui/theme/photo-composer-cover";
import { designPortrait } from "./design-proof";
import s from "./studio.module.css";
import c from "./photo-composer-editor.module.css";

const overlays = { NONE: "Без", SOFT: "Лёгкий", BALANCED: "Средний", DEEP: "Глубокий" };
const texts = { DETAILS: "Имена и детали", NAMES: "Только имена", CUSTOM: "Свой текст", HIDDEN: "Без текста" };

const fonts: Record<FontCode, string> = {
  CORMORANT: "Cormorant", ORANIENBAUM: "Oranienbaum", MARCK: "Marck Script", CAVEAT: "Caveat",
  BAD_SCRIPT: "Bad Script", PLAYFAIR: "Playfair Display", MONTSERRAT: "Montserrat",
};
const alignments = [
  ["left", 0, "К левому краю", AlignLeft], ["center", .5, "По центру", AlignCenter], ["right", 1, "К правому краю", AlignRight],
] as const;
const Sample = memo(PhotoLetteringSample);
const groups = Object.entries(letteringGroups);

type ScaleGesture = {
  device: StudioCoverDevice;
  start: number;
  value: number;
  listeners: AbortController;
  frame?: number;
};

function stopScale(gesture: ScaleGesture) {
  gesture.listeners.abort();
  if (gesture.frame !== undefined) cancelAnimationFrame(gesture.frame);
}

type Props = {
  slug: string;
  settings: PhotoComposer;
  focus: (block: "HERO") => void;
  openMedia: () => void;
};

export function PhotoComposerEditor({ slug, settings, focus, openMedia }: Props) {
  const v = useWeddingStore();
  const { device, setDevice, feed } = useStudioCoverDevice();
  const stage = useRef<HTMLDivElement>(null);
  const sizeInput = useRef<HTMLInputElement>(null);
  const source = designPortrait(v, device);
  const hidden = settings.textMode === "HIDDEN";
  const position = settings[device];
  const lettering = settings.lettering ?? "CLASSIC";
  const [group, setGroup] = useState(() => groups.find(([, codes]) => codes.some(key => key === lettering)) ?? groups[0]);
  const sampleDate = coverDate(v.weddingDate, v.language);
  const scaleKey = device === "mobile" ? "scaleMobile" : "scaleDesktop";
  const scale = settings[scaleKey] ?? 1;
  const [draft, setDraft] = useState<{ device: StudioCoverDevice; value: number } | null>(null);
  const adjusting = useRef<ScaleGesture | null>(null);
  const draftSize = draft?.device === device ? draft.value : null;
  const percentage = Math.round((draftSize ?? scale) * 100);
  const first = v.partnerOneName.trim(), second = v.partnerTwoName.trim();
  const defaultKicker = weddingCopy[v.language].invitation;
  const venue = v.moduleVisibility.MAP && v.platformContent.mapEnabled && v.venueName !== "Место проведения"
    ? v.venueName : undefined;

  useEffect(() => () => {
    if (adjusting.current) {
      stopScale(adjusting.current);
      adjusting.current = null;
      setDraft(null);
    }
    feed?.set(null);
  }, [device, feed]);

  function update(patch: Partial<PhotoComposer>) {
    v.setPhotoComposer({ ...settings, ...patch });
    focus("HERO");
  }

  function selectLettering(next: PhotoLettering) {
    // The style shows its own typeface until the user picks a different font.
    useWeddingStore.setState({ photoComposer: { ...settings, lettering: next }, coverFont: null });
    focus("HERO");
  }

  function saveScale(value: number) {
    useWeddingStore.setState(state => {
      const current = state.photoComposer ?? settings;
      if ((current[scaleKey] ?? 1) === value) return state;
      return { photoComposer: { ...current, lettering: current.lettering ?? lettering, [scaleKey]: value } };
    });
    focus("HERO");
  }

  function settleScale(gesture: ScaleGesture, commit: boolean) {
    if (adjusting.current !== gesture) return;
    adjusting.current = null;
    stopScale(gesture);
    if (commit && gesture.value !== gesture.start) saveScale(gesture.value);
    setDraft(null);
    feed?.set(null);
  }

  function beginScale(event: PointerEvent<HTMLInputElement>) {
    if (!event.isPrimary || event.button !== 0 || adjusting.current) return;
    const pointer = event.pointerId;
    const gesture: ScaleGesture = { device, start: scale, value: scale, listeners: new AbortController() };
    adjusting.current = gesture;
    const options = { signal: gesture.listeners.signal, capture: true };
    // Let the browser own the native thumb and track. Capturing the pointer
    // ourselves can disrupt that control, especially with a pen or on Safari.
    // The global release also covers letting go beyond the input's bounds.
    window.addEventListener("pointerup", (release) => {
      if (release.pointerId === pointer && gesture.frame === undefined) {
        // The native control may dispatch its final input during release.
        gesture.frame = requestAnimationFrame(() => settleScale(gesture, true));
      }
    }, options);
    window.addEventListener("pointercancel", (cancel) => {
      if (cancel.pointerId === pointer) settleScale(gesture, false);
    }, options);
    window.addEventListener("blur", () => settleScale(gesture, false), { signal: gesture.listeners.signal });
  }

  return <section className={c.composer} data-photo-composer-editor aria-label="Настройки шаблона «Фотоприглашение»">
    <div className={c.field} role="group" aria-label="Текст на фото">
      <h2>Текст на фото</h2>
      <div className={c.options} data-pair>
        {photoTextModes.map((key) => <button type="button" key={key} data-composer-text={key}
          aria-pressed={settings.textMode === key} onClick={() => update({ textMode: key })}>{texts[key]}</button>)}
      </div>
      {source.postWedding && !hidden && <small className={c.note}>
        После свадьбы гости видят имена и благодарность вместо надписи.
      </small>}
      {settings.textMode === "DETAILS" && !source.postWedding && <div className={c.field}>
        <label className={s.field}>
          <span>Заголовок на обложке</span>
          <input type="text" data-composer-kicker="" maxLength={photoKickerLimit}
            value={settings.kicker ?? defaultKicker} placeholder="Без заголовка"
            onChange={(event) => update({ lettering,
              kicker: event.currentTarget.value === defaultKicker ? undefined : event.currentTarget.value })}/>
        </label>
        <div className={c.suggestions} role="group" aria-label="Готовые заголовки">
          <button type="button" aria-pressed={settings.kicker === undefined}
            onClick={() => update({ kicker: undefined })}>По умолчанию</button>
          {["Мы женимся!", "Наша свадьба", "Ждём вас в этот день"].map(kicker =>
            <button type="button" key={kicker} aria-pressed={settings.kicker === kicker}
              onClick={() => update({ lettering, kicker })}>{kicker}</button>)}
        </div>
      </div>}
      {settings.textMode === "CUSTOM" && <label className={s.field}>
        <span className={c.label}>Своя надпись <span aria-hidden="true">{settings.customText.length} / {photoComposerTextLimit}</span></span>
        <textarea data-composer-custom rows={3} maxLength={photoComposerTextLimit}
          value={settings.customText} placeholder="Июль. У озера. Мы."
          onChange={(e) => update({ customText: e.currentTarget.value })}/>
        <small className={c.note}>Только на обложке, вместо имён и даты. Оставьте поле пустым, чтобы скрыть текст.</small>
      </label>}
    </div>

    {!hidden && <div className={c.field} role="group" aria-label="Стили надписи">
      <div className={c.label}>
        <h2>Стиль надписи</h2>
        <button type="button" className={c.jump} onClick={() => {
          const target = sizeInput.current?.getClientRects().length ? sizeInput.current : stage.current;
          target?.focus({ preventScroll: true });
          stage.current?.scrollIntoView({ block: "start" });
        }}>К размеру <ArrowDown size={15} aria-hidden="true"/></button>
      </div>
      <div className={c.groups} role="group" aria-label="Коллекции надписей">
        {groups.map(item => <button key={item[0]} type="button" data-lettering-group={item[0]}
          aria-pressed={group === item} onClick={() => setGroup(item)}>{item[0]}</button>)}
      </div>
      <div className={c.proofs} style={{ "--sample-bg": source.photo ? "#14130e" : photoPalettes[settings.palette].gradient } as CSSProperties}>
        {group[1].map(key => <button key={key} type="button" aria-pressed={lettering === key}
          data-composer-lettering-choice={key} onClick={() => selectLettering(key)}>
          <Sample lettering={key} first={first} second={second} language={v.language} date={sampleDate}
            photo={source.photo} namesOnly={settings.textMode === "NAMES"} kicker={settings.kicker ?? defaultKicker}
            custom={settings.textMode === "CUSTOM" ? settings.customText.trim() || "Ваша надпись" : undefined}/>
          <span className={c.proofLabel}>{photoLetterings[key].label}</span>
          {lettering === key && <Check size={16} strokeWidth={2.5} className={c.tick} aria-hidden="true"/>}
        </button>)}
      </div>
      {v.designPolicy === tieredDesignPolicy && <label className={s.field}>
        <span>{settings.textMode === "CUSTOM" ? "Шрифт надписи" : "Шрифт имён"}</span>
        <select data-composer-font="" value={v.coverFont ?? ""} onChange={(event) => {
          v.setCoverFont(event.currentTarget.value ? event.currentTarget.value as FontCode : null);
          focus("HERO");
        }}>
          <option value="">По стилю · {lettering === "JOURNAL" ? "Noto Serif Display" : fonts[photoLetterings[lettering].font]}</option>
          {fontCodes.map(key => <option key={key} value={key}>{fonts[key]}</option>)}
        </select>
      </label>}
    </div>}

    {(!hidden || source.photo) && <div className={c.stage} ref={stage} tabIndex={-1} data-cover-position="">
      {!hidden && <h2>Размер и положение</h2>}
      <div className={c.toolbar}>
        <div className={c.devices} role="group" aria-label="Обложка для устройства">
          <button type="button" data-composer-device="mobile" aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}><Smartphone size={16} aria-hidden="true"/>Телефон</button>
          <button type="button" data-composer-device="desktop" aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}><Monitor size={16} aria-hidden="true"/>Компьютер</button>
        </div>
        {!hidden && <button type="button" className={c.reset} data-composer-reset disabled={!position}
          title="Вернуть автоматическое положение на этом экране" onClick={() => update({ [device]: null })}>
          <RotateCcw size={14} aria-hidden="true"/>Авто
        </button>}
      </div>
      <div className={c.frame} data-composer-preview={device} data-current-cover={slug} style={{ aspectRatio: coverFrameRatio[device] }}>
        <PhotoComposerCover key={device} slug={slug} first={first} second={second}
          weddingDate={v.weddingDate} venueName={venue}
          language={v.language} coverFont={v.coverFont} {...source} device={device}
          plainCaption={v.designPolicy === tieredDesignPolicy}
          mobileComposition={v.designPolicy === tieredDesignPolicy}
          settings={draftSize === null ? settings : { ...settings, lettering, [scaleKey]: draftSize }}
          onPositionPreview={point => feed?.set(point ? { device, patch: { lettering, [device]: point } } : null)}
          onPositionChange={(point) => update({ lettering, [device]: point })}/>
        {!source.photo && device === "mobile" && (!position || hidden) &&
          <button type="button" className={c.addPhoto} onClick={openMedia}>
            <ImagePlus size={27} strokeWidth={1.4} aria-hidden="true"/>Выбрать снимок
          </button>}
      </div>
      {!hidden && <>
        <div className={c.adjust}>
          <div className={c.align} role="group" aria-label="Расположение надписи">
            {alignments.map(([key, x, label, Icon]) => <button key={key} type="button" aria-label={label}
              data-composer-snap={key} aria-pressed={(!position && lettering === "JOURNAL" ? "left" : photoTextAlignment(position)) === key}
              onClick={() => update({ lettering, [device]: { x, y: position?.y ?? 1 } })}>
              <Icon size={18} aria-hidden="true"/>
            </button>)}
          </div>
          <div className={c.scale}>
            <button type="button" aria-label="Уменьшить надпись" data-size-step="-1" disabled={percentage <= 65}
              onClick={() => saveScale(Math.max(65, percentage - 5) / 100)}><Minus size={18}/></button>
            <input ref={sizeInput} key={device} data-composer-scale="" type="range" min={65} max={145} step={5} value={percentage}
              aria-label="Размер надписи" aria-valuetext={percentage + "%"}
              onPointerDown={beginScale}
              onChange={(event) => {
                const next = event.currentTarget.valueAsNumber / 100;
                const gesture = adjusting.current;
                if (gesture?.device === device) {
                  gesture.value = next;
                  setDraft({ device, value: next });
                  feed?.set({ device, patch: { lettering, [scaleKey]: next } });
                } else saveScale(next);
              }}
              onBlur={() => {
                if (adjusting.current && adjusting.current.frame === undefined) settleScale(adjusting.current, false);
              }}/>
            <button type="button" aria-label="Вернуть размер 100%" title="Вернуть размер 100%"
              disabled={percentage === 100} onClick={() => saveScale(1)}>
              {percentage}%
            </button>
            <button type="button" aria-label="Увеличить надпись" data-size-step="1" disabled={percentage >= 145}
              onClick={() => saveScale(Math.min(145, percentage + 5) / 100)}><Plus size={18}/></button>
          </div>
        </div>
        <p className={c.hint}>
          <Move size={16} aria-hidden="true"/>
          <span>Перетащите надпись на фото. Для каждого экрана можно выбрать своё положение.</span>
        </p>
      </>}
    </div>}

    {source.photo && <section className={c.finish} aria-label="Градиент на фото">
      <h2>Градиент</h2>
      <div className={c.options} role="group" aria-label="Затемнение фото">
        {photoOverlayCodes.map((key) => <button key={key} type="button" data-composer-overlay={key}
          aria-pressed={settings.overlay === key} onClick={() => update({ overlay: key })}>{overlays[key]}</button>)}
      </div>
      {!hidden && <p className={c.note}>{settings.overlay === "NONE"
        ? "Фото без затемнения. Проверьте, хорошо ли читается надпись."
        : "Затемнение перемещается вместе с надписью."}</p>}
    </section>}
  </section>;
}
