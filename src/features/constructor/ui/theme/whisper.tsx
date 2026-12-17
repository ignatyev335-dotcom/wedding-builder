import type { CSSProperties } from "react";
import Image from "next/image";
import type { CoverFocus, LanguageCode } from "@/entities/wedding/model";
import s from "./whisper.module.css";

export const whisperArt = "/vowly/whisper/";

export function WhisperSprig({ className }: { className?: string }) {
  return (
    <svg className={className ?? s.sprig} viewBox="0 0 152 108" fill="none" focusable="false" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 102C40 75 78 49 136 15M28 85c11-15 17-28 17-42m7 25c11-2 23 0 35 6m-20-17c8-14 10-28 7-41m11 30c13-2 27 1 43-6m-22-9c2-9 5-18 10-23M35 79c15 0 24 7 28 15m30-30c7 3 12 9 14 15m13-54 21 5M49 73c6-11 5-16 0-19m24 0c15-1 26 5 35 11"/>
        <path d="M42 54c-8-4-10-10-5-14 4 2 6 6 5 14Zm2-1c9-4 12-10 9-14-5 2-8 7-9 14Zm29-23c-7-3-10-9-6-13 5 1 7 6 6 13Zm4-4c7-6 7-10 4-13-4 1-7 6-4 13Zm42 20c7 3 14 1 15-3-6-3-12-2-15 3ZM71 69c3 7 10 10 14 8-2-6-6-9-14-8Zm-15 19c-6 2-7 7-4 11 4 0 7-6 4-11Z"/>
        {[[45,40],[74,13],[116,7],[135,15],[142,30],[130,39],[110,66],[108,82],[87,75],[64,95],[95,67]].map(([x,y]) =>
          <path key={x+":"+y} d={`M${x} ${y}c-7 0-7-5-3-6 1-5 6-4 6 0 5 1 5 6-3 6Z`}/>)}
      </g>
    </svg>
  );
}

export function WhisperMapMotif() {
  return <svg className={s.mapMotif} viewBox="0 0 560 220" fill="none" aria-hidden="true">
    <g stroke="#c4bca7" strokeWidth="1.2">
      <path d="m22 85 146-24 47 58 100 8L462 39l74 30M19 141l162-37 59 68 87-10L535 113M65 193l135-55 71-91 94-27m-204 2 152 189m-173 3L101 26m242 173 121-74 27-93M209 16l147 47 28 62 110 67M19 54l86 24 23 50-42 45m296-146 13 40 77 17 58-19"/>
      <path opacity=".6" d="m21 104 172 5m-114-70 74 156m50-165 16 179m32-171 102 166m-18-170 99 105m-17-111 121 131M26 166l168 40m206-16 123 16M87 31l91 4 55 27L340 49m-22 135 71-3 59 33"/>
    </g>
    <path d="M324-6c47 44 31 63 9 83-40 41 28 60 43 79 9 11 16 30 3 71" stroke="#b3b69e" strokeWidth="6" opacity=".55"/>
    <path d="M282 99a13 13 0 0 0-13 13c0 12 13 24 13 24s13-12 13-24a13 13 0 0 0-13-13Z" fill="#777d61"/>
    <circle cx="282" cy="111" r="4" fill="#faf8ef"/>
  </svg>;
}

// Estimate the widest unbreakable name before web fonts load, including wide Cyrillic capitals.
function nameScale(first: string, second: string) {
  const widths = [first, second].flatMap(name => name.split(/[\s-]+/).map(word =>
    Array.from(word).reduce((sum, char) => sum + (
      /[ЖШЩЮМФЫW\u3400-\u9fff]/u.test(char) ? 1.04 :
      /[А-ЯЁA-Zжшщюмфыmw]/u.test(char) ? .77 : .51
    ), 0)
  ));
  return Math.min(22, 94 / Math.max(1, ...widths));
}

export function WhisperCover({first, second, dateText, date, place, language, image, mobileImage,
  compact, postWedding, framed, focusDesktop, focusMobile, replyTo}: {
  first: string; second: string; dateText: string; date: string; place?: string; language: LanguageCode;
  image?: string | null; mobileImage?: string | null; compact?: boolean; postWedding?: boolean;
  framed?: boolean; focusDesktop?: CoverFocus | null; focusMobile?: CoverFocus | null; replyTo?: string;
}) {
  const Heading = compact ? "span" : "h1";
  const Wrap = compact ? "span" : "div";
  const src = image || mobileImage;
  const mode = !src ? "stationery" : framed ? "frame" : "photo";
  const positioning = (focus?: CoverFocus | null) => focus ? `${(focus.x + focus.width / 2) * 100}% ${(focus.y + focus.height / 2) * 100}%` : "50% 42%";
  const label = {RU:"Будем рады видеть вас",EN:"We’d love to see you",ZH:"诚挚邀请您"}[language];
  const caption = postWedding
    ? {RU:"Наша свадьба", EN:"Our wedding", ZH:"我们的婚礼"}[language]
    : {RU:"Приглашение на свадьбу", EN:"Wedding invitation", ZH:"婚礼邀请函"}[language];
  return <Wrap data-invitation-cover="minimal-whisper" data-whisper-cover={mode} className={s.cover}
    data-whisper-compact={compact || undefined}
    style={{
      "--whisper-focus": positioning(focusDesktop),
      "--whisper-focus-mobile": positioning(focusMobile ?? focusDesktop),
      "--whisper-size": nameScale(first, second) + "cqi",
    } as CSSProperties}>
    {src && <Wrap className={s.print}>
      <picture className={s.portrait}>
        {mobileImage && mobileImage !== src && <source media="(max-width: 650px)" srcSet={mobileImage}/>}
        <Image src={src} alt="" width={700} height={880} unoptimized loading={compact ? "lazy" : "eager"} />
      </picture>
    </Wrap>}
    <Wrap className={s.typeset}>
      <span className={s.caption}>{caption}</span>
      <Heading className={s.names}>
        <span dir="auto">{first}</span>
        {first && second && <i>&amp;</i>}
        <span dir="auto">{second}</span>
      </Heading>
      <time dateTime={date || undefined}>{dateText}</time>
      {place && !compact && <span className={s.place}>{place}</span>}
      {!compact && (postWedding
        ? <span className={s.coverAction}>{{RU:"Спасибо, что были с нами",EN:"Thank you for joining us",ZH:"感谢您的到来"}[language]}</span>
        : replyTo ? <a className={s.coverAction} href={replyTo}>{label}</a> : <span className={s.coverAction}>{label}</span>)}
    </Wrap>
  </Wrap>;
}
