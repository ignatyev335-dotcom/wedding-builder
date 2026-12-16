"use client";

import Image from "next/image";
import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type CSSProperties, type RefObject,
} from "react";
import { cleanCoverFocus, type CoverFocus, type CoverLayoutCode, type LanguageCode } from "@/entities/wedding/model";
import { isCoverPhoto, isVillaSamplePhoto } from "@/features/constructor/lib/cover-photo";
import { placeCover } from "@/features/constructor/lib/cover-layout";
import s from "./villa-cover.module.css";

type Pair = { first: string; second: string };
type Props = Pair & {
  dateText: string; date: string; place?: string; language: LanguageCode;
  image?: string | null; mobileImage?: string | null;
  coverFocusDesktop?: CoverFocus | null; coverFocusMobile?: CoverFocus | null;
  compact?: boolean; coverLayout?: CoverLayoutCode; postWedding?: boolean;
  intro?: boolean; introKey?: string; invitationHref?: string; rsvpHref?: string;
};

const words = {
  RU: {
    title: "Приглашение на свадьбу", and: "и", photo: "Фотография пары", after: "Спасибо, что были рядом!",
    personal: "Личное приглашение", open: "Открыть приглашение", skip: "Пропустить",
    scroll: "Листайте, чтобы узнать детали",
  },
  EN: {
    title: "Wedding invitation", and: "and", photo: "Portrait of the couple", after: "Thank you for being with us!",
    personal: "A personal invitation", open: "Open invitation", skip: "Skip",
    scroll: "Scroll for details",
  },
  ZH: {
    title: "婚礼邀请函", and: "与", photo: "新人合照", after: "感谢您的到来！",
    personal: "专属邀请函", open: "打开邀请函", skip: "跳过", scroll: "向下滑动查看详情",
  },
};

const graphemes = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("und", { granularity: "grapheme" }) : null;

function initial(name: string) {
  const clean = name.trim();
  return graphemes?.segment(clean).containing(0)?.segment ?? Array.from(clean)[0] ?? "";
}

export function VillaMonogram({ first, second }: Pair) {
  const left = initial(first);
  const right = initial(second);
  return <span aria-hidden="true" className={s.monogram}>{left}{left && right && <i>&amp;</i>}{right}</span>;
}

