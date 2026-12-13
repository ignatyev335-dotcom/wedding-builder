import type { CSSProperties } from "react";
import Image from "next/image";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import css from "./atelier-a.module.css";

export const atelierASurface = css.collection;

type AtelierAProps = {
  theme: string;
  first: string;
  second: string;
  dateText: string;
  weekday: string;
  weddingDate?: string;
  ceremonyTime?: string;
  compact: boolean;
  photo?: string | null;
  mobilePhoto?: string | null;
  language: "RU" | "EN" | "ZH";
  postWedding: boolean;
};

const designs = {
  MINIMAL: { slug: "white-space", skin: css.swiss },
  BOHO: { slug: "sunwoven", skin: css.woven },
  MODERN: { slug: "afterform", skin: css.form },
  ROMANTIC: { slug: "rose-noir", skin: css.rose },
};
const thanks = { RU: "Спасибо, что были с нами", EN: "Thank you for joining us", ZH: "感谢您的到来" };

// A conservative typographic measure for server rendering. Long or mixed-script
// names wrap rather than being clipped or replaced with initials.
function measure(name: string) {
  return Array.from(name.normalize()).reduce((size, glyph) => {
    if (/[\p{Mark}\u200d]/u.test(glyph)) return size;
    if (/[\sіliI'’.-]/.test(glyph)) return size + 0.35;
    if (/[жмшщыюфwm]/i.test(glyph)) return size + 0.91;
    if (/[\p{Script=Latin}\p{Script=Cyrillic}]/u.test(glyph)) return size + 0.64;
    return size + 1.04;
  }, 0);
}

/** Two interlocked wedding bands, drawn as rotated printer's hairlines. */
function Rings() {
  return (
    <svg aria-hidden="true" className={css.rings} viewBox="0 0 400 190" fill="none" stroke="currentColor">
      {[0, 1].map((side) => (
        <g key={side} transform={side ? "translate(400 0) scale(-1 1)" : undefined}>
          {Array.from({ length: 28 }, (_, n) => (
            <ellipse key={n} cx={110 + n * 1.16} cy={95} rx={107 - n * 1.28} ry={62 + n * 0.59}
              strokeWidth="1.7" transform={`rotate(${-28 + n * 2.2} 135 95)`} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** A floor of perspective lines and the receding portals of a gallery. */
function Arcade() {
  return (
    <svg aria-hidden="true" className={css.arcade} viewBox="0 0 600 365" fill="none" stroke="currentColor">
      <g className={css.portals} strokeWidth="1.7">
        {Array.from({ length: 24 }, (_, i) => {
          const scale = 1 - i * 0.031;
          const radius = 280 * scale;
          const x = 20 + i * 11.55;
          const y = 357 - i * 3.65;
          const spring = y - 64 * scale;
          return <path key={i} d={`M${x} ${y}V${spring}a${radius} ${radius} 0 0 1 ${2 * radius} 0V${y}Z`} />;
        })}
      </g>
      <path d="M20 357 288 273M580 357 445 273M300 357 366 273M160 357 327 273M440 357 406 273" />
      <circle className={css.orb} cx="366" cy="228" r="44" stroke="none" fill="currentColor" />
    </svg>
  );
}

export function AtelierA({
  theme, first, second, dateText, weekday, weddingDate, ceremonyTime, compact, photo, mobilePhoto, language, postWedding,
}: AtelierAProps) {
  const { slug, skin } = designs[theme as keyof typeof designs] ?? designs.MINIMAL;
  const Wrapper = compact ? "span" : "div";
  const Title = compact ? "span" : "h1";
  const source = photo || mobilePhoto;
  const longest = Math.max(measure(first), measure(second), 1);
  const titleSize = { "--name-units": longest.toFixed(2) } as CSSProperties;
  const caption = postWedding ? thanks[language] : weddingCopy[language].invitation;
  const portrait = source && (
    <picture data-cover-portrait="true" className={css.photo}>
      {mobilePhoto && source !== mobilePhoto && <source media="(max-width: 767px)" srcSet={mobilePhoto} />}
      <Image src={source} alt="" width={1000} height={1250} unoptimized
        loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
    </picture>
  );
  const names = (
    <Title className={css.names}>
      {first && <span dir="auto">{first}</span>}
      {first && second && <b>{theme === "MINIMAL" ? "+" : "&"}</b>}
      {second && <span dir="auto">{second}</span>}
    </Title>
  );
  const date = (
    <span className={css.date}>
      {weekday && <span>{weekday}</span>}
      <time dateTime={weekday ? weddingDate : undefined}>{dateText}</time>
      {!compact && !postWedding && ceremonyTime && <span>· {ceremonyTime}</span>}
    </span>
  );

  return (
    <Wrapper className={[css.print, skin, compact && css.small, source && css.withPortrait]
      .filter(Boolean).join(" ")} style={titleSize} data-invitation-cover={slug} lang={language.toLowerCase()}>
      <Wrapper className={css.paper}>
        {theme === "BOHO" ? (
          <>
            <span className={css.tapestry}>{portrait}</span>
            <span className={css.caption}>{caption}</span>
            {names}
            {date}
          </>
        ) : theme === "MODERN" ? (
          <>
            <span className={css.gallery}>{portrait}<Arcade /></span>
            <span className={css.caption}>{caption}</span>
            {names}
            {date}
          </>
        ) : theme === "ROMANTIC" ? (
          <Wrapper className={css.label}>
            {portrait}
            <span className={css.caption}>{caption}</span>
            {names}
            {date}
          </Wrapper>
        ) : (
          <>
            <span className={css.caption}>{caption}</span>
            {names}
            <span className={css.proof}><Rings />{portrait}</span>
            {date}
          </>
        )}
      </Wrapper>
    </Wrapper>
  );
}
