import type { CSSProperties } from "react";
import Image from "next/image";
import type { LanguageCode, ThemeCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import base from "./photo-hero.module.css";
import classics from "./photo-classics.module.css";
import modern from "./photo-modern.module.css";
import editorial from "./photo-editorial.module.css";

const locales = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const thanks = { RU: "Спасибо, что были с нами", EN: "Thank you for joining us", ZH: "感谢您的到来" };

type Props = {
  code: ThemeCode; slug: string; first: string; second: string;
  photo?: string | null; mobilePhoto?: string | null;
  dateText: string; day?: string; weddingDate?: string; ceremonyTime?: string;
  venueName?: string; language: LanguageCode; postWedding: boolean; compact: boolean; motion?: boolean;
};

function longestName(first: string, second: string) {
  return Math.max(1, ...[first, second].map((name) => [...name].reduce((length, ch) =>
    length + (/[\p{Script=Han}МШЩЖW]/u.test(ch) ? 1.45 : /[\s.'’il]/.test(ch) ? .52 : 1), 0)));
}

/** A photograph is the surface itself. No artwork may mask it into a card. */
export function PhotoHero({
  code, slug, first, second, photo, mobilePhoto, dateText, day, weddingDate,
  ceremonyTime, venueName, language, postWedding, compact, motion = false,
}: Props) {
  const Heading = compact ? "span" : "h1";
  const Wrap = compact ? "span" : "div";
  const image = photo || mobilePhoto;
  const length = longestName(first, second);
  const position = { "--photo-fit": Math.max(.68, Math.min(1, 13 / length)) } as CSSProperties;
  const variant = classics[code] || modern[code] || editorial[code] || "";
  const time = day && !postWedding ? ceremonyTime?.slice(0, 5) : "";
  return (
    <Wrap className={[base.hero,variant,compact && base.compact,!image && base.blank].filter(Boolean).join(" ")}
      data-invitation-cover={slug} data-photo-hero="" data-photo-variant={code}
      data-photo-motion={!compact && motion ? "true" : undefined}
      data-photo-compact={compact ? "true" : "false"} lang={locales[language]} style={position}>
      {image && (
        <picture className={base.photo} data-cover-portrait="true">
          {mobilePhoto && mobilePhoto !== image && <source media="(max-width:767px)" srcSet={mobilePhoto} />}
          <Image src={image} alt="" width={1400} height={1800} unoptimized
            loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
        </picture>
      )}
      <span className={base.shade} data-photo-shade="" aria-hidden="true" />
      {!compact && motion && <span className={base.glint} data-photo-glint="" aria-hidden="true" />}
      <Wrap className={base.content} data-photo-content="">
        <span className={base.kicker} data-photo-kicker="">
          {postWedding ? thanks[language] : weddingCopy[language].invitation}
        </span>
        <span className={base.accent} data-photo-accent="" aria-hidden="true" />
        <Heading className={base.names} data-photo-names="">
          {first && <span dir="auto">{first}</span>}
          {first && second && <i aria-hidden="true">&amp;</i>}
          {second && <span dir="auto">{second}</span>}
        </Heading>
        <span className={base.meta} data-photo-meta="">
          <time dateTime={day ? weddingDate : undefined}>{dateText}{!compact && time ? ` · ${time}` : ""}</time>
          {venueName && !postWedding && <span data-photo-venue="" data-cover-venue="" dir="auto">{venueName}</span>}
        </span>
      </Wrap>
    </Wrap>
  );
}