// Only reduce the display type for long names; mobile body text and the
// default 43 px headline never inherit the catalogue's miniature sizing.
function nameScale({ first, second }: Pair) {
  const length = (name: string) => Array.from(name).reduce((size, char) =>
    size + (/[\p{Script=Han}ЖМШЩЫЮW]/iu.test(char) ? 1.55 : /[\s'.’il]/.test(char) ? .5 : 1), 0);
  return Math.min(1, 11 / Math.max(1, length(first), length(second)));
}

function Names({ first, second, language }: Pair & { language: LanguageCode }) {
  return <>{first && <span dir="auto">{first}</span>}{first && second && <> <i>{words[language].and}</i> </>}
    {second && <span dir="auto">{second}</span>}</>;
}

// The editor marks a safe rectangle in the original image, not a CSS offset.
// Reuse its crop calculation, then also check the curved top of the arch.
function placePortrait(photo: HTMLImageElement, frame: HTMLElement, focus: CoverFocus | null) {
  photo.style.removeProperty("object-fit");
  photo.style.removeProperty("object-position");
  photo.style.removeProperty("padding-top");
  const width = frame.clientWidth;
  const height = frame.clientHeight;
  if (!focus || !width || !height) return;
  const image = { width: photo.naturalWidth, height: photo.naturalHeight };
  const placement = placeCover({
    layout: "AUTO", compact: true, caption: { width: 0, height: 0 }, focus, image, frame: { width, height },
  });
  const archTop = (radius: number) => .35 * (1 - Math.sqrt(Math.max(0, 1 - radius * radius)));
  if ("cropX" in placement) {
    const { cropX, cropY } = placement;
    const scale = Math.max(width / image.width, height / image.height);
    const x = (sourceX: number) => (sourceX * image.width * scale - (image.width * scale - width) * cropX) / width;
    const top = (focus.y * image.height * scale - (image.height * scale - height) * cropY) / height;
    const radius = Math.max(1 - 2 * x(focus.x), 2 * x(focus.x + focus.width) - 1);
    if (top >= archTop(radius)) {
      photo.style.objectPosition = cropX * 100 + "% " + cropY * 100 + "%";
      return;
    }
  }
  // An edge-to-edge or very high mark cannot safely be cropped. Fit the
  // entire file on the same paper, lowering it just enough to clear the arc.
  const inset = archTop(Math.max(1 - 2 * focus.x, 2 * (focus.x + focus.width) - 1));
  photo.style.objectFit = "contain";
  photo.style.objectPosition = "50% 100%";
  photo.style.paddingTop = Math.ceil(height * Math.max(0, inset - focus.y) / (1 - focus.y)) + "px";
}

// Do not accept design-board samples even if an old draft contains a
// cache-busted URL to one. The public theme ships only its original SVGs.
function portraitSource(value: string | null | undefined) {
  return isCoverPhoto(value) && !isVillaSamplePhoto(value) ? value : null;
}

function VillaPortrait({ image, mobileImage, coverFocusDesktop, coverFocusMobile, language, compact }: Props) {
  const mask = useRef<HTMLSpanElement>(null);
  const primary = portraitSource(image);
  const phone = portraitSource(mobileImage);
  const src = primary || phone;
  const alternate = phone && phone !== src ? phone : undefined;

  useLayoutEffect(() => {
    const pane = mask.current;
    const frame = pane?.parentElement;
    const photo = pane?.querySelector("img");
    if (!pane || !frame || !photo || !src) return;
    const measure = () => {
      if (!photo.complete) return;
      if (!photo.naturalWidth || !photo.naturalHeight) {
        frame.dataset.villaFrame = "engraving";
        return;
      }
      frame.dataset.villaFrame = photo.naturalWidth / photo.naturalHeight > 1.2 ? "landscape" : "portrait";
      const usePhone = !primary || (alternate && photo.currentSrc && photo.currentSrc !== photo.src);
      placePortrait(photo, pane, cleanCoverFocus(usePhone ? coverFocusMobile : coverFocusDesktop));
    };
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(pane);
    photo.addEventListener("load", measure);
    photo.addEventListener("error", measure);
    measure();
    return () => {
      observer?.disconnect();
      photo.removeEventListener("load", measure);
      photo.removeEventListener("error", measure);
    };
  }, [src, primary, alternate, coverFocusDesktop, coverFocusMobile]);

  return <span className={s.frame} data-villa-frame={src ? "portrait" : "engraving"}>
    <span ref={mask} className={s.mask}>
      {src && <picture data-cover-portrait="true">
        {alternate && <source media="(max-width: 700px)" srcSet={alternate}/>}
        <Image src={src} alt={compact ? "" : words[language].photo} width={800} height={1000} unoptimized
          loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"}/>
      </picture>}
    </span>
  </span>;
}

const motionPreference = "(prefers-reduced-motion: reduce)";
function watchMotion(notify: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

// Never cover the static server response, personal anchors or a resumed visit.
// A preview without a stable public key replays when explicitly reopened.
function canOpen(key?: string) {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal ||
    window.matchMedia(motionPreference).matches || (key && window.location.hash)) return false;
  try { return !key || !sessionStorage.getItem(key); }
  catch { return true; }
}

function VillaEnvelope({ first, second, language, dateText, introKey, heading }: Pick<Props,
  "first" | "second" | "language" | "dateText" | "introKey"> & { heading: RefObject<HTMLHeadingElement | null> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const key = introKey ? "vowly:villa:opened:" + introKey : undefined;
  const allowed = useSyncExternalStore(watchMotion, () => canOpen(key), () => false);
  const [phase, setPhase] = useState<"closed" | "opening" | "done">("closed");
  const visible = allowed && phase !== "done";
  const t = words[language];

  const enter = useCallback(() => {
    if (!dialog.current?.open) return;
    dialog.current.close();
    try { if (key) sessionStorage.setItem(key, "1"); } catch { /* Private mode. */ }
    setPhase("done");
    heading.current?.focus({ preventScroll: true });
  }, [key, heading]);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!visible || !node) return;
    node.showModal();
    window.addEventListener("hashchange", enter);
    return () => {
      window.removeEventListener("hashchange", enter);
      node.close();
    };
  }, [visible, enter]);

  useEffect(() => {
    if (phase !== "opening" || !visible) return;
    const timer = window.setTimeout(enter, 1250);
    return () => window.clearTimeout(timer);
  }, [phase, visible, enter]);

  if (!visible) return null;
  return <dialog ref={dialog} className={s.intro} data-villa-intro={phase} aria-label={t.personal}
    onCancel={(event) => { event.preventDefault(); enter(); }}
    onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); enter(); } }}>
    <div className={s.packet}>
      <span className={s.eyebrow}>{t.personal}</span>
      <button type="button" className={s.trigger} data-villa-open="" aria-disabled={phase === "opening"}
        onClick={() => { if (phase === "closed") setPhase("opening"); }}>
        <span className={s.envelope} aria-hidden="true">
          <span className={s.letter} data-villa-letter="">
            <VillaMonogram first={first} second={second}/>
            <span>{t.title}</span>
            <span className={s.signature}><Names first={first} second={second} language={language}/></span>
          </span>
          <span className={s.pocket}/>
          <span className={s.flap}/>
          <span className={s.seal} data-villa-seal=""><VillaMonogram first={first} second={second}/></span>
        </span>
        <span className={s.action}>{t.open}</span>
      </button>
      <span className={s.postmark}>{dateText}</span>
      <button className={s.skip} type="button" data-villa-skip="" onClick={enter}>{t.skip}</button>
    </div>
  </dialog>;
}

