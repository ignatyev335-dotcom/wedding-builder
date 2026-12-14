"use client";

import { ArrowUp, Check, ImagePlus, Monitor, Move, RotateCcw, Smartphone } from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";
import {
  coverFrameRatio, photoCaptionCodes, photoComposerTextLimit, photoOverlayCodes, photoPaletteCodes,
  photoPalettes, photoTextModes, type PhotoComposer,
} from "@/features/constructor/lib/photo-composer";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { PhotoComposerCover } from "@/features/constructor/ui/theme/photo-composer-cover";
import { designPortrait } from "./design-proof";
import s from "./studio.module.css";
import c from "./photo-composer-editor.module.css";

const overlays = { SOFT: "Лёгкий", BALANCED: "Средний", DEEP: "Глубокий" };
const captions = { PLAIN: "На фото", GLASS: "Стекло", PAPER: "Бумага" };
const texts = { DETAILS: "Имена и детали", NAMES: "Только имена", CUSTOM: "Свой текст", HIDDEN: "Без текста" };

type Props = {
  slug: string;
  settings: PhotoComposer;
  focus: (block: "HERO") => void;
  openMedia: () => void;
};

export function PhotoComposerEditor({ slug, settings, focus, openMedia }: Props) {
  const v = useWeddingStore();
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const stage = useRef<HTMLDivElement>(null);
  const source = designPortrait(v, device);
  const tone = photoPalettes[settings.palette];
  const hidden = settings.textMode === "HIDDEN";
  const position = settings[device];

  function update(patch: Partial<PhotoComposer>) {
    v.setPhotoComposer({ ...settings, ...patch });
    focus("HERO");
  }

  return <section className={c.composer} data-photo-composer-editor aria-label="Настройки фотостудии"
    style={{ "--photo-accent": tone.accent, "--photo-paper": tone.surface, "--photo-ink": tone.ink } as CSSProperties}>
    <div className={c.stage} ref={stage} tabIndex={-1}>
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
        <PhotoComposerCover slug={slug} first={v.partnerOneName.trim()} second={v.partnerTwoName.trim()}
          weddingDate={v.weddingDate} ceremonyTime={v.ceremonyTime} venueName={v.venueName}
          language={v.language} coverFont={v.coverFont} {...source} device={device} settings={settings}
          onPositionChange={(point) => update({ [device]: point })}/>
        {!source.photo && device === "mobile" && (!position || hidden) &&
          <button type="button" className={c.addPhoto} onClick={openMedia}>
            <ImagePlus size={27} strokeWidth={1.4} aria-hidden="true"/>Выбрать снимок
          </button>}
      </div>
      {!hidden && <p className={c.hint}>
        <Move size={16} aria-hidden="true"/>
        <span>Перетащите надпись. Для телефона и компьютера положение сохраняется отдельно.</span>
      </p>}
    </div>

    <div className={c.field} role="group" aria-label="Палитра приглашения">
      <div className={c.label}>Палитра приглашения <span>{tone.label}</span></div>
      <div className={c.swatches}>
        {photoPaletteCodes.map((code) => {
          const palette = photoPalettes[code];
          const chosen = settings.palette === code;
          return <button type="button" key={code} aria-pressed={chosen} data-composer-palette={code}
            aria-label={palette.label} title={palette.label} onClick={() => update({ palette: code })}>
            <span style={{ background: `linear-gradient(130deg, ${palette.ink} 0 24%, ${palette.accent} 24% 72%, ${palette.surface} 72%)` }}>
              {chosen && <Check size={16} strokeWidth={2.6} aria-hidden="true"/>}
            </span>
          </button>;
        })}
      </div>
    </div>

    <div className={c.field} role="group" aria-label="Градиент на фото">
      <div className={c.label}>Градиент на фото</div>
      <div className={c.options}>
        {photoOverlayCodes.map((key) => <button key={key} type="button" data-composer-overlay={key}
          aria-pressed={settings.overlay === key} onClick={() => update({ overlay: key })}>{overlays[key]}</button>)}
      </div>
    </div>

    <div className={c.field} role="group" aria-label="Текст на фото">
      <div className={c.label}>Текст на фото
        <button type="button" className={c.jump} onClick={() => {
          stage.current?.focus({ preventScroll: true });
          stage.current?.scrollIntoView({ block: "start" });
        }}><ArrowUp size={14} aria-hidden="true"/>К обложке</button>
      </div>
      <div className={c.options} data-pair>
        {photoTextModes.map((key) => <button type="button" key={key} data-composer-text={key}
          aria-pressed={settings.textMode === key} onClick={() => update({ textMode: key })}>{texts[key]}</button>)}
      </div>
      {source.postWedding && !hidden && <small className={c.note}>
        После свадьбы гости видят имена и благодарность вместо надписи.
      </small>}
      {settings.textMode === "CUSTOM" && <label className={s.field}>
        <span className={c.label}>Своя надпись <span aria-hidden="true">{settings.customText.length} / {photoComposerTextLimit}</span></span>
        <textarea data-composer-custom rows={3} maxLength={photoComposerTextLimit}
          value={settings.customText} placeholder="Июль. У озера. Мы."
          onChange={(e) => update({ customText: e.currentTarget.value })}/>
        <small className={c.note}>Только на обложке, вместо имён и даты. Оставьте поле пустым, чтобы скрыть текст.</small>
      </label>}
    </div>

    {!hidden && <div className={c.field} role="group" aria-label="Оформление надписи">
      <div className={c.label}>Оформление надписи</div>
      <div className={c.options}>
        {photoCaptionCodes.map((key) => <button key={key} type="button" data-composer-caption-style={key}
          aria-pressed={settings.caption === key} onClick={() => update({ caption: key })}>
          <span className={c.example} aria-hidden="true"><span>Аа</span></span>{captions[key]}
        </button>)}
      </div>
    </div>}
  </section>;
}
