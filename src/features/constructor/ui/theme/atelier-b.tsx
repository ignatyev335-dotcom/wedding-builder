import Image from "next/image";
import type { CoverLayoutCode, FontCode } from "@/entities/wedding/model";
import type { CSSProperties } from "react";

import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import css from "./atelier-b.module.css";

type AtelierBProps = {
  theme: string;
  first: string;
  second: string;
  dateText: string;
  weekday: string;
  ceremonyTime?: string;
  weddingDate?: string;
  compact: boolean;
  coverFont?: FontCode | null;
  coverLayout?: CoverLayoutCode;
  photo?: string | null;
  mobilePhoto?: string | null;
  language: "RU" | "EN" | "ZH";
  postWedding: boolean;
};

const locales = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const thanks = { RU: "Спасибо, что были с нами", EN: "Thank you for joining us", ZH: "感谢您的到来" };
const conjunction = { RU: "и", EN: "&", ZH: "与" };

// Approximate the printed width rather than counting UTF-16 code units. Compound
// names wrap below a readable threshold; the shorter name stays at the same size.
function measure(value: string) {
  return Array.from(value).reduce((width, letter) => {
    if (/\p{Mark}/u.test(letter)) return width;
    if (/[\s.'’ilІ]/u.test(letter)) return width + 0.48;
    if (/[WШЩЖ]/u.test(letter)) return width + 2.08;
    if (/[МЫЮФmw]/u.test(letter)) return width + 1.55;
    if (/[жмшщыю]/u.test(letter) || /\p{Lu}/u.test(letter)) return width + 1.25;
    if (/[\p{Script=Han}\p{Extended_Pictographic}]/u.test(letter)) return width + 1.82;
    return width + 1;
  }, 0);
}

/** A small edelweiss cancellation printed over the upper corner of the postcard. */
function Edelweiss() {
  return (
    <svg viewBox="0 0 102 102" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="51" cy="51" r="48" strokeWidth="1.7" />
      <circle cx="51" cy="51" r="43" strokeDasharray="1 3" strokeWidth="1.5" />
      <circle cx="51" cy="51" r="38" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
        <path key={n} transform={`rotate(${n * 45} 51 51)`}
          d={n % 2 === 0
            ? "M51 17Q39 32 51 43Q63 32 51 17ZM51 27v16"
            : "M51 23Q39 36 51 43Q63 36 51 23ZM51 32v11"}
          strokeWidth="1.75" />
      ))}
      <circle cx="51" cy="51" r="5" fill="currentColor" />
    </svg>
  );
}

export function AtelierB({
  theme, first, second, dateText, weekday, weddingDate, ceremonyTime, compact, photo, mobilePhoto, language, postWedding,
  coverFont, coverLayout,
}: AtelierBProps) {
  const slug = theme === "CINEMA" || theme === "midnight" ? "midnight"
    : theme === "PORCELAIN" || theme === "porcelain" ? "porcelain" : "alpine";
  const alpine = slug === "alpine";
  const Heading = compact ? "span" : "h1";
  const Wrapper = compact ? "span" : "div";
  const image = photo || mobilePhoto;
  const length = Math.max(1, measure(first), measure(second));
  // Montserrat is wider than the engraved serif, especially in Cyrillic.
  const target = slug === "midnight" ? 6.45 : alpine ? 5.61 : coverFont === "MONTSERRAT" ? 5.55 : 6.8;
  const floor = Math.min(0.37, 19 / length);
  const props = { ...getCoverFontStyle(coverFont), "--fit": Math.max(floor, Math.min(1, target / length)) } as CSSProperties;
  const day = [weekday, !compact && !postWedding && ceremonyTime?.slice(0, 5)].filter(Boolean).join(" · ");

  return (
    <Wrapper
      data-invitation-cover={slug}
      data-art-layout={coverLayout}
      data-cover-font={coverFont}
      lang={locales[language]}
      className={[css.cover, css[slug], compact && css.compact, image && css.portrait,
        length > 17 && css.long].filter(Boolean).join(" ")}
      style={props}
    >
      <Wrapper className={css.plate}>
        <span className={css.art} aria-hidden="true" />
        {(alpine || image) && (
          <span className={css.imprint} aria-hidden="true">
            {image ? (
              <picture data-cover-portrait="true" className={css.image}>
                {mobilePhoto && mobilePhoto !== image && <source media="(max-width: 767px)" srcSet={mobilePhoto} />}
                <Image src={image} alt="" width={620} height={620} unoptimized
                  loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
              </picture>
            ) : <Edelweiss />}
            {alpine && (
              <svg className={css.postmark} viewBox="0 0 118 36" fill="none" stroke="currentColor" aria-hidden="true">
                {[0, 1, 2, 3].map((n) => (
                  <path key={n} transform={`translate(0 ${n * 7})`} d="M1 7Q16 -3 32 7T64 7T96 7T128 7" strokeWidth="1.5" />
                ))}
              </svg>
            )}
          </span>
        )}
        <Wrapper className={css.lettering}>
          <span className={css.caption}>{postWedding ? thanks[language] : weddingCopy[language].invitation}</span>
          <Heading className={css.names}>
            {first && <span dir="auto">{first}</span>}
            {first && second && <i>{language === "ZH" || slug === "porcelain" ? conjunction[language] : "&"}</i>}
            {second && <span dir="auto">{second}</span>}
          </Heading>
          <span className={css.date}>
            <time dateTime={weekday ? weddingDate : undefined}>{dateText}</time>
            {day && <span className={css.day}>{day}</span>}
          </span>
        </Wrapper>
      </Wrapper>
    </Wrapper>
  );
}
