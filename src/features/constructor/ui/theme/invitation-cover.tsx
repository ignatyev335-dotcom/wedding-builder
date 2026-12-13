import type { CSSProperties } from "react";
import Image from "next/image";

import type { LanguageCode, ThemeCode } from "@/entities/wedding/model";
import { editorialThemes, getEditorialTheme, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import { AtelierA } from "./atelier-a";
import { AtelierB } from "./atelier-b";
import { AtelierC } from "./atelier-c";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { Keepsake } from "./illustrations";
import { invitationDay } from "./invitation-time";
import css from "./cover.module.css";

const covers = {
  CLASSIC: "letter",
  EDITORIAL: "in-frame",
  BOTANICAL: "garden-plan",
} as const;

export type CoverTheme = ThemeCode;
export function isCoverTheme(theme: ThemeCode): theme is CoverTheme {
  return editorialThemes.some((item) => item.code === theme);
}

const locale = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const noDate = { RU: "Дата свадьбы", EN: "Wedding date", ZH: "婚礼日期" };
const thanks = { RU: "Спасибо, что были с нами", EN: "Thank you for joining us", ZH: "感谢您的到来" };

type Slug = (typeof editorialThemes)[number]["slug"];
type CoverProps = {
  theme: ThemeCode | Slug | `vowly-${Slug}`;
  partnerOneName: string;
  partnerTwoName: string;
  weddingDate: string;
  ceremonyTime?: string;
  photo?: string | null;
  mobilePhoto?: string | null;
  language?: LanguageCode;
  postWedding?: boolean;
  compact?: boolean;
};

function nameSize(text: string) {
  // Support compound and wide names without locking the composition to a particular couple.
  const length = Array.from(text).reduce((sum, char) =>
    sum + (/[ЖМШЩЫЮW]/i.test(char) ? 1.28 : /[\sіli]/.test(char) ? .55 : 1), 0);
  return Math.min(1, Math.max(.31, 7.1 / Math.max(length, 1)));
}

/** Shared by the gallery, the live editor, the demo and the public link. */
export function InvitationCover({
  theme, partnerOneName, partnerTwoName, weddingDate, language = "RU", ceremonyTime,
  photo, mobilePhoto, compact = false, postWedding = false,
}: CoverProps) {
  const clean = theme.replace(/^vowly-/, "");
  const slug = clean === "in-frame" || clean === "EDITORIAL" ? covers.EDITORIAL
    : clean === "garden-plan" || clean === "BOTANICAL" ? covers.BOTANICAL : covers.CLASSIC;
  const isGarden = slug === "garden-plan";
  const isFilm = slug === "in-frame";
  const Heading = compact ? "span" : "h1";
  const Wrapper = compact ? "span" : "div";
  const selected = getEditorialTheme(clean) ?? editorialThemes.find((item) => item.code === clean);
  const portrait = !selected || isPhotoTheme(selected.code);
  const image = portrait ? photo || mobilePhoto : null;
  const first = partnerOneName.trim();
  const second = partnerTwoName.trim();
  const date = invitationDay(weddingDate);
  const dateText = date
    ? new Intl.DateTimeFormat(locale[language], {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
      }).format(date).replace(/\sг\.$/, "")
    : noDate[language];
  const weekday = date
    ? new Intl.DateTimeFormat(locale[language], { weekday: "long", timeZone: "UTC" }).format(date)
    : "";
  if (selected && !["CLASSIC", "EDITORIAL", "BOTANICAL"].includes(selected.code)) {
    const props = {
      theme: selected.code, first, second, dateText, weekday, compact,
      photo: portrait ? photo : null, mobilePhoto: portrait ? mobilePhoto : null, language, postWedding,
    };
    if (["SILK_RIBBON", "PEARL", "CITRUS", "VELVET", "BLOSSOM"].includes(selected.code)) {
      return <AtelierC {...props} weddingDate={weddingDate} ceremonyTime={ceremonyTime} />;
    }
    return ["MINIMAL", "BOHO", "MODERN", "ROMANTIC"].includes(selected.code)
      ? <AtelierA {...props} weddingDate={weddingDate} ceremonyTime={ceremonyTime} />
      : <AtelierB {...props} weddingDate={weddingDate} ceremonyTime={ceremonyTime} />;
  }
  const style = {
    "--name-fit": Math.min(nameSize(first), nameSize(second)),
  } as CSSProperties;
  const picture = image && (
    <picture className={css.photo} data-cover-portrait="true">
      {mobilePhoto && mobilePhoto !== image && (
        <source media="(max-width: 767px)" srcSet={mobilePhoto} />
      )}
      <Image src={image} alt="" width={1000} height={1400} unoptimized
        loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
    </picture>
  );

  return (
    <Wrapper
      className={[css.cover, isGarden ? css.garden : isFilm ? css.film : css.letter,
        compact && css.compact, image && css.withPhoto,
        Math.max(first.length, second.length) > 24 && css.extended,
      ].filter(Boolean).join(" ")}
      data-invitation-cover={slug}
      lang={locale[language]}
      style={style}
    >
      {isFilm && (
        <>
          {picture}
          <span className={css.exposure} aria-hidden="true" />
        </>
      )}
      <Wrapper className={css.stage}>
        {!isFilm && (
          <>
            <span className={css.print} aria-hidden="true" />
            <span className={css.light} aria-hidden="true" />
          </>
        )}
        <Wrapper className={css.typeset}>
          {isFilm && (
            <span className={css.mark} aria-hidden="true">
              {date ? weddingDate.split("-").reverse().join(" / ") : "∞"}
            </span>
          )}
          {!isFilm && (picture || <span className={css.ornament}><Keepsake theme={isGarden ? "BOTANICAL" : "CLASSIC"} /></span>)}
          <span className={css.kicker}>{postWedding ? thanks[language] : weddingCopy[language].invitation}</span>
          <Heading className={css.names}>
            <span dir="auto">{first}</span>
            {first && second && <i>&amp;</i>}
            <span dir="auto">{second}</span>
          </Heading>
          <span className={css.date}>
            {weekday && <span>{weekday}{ceremonyTime && !postWedding && !compact ? " · " + ceremonyTime.slice(0, 5) : ""}</span>}
            <time dateTime={date ? weddingDate : undefined}>{dateText}</time>
          </span>
        </Wrapper>
      </Wrapper>
    </Wrapper>
  );
}
