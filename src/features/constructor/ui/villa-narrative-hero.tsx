"use client";

import Image from "next/image";
import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type CSSProperties, type RefObject,
} from "react";
import { cleanCoverFocus, type CoverFocus, type CoverLayoutCode, type LanguageCode } from "@/entities/wedding/model";
import { placeCover } from "@/features/constructor/lib/cover-layout";
import { isCoverPhoto, isVillaSamplePhoto } from "@/features/constructor/lib/cover-photo";
import s from "./villa-narrative-hero.module.css";

type Pair = { first: string; second: string };
export type VillaNarrativeHeroProps = Pair & {
  id?: string;
  language: LanguageCode;
  date: string;
  dateText: string;
  place?: string;
  greeting?: string;
  image?: string | null;
  mobileImage?: string | null;
  coverFocusDesktop?: CoverFocus | null;
  coverFocusMobile?: CoverFocus | null;
  coverLayout?: CoverLayoutCode;
  compact?: boolean;
  postWedding?: boolean;
  intro?: boolean;
  introKey?: string;
  invitationHref?: string;
  rsvpHref?: string;
};

const copy = {
  RU: {
    title: "Приглашение на свадьбу", and: "и", photo: "Фотография пары", after: "Спасибо, что были рядом!",
    personal: "Личное приглашение", open: "Открыть приглашение", skip: "Пропустить", next: "Листайте, чтобы узнать детали",
    greeting: "Дорогие родные и друзья!",
  },
  EN: {
    title: "Wedding invitation", and: "and", photo: "Portrait of the couple", after: "Thank you for being with us!",
    personal: "A personal invitation", open: "Open invitation", skip: "Skip", next: "Scroll for details",
    greeting: "Dear family and friends!",
  },
  ZH: {
    title: "婚礼邀请函", and: "与", photo: "新人合照", after: "感谢您的到来！",
    personal: "专属邀请函", open: "打开邀请函", skip: "跳过", next: "向下滑动查看详情",
    greeting: "亲爱的家人和朋友们！",
  },
};

const graphemes = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("und", { granularity: "grapheme" }) : null;

function initial(name: string) {
  return graphemes?.segment(name).containing(0)?.segment ?? Array.from(name)[0] ?? "";
}

