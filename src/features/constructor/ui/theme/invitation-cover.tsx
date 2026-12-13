import type { CSSProperties } from "react";
import Image from "next/image";

import type { LanguageCode, ThemeCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { GardenBorder, LetterMark, WaxSeal } from "./illustrations";
import { invitationDay } from "./invitation-time";
import css from "./cover.module.css";

const covers = {
  CLASSIC: "letter",
  EDITORIAL: "in-frame",
  BOTANICAL: "garden-plan",
} as const;

export type CoverTheme = keyof typeof covers;
export function isCoverTheme(theme: ThemeCode): theme is CoverTheme {
  return Object.prototype.hasOwnProperty.call(covers, theme);
}

const locale = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const noDate = { RU: "Дата свадьбы", EN: "Wedding date", ZH: "婚礼日期" };
const thanks = { RU: "Спасибо, что были с нами", EN: "Thank you for joining us", ZH: "感谢您的到来" };

type CoverProps = {
  theme: ThemeCode | (typeof covers)[CoverTheme];
  partnerOneName: string;
  partnerTwoName: string;
  weddingDate: string;
  photo?: string | null;
  mobilePhoto?: string | null;
  language?: LanguageCode;
  postWedding?: boolean;
  compact?: boolean;
};

function nameSize(text: string) {
  // Reserve width for large Cyrillic capitals; compound names can still break.
  const length = Array.from(text).length;
  return Math.min(1, Math.max(0.33, 7.4 / Math.max(length, 1)));
}

/** The gallery, editing canvas and guest page share this one cover renderer. */
export function InvitationCover({
  theme, partnerOneName, partnerTwoName, weddingDate, language = "RU",
  photo, mobilePhoto, compact = false, postWedding = false,
}: CoverProps) {
  const slug = theme === "in-frame" || theme === "EDITORIAL" ? covers.EDITORIAL
    : theme === "garden-plan" || theme === "BOTANICAL" ? covers.BOTANICAL : covers.CLASSIC;
  const isGarden = slug === "garden-plan";
  const isLetter = slug === "letter";
  const isFilm = slug === "in-frame";
  const Heading = compact ? "span" : "h1";
  const Picture = compact ? "span" : "div";
  const image = photo || mobilePhoto;
  const first = partnerOneName.trim();
  const second = partnerTwoName.trim();
  const monogram = [first, second].map((s) => Array.from(s)[0]?.toLocaleUpperCase()).filter(Boolean).join(" ");
  const date = invitationDay(weddingDate);
  const dateText = date
    ? new Intl.DateTimeFormat(locale[language], {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
      }).format(date).replace(/\sг\.$/, "")
    : noDate[language];
  const weekday = date
    ? new Intl.DateTimeFormat(locale[language], { weekday: "long", timeZone: "UTC" }).format(date)
    : "";
  const style = {
    "--name-fit": Math.min(nameSize(first), nameSize(second)),
  } as CSSProperties;
  const picture = image && (
    <picture className={css.photo}>
      {mobilePhoto && mobilePhoto !== image && (
        <source media="(max-width: 767px)" srcSet={mobilePhoto} />
      )}
      <Image src={image} alt="" width={1000} height={1400} unoptimized
        loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
    </picture>
  );

  return (
    <Picture
      className={[css.cover, isGarden ? css.garden : isLetter ? css.letter : css.film,
        compact && css.compact, image && css.withPhoto].filter(Boolean).join(" ")}
      data-invitation-cover={slug}
      lang={locale[language]}
      style={style}
    >
      {isFilm && (
        <>
          {picture}
          <span className={css.viewfinder} aria-hidden="true"><i /><i /><i /><i /></span>
        </>
      )}
      <Picture className={css.stage}>
        {isGarden && (
          <>
            <GardenBorder className={css.botanical} />
            {picture}
          </>
        )}
        {isLetter && (
          <>
            <span className={css.stationery} aria-hidden="true" />
            <span className={css.postage}>
              <LetterMark year={date ? weddingDate.slice(0, 4) : ""} withPhoto={Boolean(image)} />
              {picture}
            </span>
          </>
        )}
        <Picture className={css.typeset}>
          <span className={css.kicker}>{postWedding ? thanks[language] : weddingCopy[language].invitation}</span>
          <Heading className={css.names}>
            <span dir="auto">{first}</span>
            {first && second && <i>&amp;</i>}
            <span dir="auto">{second}</span>
          </Heading>
          <span className={css.date}>
            {weekday && <span>{weekday}</span>}
            <time dateTime={date ? weddingDate : undefined}>{dateText}</time>
          </span>
        </Picture>
        {isLetter && (
          <span className={css.envelope} aria-hidden="true">
            <span className={css.fold} />
            <span className={css.seal}><WaxSeal /><span>{monogram}</span></span>
          </span>
        )}
      </Picture>
    </Picture>
  );
}
