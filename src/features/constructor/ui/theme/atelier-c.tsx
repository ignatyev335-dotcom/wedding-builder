import Image from "next/image";
import type { CSSProperties } from "react";

import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import css from "./atelier-c.module.css";

type AtelierCProps = {
  theme: string;
  first: string;
  second: string;
  dateText: string;
  weekday: string;
  ceremonyTime?: string;
  weddingDate?: string;
  compact: boolean;
  photo?: string | null;
  mobilePhoto?: string | null;
  language: "RU" | "EN" | "ZH";
  postWedding: boolean;
};

const collection = {
  SILK_RIBBON: { slug: "silk-ribbon", style: css.silk },
  PEARL: { slug: "pearl-vows", style: css.pearl },
  CITRUS: { slug: "citrus-villa", style: css.citrus },
  VELVET: { slug: "velvet-evening", style: css.velvet },
  BLOSSOM: { slug: "blossom-letter", style: css.blossom },
};
const locale = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const thanks = { RU: "Спасибо, что были с нами", EN: "Thank you for joining us", ZH: "感谢您的到来" };

function measure(name: string) {
  return Array.from(name.normalize()).reduce((size, glyph) => {
    if (/[\p{Mark}\u200d]/u.test(glyph)) return size;
    if (/[\s.'’ilІ]/u.test(glyph)) return size + .48;
    if (/[WШЩЖ]/u.test(glyph)) return size + 2.08;
    if (/[МЫЮФmw]/u.test(glyph)) return size + 1.55;
    if (/[жмшщыю]/u.test(glyph) || /\p{Lu}/u.test(glyph)) return size + 1.25;
    if (/[\p{Script=Han}\p{Extended_Pictographic}]/u.test(glyph)) return size + 1.82;
    return size + 1;
  }, 0);
}

/** Blank drafts have an engraved landscape, never a stand-in photograph of a different couple. */
export function AtelierC({
  theme, first, second, dateText, weekday, weddingDate, ceremonyTime, compact,
  photo, mobilePhoto, language, postWedding,
}: AtelierCProps) {
  const { slug, style } = collection[theme as keyof typeof collection] ?? collection.SILK_RIBBON;
  const Wrapper = compact ? "span" : "div";
  const Heading = compact ? "span" : "h1";
  const image = photo || mobilePhoto;
  const firstWidth = measure(first);
  const secondWidth = measure(second);
  const longest = Math.max(1, firstWidth, secondWidth);
  const total = Math.max(1, firstWidth + secondWidth + (first && second ? 1.85 : 0));
  const fit = {
    "--pair": Math.min(1, 13 / total),
    "--single": Math.min(1, 7.3 / longest),
    "--minimum": Math.min(.38, 17.5 / longest),
  } as CSSProperties;
  const day = [weekday, !compact && !postWedding && ceremonyTime?.slice(0, 5)].filter(Boolean).join(" · ");

  return (
    <Wrapper className={[css.cover, style, compact && css.compact,
      total > 23 && css.extended].filter(Boolean).join(" ")}
      data-invitation-cover={slug} style={fit} lang={locale[language]}>
      <Wrapper className={css.plate}>
        <span className={css.mount}>
          {image ? (
            <picture data-cover-portrait="true" className={css.photo}>
              {mobilePhoto && mobilePhoto !== image && <source media="(max-width: 767px)" srcSet={mobilePhoto} />}
              <Image src={image} alt="" width={1000} height={1250} unoptimized
                loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
            </picture>
          ) : <span aria-hidden="true" className={css.engraving} />}
        </span>
        <span aria-hidden="true" className={css.ornament} />
        <span className={css.caption}>{postWedding ? thanks[language] : weddingCopy[language].invitation}</span>
        <Heading className={css.names}>
          {first && <span dir="auto">{first}</span>}
          {first && second && <i>{language === "ZH" ? "与" : language === "RU" && theme === "BLOSSOM" ? "и" : "&"}</i>}
          {second && <span dir="auto">{second}</span>}
        </Heading>
        <span className={css.date}>
          <time dateTime={weekday ? weddingDate : undefined}>{dateText}</time>
          {day && <span>{day}</span>}
        </span>
      </Wrapper>
    </Wrapper>
  );
}