function nameScale(first: string, second: string, conjunction: string) {
  const size = (name: string) => Array.from(name).reduce((sum, char) =>
    sum + (/[\p{Script=Han}ЖМШЩЫЮW]/iu.test(char) ? 1.55 : /[\s'.’il]/.test(char) ? .45 : 1), 0);
  return Math.min(1, 10.1 / Math.max(1, size(first), size(second) + (first ? size(conjunction) + .4 : 0)));
}

// A live letterpress mark. The same geometry is struck in the wax and repeated on the stationery.
export function VillaNarrativeCrest({ first, second }: Pair) {
  const left = initial(first.trim());
  const right = initial(second.trim());
  const bough = <>
    <path d="M66 103C19 95 1 43 41 10M57 100C38 93 23 79 15 61" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round"/>
    <path d="M35 17C35 11 42 5 48 4C45 10 41 16 35 17ZM28 26C24 22 24 14 29 8C31 15 31 19 28 26ZM28 29C30 23 35 21 41 21C38 26 33 29 28 29ZM21 39C16 34 15 26 17 20C21 23 23 33 21 39ZM21 40C23 34 30 30 34 30C32 36 27 39 21 40ZM18 53C11 48 8 42 8 35C15 40 18 44 18 53ZM18 54C19 46 24 42 29 40C28 46 25 52 18 54ZM20 68C12 65 6 59 5 52C13 55 18 60 20 68ZM20 66C18 59 23 52 26 50C27 56 24 63 20 66ZM28 81C19 80 13 76 8 68C17 69 24 74 28 81ZM27 80C22 72 24 65 27 60C30 65 31 74 27 80ZM38 91C29 92 21 88 17 84C26 82 32 86 38 91ZM38 90C31 85 30 78 32 72C36 75 40 82 38 90ZM50 98C43 102 35 100 30 97C37 94 43 94 50 98ZM50 98C43 94 40 87 41 83C46 85 50 92 50 98Z"/>
    <circle cx="13" cy="33" r="1.7"/><circle cx="6" cy="47" r="1.5"/><circle cx="31" cy="54" r="1.6"/>
    <circle cx="12" cy="81" r="1.5"/><circle cx="26" cy="93" r="1.5"/>
  </>;
  return <span aria-hidden="true" className={s.crest} data-villa-crest="">
    <svg viewBox="0 0 120 108" fill="currentColor" focusable="false">
      {bough}<g transform="translate(120 0) scale(-1 1)">{bough}</g>
    </svg>
    <span>{left}{left && right && <b/>}{right}</span>
  </span>;
}

function photoSource(value?: string | null) {
  return isCoverPhoto(value) && !isVillaSamplePhoto(value) ? value : null;
}

// Keep the constructor's marked area inside the stone opening. Where object-fit:cover
// would cut a face at the crown, show the whole print within the arch instead.
function framePortrait(image: HTMLImageElement, pane: HTMLElement, focus: CoverFocus | null) {
  const width = pane.clientWidth;
  const height = pane.clientHeight;
  image.style.removeProperty("object-fit");
  image.style.removeProperty("object-position");
  delete pane.dataset.villaPrint;
  if (!width || !height || !focus) return;
  const original = { width: image.naturalWidth, height: image.naturalHeight };
  const placement = placeCover({
    frame: { width, height }, image: original, layout: "AUTO", focus, caption: { width: 0, height: 0 }, compact: true,
  });
  const archTop = (r: number) => .41 * (1 - Math.sqrt(Math.max(0, 1 - r * r)));
  if ("cropX" in placement) {
    const { cropX, cropY } = placement;
    const scale = Math.max(width / original.width, height / original.height);
    const x = (value: number) => (value * original.width * scale - (original.width * scale - width) * cropX) / width;
    const y = (focus.y * original.height * scale - (original.height * scale - height) * cropY) / height;
    const radius = Math.max(1 - 2 * x(focus.x), 2 * x(focus.x + focus.width) - 1);
    if (y >= archTop(radius)) {
      image.style.objectPosition = cropX * 100 + "% " + cropY * 100 + "%";
      return;
    }
  }
  // An uncroppable edge-to-edge selection becomes a real tipped-in print,
  // so its entire rectangle stays visible, including the corners.
  const scale = Math.min(width * .91 / original.width, height * .78 / original.height);
  pane.dataset.villaPrint = "";
  pane.style.setProperty("--print-width", original.width * scale + "px");
  pane.style.setProperty("--print-height", original.height * scale + "px");
}

function Vista({ first, second, language, image, mobileImage, coverFocusDesktop, coverFocusMobile, compact }: VillaNarrativeHeroProps) {
  const frame = useRef<HTMLSpanElement>(null);
  const primary = photoSource(image);
  const phone = photoSource(mobileImage);
  const source = primary || phone;
  const alternate = phone && phone !== source ? phone : undefined;

  useLayoutEffect(() => {
    const view = frame.current;
    const pane = view?.querySelector("picture");
    const photo = pane?.querySelector("img");
    const variant = pane?.querySelector("source");
    if (!view || !pane || !photo || !source) return;
    const measure = () => {
      // A phone-sized live preview can sit inside a desktop browser.
      const narrow = view.clientWidth <= 700;
      if (variant && matchMedia(variant.media).matches !== narrow) variant.media = narrow ? "all" : "not all";
      if (!photo.complete) return;
      if (!photo.naturalWidth || !photo.naturalHeight) {
        view.dataset.villaFrame = "engraving";
        return;
      }
      const ratio = photo.naturalWidth / photo.naturalHeight;
      view.dataset.villaFrame = ratio > 1.2 ? "landscape" : "portrait";
      view.style.setProperty("--portrait-aspect", String(ratio));
      const mobile = !primary || (alternate && narrow);
      framePortrait(photo, pane, cleanCoverFocus(mobile ? coverFocusMobile : coverFocusDesktop));
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(view);
    observer?.observe(pane);
    photo.addEventListener("load", measure);
    photo.addEventListener("error", measure);
    measure();
    return () => {
      observer?.disconnect();
      photo.removeEventListener("load", measure);
      photo.removeEventListener("error", measure);
    };
  }, [source, primary, alternate, coverFocusDesktop, coverFocusMobile]);

  return <span ref={frame} data-villa-frame={source ? "portrait" : "engraving"} className={s.vista}>
    <span className={s.vault}>
      <span className={s.mural} aria-hidden="true"/>
      <span className={s.cartouche}><VillaNarrativeCrest first={first} second={second}/></span>
      {source && <picture data-cover-portrait="true" className={s.portrait}>
        {alternate && <source media="(max-width: 700px)" srcSet={alternate}/>}
        <Image src={source} width={800} height={1000} unoptimized alt={compact ? "" : copy[language].photo}
          loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"}/>
      </picture>}
    </span>
  </span>;
}

const motionPreference = "(prefers-reduced-motion: reduce)";
const openingMs = 2320;
function watchMotion(notify: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function canShow(key?: string) {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal ||
    matchMedia(motionPreference).matches || (key && location.hash)) return false;
  try { return !key || !sessionStorage.getItem(key); }
  catch { return true; }
}

function InvitationLetter({ first, second, language, dateText, greeting, introKey, heading }: Pick<VillaNarrativeHeroProps,
  "first" | "second" | "language" | "dateText" | "introKey" | "greeting"> & { heading: RefObject<HTMLHeadingElement | null> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const key = introKey ? "vowly:villa:opened:" + introKey : undefined;
  const allowed = useSyncExternalStore(watchMotion, () => canShow(key), () => false);
  const [phase, setPhase] = useState<"closed" | "opening" | "done">("closed");
  const visible = allowed && phase !== "done";
  const t = copy[language];

  const enter = useCallback(() => {
    if (!dialog.current?.open) return;
    dialog.current.close();
    try { if (key) sessionStorage.setItem(key, "1"); } catch { /* Private browsing. */ }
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
    const timer = window.setTimeout(enter, openingMs);
    return () => window.clearTimeout(timer);
  }, [phase, visible, enter]);

  if (!visible) return null;
  return <dialog ref={dialog} data-villa-intro={phase} className={s.intro} aria-label={t.personal}
    style={{ "--passage": openingMs + "ms" } as CSSProperties}
    onCancel={(event) => { event.preventDefault(); enter(); }}
    onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); enter(); } }}>
    <div className={s.stage}>
      <div className={s.packet}>
        <span className={s.personal}>{t.personal}</span>
        <button type="button" className={s.trigger} data-villa-open="" aria-disabled={phase === "opening"}
          onClick={() => { if (phase === "closed") setPhase("opening"); }}>
          <span className={s.envelope} aria-hidden="true">
            <span className={s.letter} data-villa-letter="">
              <VillaNarrativeCrest first={first} second={second}/>
              <span className={s.salutation}>{greeting?.trim() || t.greeting}</span>
              <span className={s.landscape}/>
            </span>
            <span className={s.leftFold}/><span className={s.rightFold}/><span className={s.pocket}/>
            <span className={s.flap}><span><VillaNarrativeCrest first={first} second={second}/></span></span>
            <span className={s.seal} data-villa-seal=""><span><VillaNarrativeCrest first={first} second={second}/></span></span>
          </span>
          <span className={s.action}>{t.open}</span>
        </button>
        <span className={s.postmark}>{dateText}</span>
        <button type="button" data-villa-skip="" className={s.skip} onClick={enter}>{t.skip}</button>
      </div>
    </div>
  </dialog>;
}

export function VillaNarrativeHero(props: VillaNarrativeHeroProps) {
  const { id, language, date, dateText, place, compact, postWedding, intro, introKey, invitationHref, rsvpHref } = props;
  const first = props.first.trim();
  const second = props.second.trim();
  const heading = useRef<HTMLHeadingElement>(null);
  const t = copy[language];
  const title = postWedding ? t.after : t.title;
  const Wrap = compact ? "span" : "section";
  const Inscription = compact ? "span" : "div";
  const Title = compact ? "span" : "h1";
  const href = invitationHref || (!postWedding ? rsvpHref : undefined);

  return <Wrap data-invitation-cover="villa-toscana" data-villa-opening="" data-compact={compact || undefined}
    id={id} data-vowly-block={id && !compact ? "HERO" : undefined} tabIndex={id && !compact ? -1 : undefined}
    lang={language === "ZH" ? "zh-CN" : language.toLowerCase()} className={s.cover}
    style={{ "--pair-scale": nameScale(first, second, t.and) } as CSSProperties}>
    {intro && !compact && !postWedding && <InvitationLetter key={introKey} first={first} second={second} language={language}
      dateText={dateText} greeting={props.greeting} introKey={introKey} heading={heading}/>}
    <Vista {...props}/>
    <Inscription className={s.inscription}>
      {postWedding && (first || second) && <span className={s.after}>{title}</span>}
      <Title ref={compact ? undefined : heading} className={s.names} tabIndex={compact ? undefined : -1}>
        {first || second ? <>
          {first && <span dir="auto">{first}</span>}
          {first && second && " "}
          {second && <span>{first && <i>{t.and} </i>}<bdi>{second}</bdi></span>}
        </> : title}
      </Title>
      <span className={s.flourish} aria-hidden="true"/>
      <time dateTime={date || undefined} className={s.date}>{language === "RU" ? dateText.replace(/\sг\.$/, "") : dateText}</time>
      {!compact && place?.trim() && <span className={s.venue}>{place}</span>}
    </Inscription>
    {!compact && href && <a className={s.next} href={href} data-villa-scroll="" aria-label={t.next}>
      <svg viewBox="0 0 32 32" width="27" height="27" fill="none" aria-hidden="true">
        <path d="m8 13 8 7 8-7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </a>}
  </Wrap>;
}
