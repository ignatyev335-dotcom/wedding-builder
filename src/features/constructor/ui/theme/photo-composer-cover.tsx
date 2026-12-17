"use client";

import Image from "next/image";
import { useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import type { CoverFocus, FontCode, LanguageCode } from "@/entities/wedding/model";
import { coverTopInset } from "@/features/constructor/lib/cover-layout";
import { isDemoCover } from "@/features/constructor/lib/cover-photo";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import {
  coverFrameRatio, cropFit, cropPosition, cropZoom, photoLetterings, photoPalettes, photoTextAlignment,
  type PhotoComposer, type PhotoLettering, type Point,
} from "@/features/constructor/lib/photo-composer";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { CoverPlacement } from "./cover-placement";
import type { CoverPreviewFeed } from "@/features/constructor/lib/cover-preview-feed";
import { invitationDay } from "./invitation-time";
import css from "./photo-composer-cover.module.css";

type Props = {
  slug: string; first: string; second: string; weddingDate: string;
  venueName?: string; language?: LanguageCode;
  photo?: string | null; mobilePhoto?: string | null;
  coverFocusDesktop?: CoverFocus | null; coverFocusMobile?: CoverFocus | null;
  coverFont?: FontCode | null; settings: PhotoComposer;
  compact?: boolean; postWedding?: boolean; motion?: boolean; plainCaption?: boolean;
  mobileComposition?: boolean; framing?: boolean;
  device?: "mobile" | "desktop"; onPositionChange?: (point: Point) => void;
  onPositionPreview?: (point: Point | null) => void; previewFeed?: CoverPreviewFeed;
};

const media = "(max-width: 767px)";
const mobile = () => window.matchMedia(media).matches;
const server = () => false;
const noDraft = () => null;
const noSubscription = () => () => {};
function subscribe(change: () => void) {
  const match = window.matchMedia(media);
  match.addEventListener("change", change);
  return () => match.removeEventListener("change", change);
}
const locales = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
export function coverDate(weddingDate: string, language: LanguageCode) {
  const day = invitationDay(weddingDate);
  return day ? new Intl.DateTimeFormat(locales[language], {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(day).replace(/\sг\.$/, "") : undefined;
}
const thanks = { RU: "Спасибо, что были с нами", EN: "Thank you for joining us", ZH: "感谢您的到来" };
const dragLabel = {
  RU: "Переместить надпись пальцем или стрелками клавиатуры",
  EN: "Move the caption by dragging or using the arrow keys",
  ZH: "拖动或使用方向键移动文字",
};
const cap = (v: number) => Math.min(1, Math.max(0, v));
const arrows: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
};

// Store fractions of the free space, not screen coordinates. A longer name,
// a late font or another screen size then cannot push the caption off canvas.
function geometry(button: HTMLButtonElement) {
  const frame = button.closest<HTMLElement>("[data-composer-stage]")!;
  const area = frame.getBoundingClientRect();
  const box = button.closest<HTMLElement>("[data-photo-content]")!.getBoundingClientRect();
  // Read the resolved pixel inset, not a CSS custom property that may be a percentage.
  const inset = parseFloat(getComputedStyle(frame).paddingBlockStart) * area.height / frame.offsetHeight;
  const dx = Math.max(1, area.width - box.width);
  const dy = Math.max(1, area.height - box.height - inset);
  return { dx, dy, x: (box.left - area.left) / dx, y: (box.top - area.top - inset) / dy };
}

function MoveHandle({ language, preview, commit }: {
  language: LanguageCode; preview: (value: Point | null) => void; commit: (value: Point) => void;
}) {
  const drag = useRef<(ReturnType<typeof geometry> & { id: number; left: number; top: number }) | null>(null);
  function offset(e: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || e.pointerId !== start.id) return null;
    const dx = e.clientX - start.left, dy = e.clientY - start.top;
    if (Math.hypot(dx, dy) < 3) return null;
    const x = cap(start.x + dx / start.dx);
    // Magnetic centre while dragging only; arrow keys remain precise.
    return { x: Math.abs(x - .5) < .045 ? .5 : x, y: cap(start.y + dy / start.dy) };
  }
  function cancel(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    preview(null);
  }
  return <button type="button" className={css.handle} data-composer-handle="" aria-label={dragLabel[language]}
    onPointerDown={(e) => {
      if (!e.isPrimary || e.button !== 0 || drag.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { ...geometry(e.currentTarget), id: e.pointerId, left: e.clientX, top: e.clientY };
    }}
    onPointerMove={(e) => { if (drag.current?.id === e.pointerId) preview(offset(e)); }}
    onPointerUp={(e) => {
      const result = offset(e);
      cancel(e);
      if (result) commit(result); // a whole gesture is a single undo / autosave
    }}
    onPointerCancel={cancel} onLostPointerCapture={cancel}
    onKeyDown={(e) => {
      const direction = arrows[e.key];
      if (!direction) return;
      e.preventDefault();
      const p = geometry(e.currentTarget);
      const step = e.shiftKey ? .1 : .01;
      commit({ x: cap(p.x + direction.x * step), y: cap(p.y + direction.y * step) });
    }}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4" />
    </svg>
  </button>;
}

type Couple = { first: string; second: string; language: LanguageCode };
type Join = (typeof photoLetterings)[PhotoLettering]["join"];

function LinkMark({ kind, language }: { kind: Join; language: LanguageCode }) {
  const mark = kind === "and" || kind === "union" ? ({ RU: "и", EN: "and", ZH: "与" })[language]
    : kind === "amp" ? "&" : kind === "plus" ? "+" : kind === "cross" ? "×" : null;
  return <i aria-hidden="true" data-join={kind}>
    {mark ?? <svg viewBox="0 0 64 24" fill="none" stroke="currentColor"
      strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      {kind === "heart" && <path d="M1 14Q13 17 20 10C25 4 25 3 28 3C32 3 33 8 33 8C36 1 43 2 43 7C43 12 35 17 32 21C30 17 21 12 23 6M39 14Q46 8 52 13T63 13"/>}
      {kind === "slash" && <path d="M25 21 39 3"/>}
      {kind === "rings" && <>
        <circle cx="27" cy="12" r="9"/><circle cx="37" cy="12" r="9"/>
        <path d="M2 12H13M51 12H62"/>
      </>}
      {kind === "floret" && <path d="M1 12H19M45 12H63M32 12C15 -2 15 26 32 12C49 -2 49 26 32 12C22 -2 42 -2 32 12C22 26 42 26 32 12ZM12 12L15 9L18 12L15 15Z M46 12L49 9L52 12L49 15Z"/>}
      {kind === "sprig" && <path d="M2 19Q28 19 61 5M12 18Q10 10 5 9Q5 16 12 18M22 16Q19 8 13 7Q14 14 22 16M32 14Q32 6 24 3Q24 10 32 14M43 11Q43 4 51 2Q49 9 43 11M20 17Q24 22 31 21Q26 16 20 17M36 13Q41 19 48 17Q43 12 36 13M51 8Q58 13 62 10Q58 7 51 8"/>}
      {kind === "bow" && <path d="M1 17C15 24 19 9 31 12C16 9 16 1 23 3C28 4 32 12 32 12C38 1 47 1 44 6C42 10 32 12 32 12C44 9 49 23 63 17M32 12Q29 19 24 21M32 12Q35 20 41 21"/>}
      {kind === "stars" && <path d="M32 1Q32 12 22 12Q32 12 32 23Q32 12 42 12Q32 12 32 1ZM13 7V15M9 11H17M50 10V18M46 14H54"/>}
      {kind === "cameo" && <>
        <ellipse cx="32" cy="12" rx="8.5" ry="10.5"/><ellipse cx="32" cy="12" rx="5.6" ry="7.5"/>
        <path d="M1 12H20M44 12H63"/><circle cx="32" cy="12" r="1.5" fill="currentColor" stroke="none"/>
      </>}
      {kind === "postmark" && <path d="M2 7Q10 1 19 7T37 7T55 7M7 12Q15 6 24 12T42 12T60 12M5 18Q13 12 22 18T40 18T58 18"/>}
      {kind === "rosette" && <path d="M32 2L34.6 8.4L41.5 6L38.1 12L41.5 18L34.6 15.6L32 22L29.4 15.6L22.5 18L25.9 12L22.5 6L29.4 8.4ZM1 10H16M1 14H16M48 10H63M48 14H63"/>}
      {kind === "bouquet" && <path d="M3 19C13 20 21 18 32 22C43 18 51 20 61 19M32 22L20 9M32 22V10M32 22L44 9M20 9C13 9 14 2 17 2L20 5L23 2C26 2 27 9 20 9ZM32 10C25 10 26 3 29 2L32 5L35 2C38 3 39 10 32 10ZM44 9C37 9 38 2 41 2L44 5L47 2C50 2 51 9 44 9Z"/>}
      {kind === "dawn" && <path d="M1 19H63M19 19A13 13 0 0 1 45 19M32 1V3M18 5L20 8M46 5L44 8M8 11L13 13M56 11L51 13"/>}
      {kind === "quill" && <path d="M5 21C16 20 23 19 32 12M32 12C41 4 50 0 60 2C54 6 50 12 43 14C39 16 34 15 32 12ZM34 15L42 9M47 13L50 9M10 19L13 22"/>}
    </svg>}
  </i>;
}

function Pair({ first, second, language, lettering }: Couple & { lettering?: PhotoLettering }) {
  if (lettering === "JOURNAL" && first && second) return <>
    <span dir="auto">{first}</span>
    <span dir="auto"><LinkMark kind="union" language={language}/>{" "}{second}</span>
  </>;
  return <>
    {first && <span dir="auto">{first}</span>}
    {first && second && (lettering
      ? <LinkMark kind={photoLetterings[lettering].join} language={language}/>
      : <i aria-hidden="true">&amp;</i>)}
    {second && <span dir="auto">{second}</span>}
  </>;
}

function Monogram({ first, second }: Pick<Couple, "first" | "second">) {
  return <span aria-hidden="true" className={css.seal}>{Array.from(first)[0]}{Array.from(second)[0]}</span>;
}

// Scale a whole composition in frame-relative units. A long double name
// takes two lines instead of stranding its connector on a third line.
function typeset(lettering: PhotoLettering, first: string, second: string,
  device: "mobile" | "desktop", override?: FontCode | null, custom?: string, scale = 1, namesFocus = false) {
  const { font: preset, flow } = photoLetterings[lettering];
  const font = override ?? preset;
  const width = (word: string) => Array.from(word).reduce((sum, ch) =>
    sum + (/[ЖМШЩЫЮW]/i.test(ch) ? 1.32 : /[\sіli]/.test(ch) ? .55 : 1), 0);
  const a = width(first), b = width(second);
  const phone = device === "mobile";
  // A short duet still reads well on one line. A longer pair gets room to
  // breathe instead of reducing both names just to keep the line intact.
  const rowLimit = namesFocus ? (phone ? 9 : 17) : (phone ? 19 : 23);
  const row = !custom && (flow === "row" || flow === "auto" && !phone) && a + b <= rowLimit;
  const wide = font === "MONTSERRAT" || font === "PLAYFAIR" || lettering === "LACE" || lettering === "ALBUM";
  const length = row ? a + b + 2.4 : Math.max(a, b + (lettering === "JOURNAL" && first ? 1.6 : 0), 1);
  const capacity = namesFocus
    ? (phone ? (row ? 9.5 : 12.5) : (row ? 17 : 19)) * (wide ? .9 : 1)
    : (phone ? 11 : 19) * (wide ? .82 : 1);
  const fit = custom ? Math.sqrt(30 / Math.max(1, custom.length)) : capacity / length;
  return {
    font, flow: row ? "row" : "stack",
    style: {
      ...getCoverFontStyle(font),
      ...(lettering === "JOURNAL" && !override && { "--user-cover-font": "var(--vowly-serif)" }),
      "--composer-fit": Math.min(1, Math.max(.26, fit)),
      "--letter-size": scale,
    } as CSSProperties,
  };
}

// Keep the proof light: one typeset caption, no editor or gesture listeners.
export function PhotoLetteringSample({ lettering, first, second, language, date, kicker, namesOnly, custom, photo }: Couple & {
  lettering: PhotoLettering; date?: string; kicker?: string; namesOnly?: boolean; custom?: string;
  photo?: string | null;
}) {
  const type = typeset(lettering, first, second, "mobile", null, custom, 1, namesOnly);
  return <span className={css.proof} aria-hidden="true">
    <span className={css.stage} data-sample="" data-composer-lettering={lettering} data-cover-font={type.font} style={type.style}>
      {photo && <Image src={photo} alt="" fill unoptimized className={css.specimenPhoto}/>}
      <span className={css.caption} data-lettering={lettering} data-flow={type.flow} data-names-focus={namesOnly || undefined}>
        {lettering === "MONOGRAM" && !custom && <Monogram first={first} second={second}/>}
        {!namesOnly && !custom && kicker && <span className={css.kicker}>{kicker}</span>}
        <span className={css.names}>{custom || <Pair first={first} second={second} language={language} lettering={lettering}/>}</span>
        {!namesOnly && !custom && date && <span className={css.meta}><time>{date}</time></span>}
      </span>
    </span>
  </span>;
}

/** One composition for the edit surface, the invitation preview and the guest. */
export function PhotoComposerCover({
  slug, first, second, weddingDate, venueName, language = "RU", settings: saved,
  photo, mobilePhoto, coverFocusDesktop, coverFocusMobile, coverFont, device, onPositionChange, onPositionPreview, previewFeed,
  compact = false, postWedding = false, motion = false, plainCaption = false, mobileComposition = false, framing = false,
}: Props) {
  const phone = useSyncExternalStore(subscribe, mobile, server);
  const target = device ?? (phone ? "mobile" : "desktop");
  const live = useSyncExternalStore(previewFeed?.subscribe ?? noSubscription,
    previewFeed?.getSnapshot ?? noDraft, noDraft);
  const settings = live?.device === target ? { ...saved, ...live.patch } : saved;
  const [draft, setDraft] = useState<Point | null>(null);
  const [upright, setUpright] = useState(false);
  const point = draft ?? settings[target];
  const palette = photoPalettes[settings.palette];
  // The studio may already have flattened the mobile file and its focus into
  // the primary source. The public picture swaps the two originals itself.
  const primaryMobile = !!mobilePhoto && (!photo || device === "mobile");
  const image = primaryMobile ? mobilePhoto : photo;
  const focus = primaryMobile ? coverFocusMobile : coverFocusDesktop;
  const crops = image && !postWedding ? settings : undefined;
  // The guest's <picture> can switch sources before hydration. Switch both
  // framings in CSS too, but never override a device chosen in the editor.
  // A legacy one-sided crop still uses CoverPlacement on the other device.
  const mobileCrop = !device && crops?.cropDesktop ? crops.cropMobile : undefined;
  const crop = target === "mobile" && !mobileCrop ? crops?.cropMobile : crops?.cropDesktop;
  const mobileArtboard = mobileComposition && device !== "desktop" && !!crops?.cropMobile && (!compact || framing);
  const fixedPhone = mobileArtboard && target === "mobile";
  const alternate = !device && mobilePhoto && mobilePhoto !== image ? mobilePhoto : null;
  const wash = (url: string, value: typeof crop) =>
    value?.fit === "CONTAIN" ? `url(${JSON.stringify(url)})` : "none";
  const layout = image && isDemoCover(image) && !focus && !alternate ? "BOTTOM" : "AUTO";
  const custom = postWedding ? "" : settings.customText.trim();
  const mode = postWedding && settings.textMode !== "HIDDEN" ? "DETAILS" : settings.textMode;
  const visible = mode !== "HIDDEN" && (mode !== "CUSTOM" || !!custom || !!onPositionChange);
  const lettering = draft ? settings.lettering ?? "CLASSIC" : settings.lettering;
  // The new editor previews its photo without an extra layer. Older
  // invitations still use the finish in their immutable snapshot.
  const caption = plainCaption || (!image && lettering) ? "PLAIN" : settings.caption;
  const namesFocus = mode === "NAMES" && caption === "PLAIN" && Boolean(lettering);
  const type = lettering && typeset(lettering, first, second, target, coverFont,
    mode === "CUSTOM" ? custom : undefined, target === "mobile" ? settings.scaleMobile : settings.scaleDesktop, namesFocus);
  const kicker = postWedding ? thanks[language] : settings.kicker?.trim() ?? weddingCopy[language].invitation;
  const date = coverDate(weddingDate, language);
  const Wrap = compact ? "span" : "div";
  const Heading = compact || onPositionChange ? "span" : "h1";
  const scale = mode === "CUSTOM" ? Math.sqrt(31 / Math.max(1, custom.length))
    : (coverFont === "MONTSERRAT" ? 7 : 9) / Math.max(1, first.length, second.length);
  const style = {
    ...getCoverFontStyle(coverFont),
    "--composer-inset": fixedPhone ? "17.5%" : compact || onPositionChange ? "0px" : coverTopInset + "px",
    "--phone-frame-ratio": mobileArtboard ? coverFrameRatio.mobile : undefined,
    "--composer-surface": palette.surface, "--composer-ink": palette.ink,
    "--composer-accent": palette.accent, "--composer-gradient": palette.gradient,
    "--composer-fit": Math.max(.31, Math.min(1, scale)),
    ...type?.style,
    "--composer-crop": crop && cropPosition(crop),
    "--composer-crop-fit": crop && cropFit(crop),
    "--composer-crop-zoom": crop && cropZoom(crop),
    "--composer-mobile-crop": mobileCrop && cropPosition(mobileCrop),
    "--composer-mobile-fit": mobileCrop && cropFit(mobileCrop),
    "--composer-mobile-zoom": mobileCrop && cropZoom(mobileCrop),
    "--composer-x": point && cap(point.x) * 100 + "%",
    "--composer-y": point && cap(point.y) * 100 + "%",
  } as CSSProperties;
  return <Wrap className={css.stage} data-invitation-cover={slug} data-photo-hero="" data-photo-variant="EDITORIAL"
    data-photo-compact={compact} data-cover-layout={layout} data-cover-font={type?.font ?? coverFont}
    data-composer-lettering={lettering} data-composer-align={lettering && photoTextAlignment(point)}
    data-journal-default={lettering === "JOURNAL" && !point || undefined}
    data-photo-motion={motion && !compact && !onPositionChange || undefined}
    data-photo-composer="" data-composer-stage="" data-composer-device={target}
    data-phone-composition={fixedPhone ? "phone" : mobileArtboard ? "responsive" : undefined}
    data-composer-tone={settings.palette} data-composer-shade={settings.overlay}
    data-composer-x={point?.x} data-composer-y={point?.y} data-dragging={draft ? "" : undefined}
    data-cover-crop={crop ? "" : undefined}
    data-auto-safe={!crop && visible && !point && image && layout === "AUTO" ? "" : undefined}
    data-mini-column={onPositionChange && target === "desktop" && upright ? "" : undefined}
    data-text-flow={mode === "CUSTOM" && custom.split("\n").length > 6 ? "" : undefined}
    data-editable={onPositionChange ? "" : undefined} lang={locales[language]} style={style}>
    {image && <>
      {mobileComposition && (!compact || framing) && (crop?.fit === "CONTAIN" || mobileCrop?.fit === "CONTAIN") &&
        <span className={css.wash} aria-hidden="true" style={{
          "--portrait": wash(image, crop),
          "--portrait-phone": wash(alternate || image, mobileCrop ?? crop),
        } as CSSProperties}/>}
      {!crop && <CoverPlacement layout={layout} compact={compact || !!onPositionChange} focus={focus} mobileFocus={coverFocusMobile} />}
      <picture data-cover-portrait="true" data-responsive-crop={mobileCrop ? "" : undefined} className={css.photo}>
        {alternate && <source media={media} srcSet={alternate} />}
        <Image src={image} alt="" width={1400} height={1800} unoptimized
          onLoad={onPositionChange ? ({ currentTarget: img }) => setUpright(img.naturalHeight > img.naturalWidth) : undefined}
          loading={compact && !mobileComposition ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
      </picture>
    </>}
    {settings.overlay !== "NONE" && <span className={css.shade} data-photo-shade="" aria-hidden="true" />}
    <Wrap data-photo-content="" className={visible ? css.content : undefined} hidden={!visible}>
      {visible && <Wrap data-composer-caption={caption} className={css.caption}
        data-lettering={lettering} data-names-focus={namesFocus ? "" : undefined} data-flow={type?.flow}>
          {lettering === "MONOGRAM" && mode !== "CUSTOM" && (first || second) &&
            <Monogram first={first} second={second}/>}
          {mode === "DETAILS" && kicker && <span className={css.kicker} data-photo-kicker="">{kicker}</span>}
          <Heading className={css.names} data-photo-names="" dir="auto">
            {mode === "CUSTOM" ? (custom || "Ваша надпись")
              : <Pair first={first} second={second} language={language} lettering={lettering}/>}
          </Heading>
          {mode === "DETAILS" && !postWedding && (date || venueName) &&
            <span className={css.meta} data-photo-meta="">
              {date && <time dateTime={weddingDate}>{date}</time>}
              {venueName && <span data-photo-venue="" data-cover-venue="" dir="auto">{venueName}</span>}
            </span>}
          {onPositionChange && <MoveHandle language={language} preview={point => { setDraft(point); onPositionPreview?.(point); }} commit={onPositionChange} />}
      </Wrap>}
    </Wrap>
  </Wrap>;
}