export function VillaCover(props: Props) {
  const { first, second, language, date, dateText, invitationHref, rsvpHref, compact, postWedding, intro, introKey } = props;
  const heading = useRef<HTMLHeadingElement>(null);
  const t = words[language];
  const title = postWedding ? t.after : t.title;
  const Wrap = compact ? "span" : "div";
  const Title = compact ? "span" : "h1";
  const href = invitationHref || (!postWedding ? rsvpHref : undefined);
  const stamp = date ? (language === "ZH" ? date.split("-") : date.split("-").reverse()).join(" / ") : dateText;

  return <Wrap data-invitation-cover="villa-toscana" data-compact={compact || undefined} className={s.cover}
    lang={language === "ZH" ? "zh-CN" : language.toLowerCase()}
    style={{ "--villa-name-scale": nameScale(props) } as CSSProperties}>
    {intro && !compact && !postWedding && <VillaEnvelope key={introKey} first={first} second={second}
      language={language} dateText={dateText} introKey={introKey} heading={heading}/>}
    <Wrap className={s.hero}>
      {!compact && <Wrap className={s.top}><VillaMonogram first={first} second={second}/></Wrap>}
      <Wrap className={s.composition}>
        <VillaPortrait {...props}/>
        <Wrap className={s.copy}>
          {(first || second) && <span className={s.eyebrow}>{title}</span>}
          <Title ref={compact ? undefined : heading} className={s.names} tabIndex={compact ? undefined : -1}>
            {first || second ? <Names first={first} second={second} language={language}/> : title}
          </Title>
          <time className={s.date} dateTime={date || undefined} aria-label={dateText}>{stamp}</time>
          {!compact && <span className={s.sprig} aria-hidden="true"/>}
        </Wrap>
      </Wrap>
      {!compact && (href
        ? <a href={href} data-villa-scroll="" className={s.scroll}>{t.scroll}</a>
        : <span className={s.scroll}>{t.scroll}</span>)}
    </Wrap>
  </Wrap>;
}
