"use client";

import Image from "next/image";
import { useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import type { CoverFocus, FontCode, LanguageCode } from "@/entities/wedding/model";
import { coverTopInset } from "@/features/constructor/lib/cover-layout";
import { isDemoCover } from "@/features/constructor/lib/cover-photo";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import {
  cropFit, cropPosition, cropZoom, photoPalettes, type PhotoComposer, type Point,
} from "@/features/constructor/lib/photo-composer";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { CoverPlacement } from "./cover-placement";
import { invitationDay } from "./invitation-time";
import css from "./photo-composer-cover.module.css";

type Props = {
  slug: string; first: string; second: string; weddingDate: string;
  ceremonyTime?: string; venueName?: string; language?: LanguageCode;
  photo?: string | null; mobilePhoto?: string | null;
  coverFocusDesktop?: CoverFocus | null; coverFocusMobile?: CoverFocus | null;
  coverFont?: FontCode | null; settings: PhotoComposer;
  compact?: boolean; postWedding?: boolean; motion?: boolean;
  device?: "mobile" | "desktop"; onPositionChange?: (point: Point) => void;
};

const media = "(max-width: 767px)";
const mobile = () => window.matchMedia(media).matches;
const server = () => false;
function subscribe(change: () => void) {
  const match = window.matchMedia(media);
  match.addEventListener("change", change);
  return () => match.removeEventListener("change", change);
}
const locales = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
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
  const inset = parseFloat(getComputedStyle(frame).getPropertyValue("--composer-inset")) * area.height / frame.offsetHeight;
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
    return { x: cap(start.x + dx / start.dx), y: cap(start.y + dy / start.dy) };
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

/** One composition for the edit surface, the invitation preview and the guest. */
export function PhotoComposerCover({
  slug, first, second, weddingDate, ceremonyTime, venueName, language = "RU", settings,
  photo, mobilePhoto, coverFocusDesktop, coverFocusMobile, coverFont, device, onPositionChange,
  compact = false, postWedding = false, motion = false,
}: Props) {
  const phone = useSyncExternalStore(subscribe, mobile, server);
  const target = device ?? (phone ? "mobile" : "desktop");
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
  const alternate = !device && mobilePhoto && mobilePhoto !== image ? mobilePhoto : null;
  const layout = image && isDemoCover(image) && !focus && !alternate ? "BOTTOM" : "AUTO";
  const custom = postWedding ? "" : settings.customText.trim();
  const mode = postWedding && settings.textMode !== "HIDDEN" ? "DETAILS" : settings.textMode;
  const visible = mode !== "HIDDEN" && (mode !== "CUSTOM" || !!custom || !!onPositionChange);
  const day = invitationDay(weddingDate);
  const date = day && new Intl.DateTimeFormat(locales[language], {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(day).replace(/\sг\.$/, "");
  const Wrap = compact ? "span" : "div";
  const Heading = compact || onPositionChange ? "span" : "h1";
  const scale = mode === "CUSTOM" ? Math.sqrt(31 / Math.max(1, custom.length))
    : (coverFont === "MONTSERRAT" ? 7 : 9) / Math.max(1, first.length, second.length);
  const style = {
    ...getCoverFontStyle(coverFont),
    "--composer-inset": compact || onPositionChange ? "0px" : coverTopInset + "px",
    "--composer-surface": palette.surface, "--composer-ink": palette.ink,
    "--composer-accent": palette.accent, "--composer-gradient": palette.gradient,
    "--composer-fit": Math.max(.31, Math.min(1, scale)),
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
    data-photo-compact={compact} data-cover-layout={layout} data-cover-font={coverFont}
    data-photo-motion={motion && !compact && !onPositionChange || undefined}
    data-photo-composer="" data-composer-stage="" data-composer-device={target}
    data-composer-tone={settings.palette} data-composer-shade={settings.overlay}
    data-composer-x={point?.x} data-composer-y={point?.y} data-dragging={draft ? "" : undefined}
    data-cover-crop={crop ? "" : undefined}
    data-auto-safe={!crop && visible && !point && image && layout === "AUTO" ? "" : undefined}
    data-mini-column={onPositionChange && target === "desktop" && upright ? "" : undefined}
    data-text-flow={mode === "CUSTOM" && custom.split("\n").length > 6 ? "" : undefined}
    data-editable={onPositionChange ? "" : undefined} lang={locales[language]} style={style}>
    {image && <>
      {!crop && <CoverPlacement layout={layout} compact={compact || !!onPositionChange} focus={focus} mobileFocus={coverFocusMobile} />}
      <picture data-cover-portrait="true" data-responsive-crop={mobileCrop ? "" : undefined} className={css.photo}>
        {alternate && <source media={media} srcSet={alternate} />}
        <Image src={image} alt="" width={1400} height={1800} unoptimized
          onLoad={onPositionChange ? ({ currentTarget: img }) => setUpright(img.naturalHeight > img.naturalWidth) : undefined}
          loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
      </picture>
    </>}
    <span className={css.shade} data-photo-shade="" aria-hidden="true" />
    <Wrap data-photo-content="" className={visible ? css.content : undefined} hidden={!visible}>
      {visible && <Wrap data-composer-caption={settings.caption} className={css.caption}>
          {mode === "DETAILS" && <span className={css.kicker} data-photo-kicker="">
            {postWedding ? thanks[language] : weddingCopy[language].invitation}
          </span>}
          <Heading className={css.names} data-photo-names="" dir="auto">
            {mode === "CUSTOM" ? (custom || "Ваша надпись") : <>
              {first && <span dir="auto">{first}</span>}
              {first && second && <i aria-hidden="true">&amp;</i>}
              {second && <span dir="auto">{second}</span>}
            </>}
          </Heading>
          {mode === "DETAILS" && !postWedding && (date || venueName) &&
            <span className={css.meta} data-photo-meta="">
              {date && <time dateTime={weddingDate}>{date}{ceremonyTime && " · " + ceremonyTime.slice(0, 5)}</time>}
              {venueName && <span data-photo-venue="" data-cover-venue="" dir="auto">{venueName}</span>}
            </span>}
          {onPositionChange && <MoveHandle language={language} preview={setDraft} commit={onPositionChange} />}
      </Wrap>}
    </Wrap>
  </Wrap>;
}
