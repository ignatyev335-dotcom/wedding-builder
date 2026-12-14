import type { CSSProperties } from "react";
import Image from "next/image";
import type { CoverFocus, CoverLayoutCode, FontCode, LanguageCode } from "@/entities/wedding/model";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import { CoverPlacement } from "./cover-placement";
import s from "./folk-bloom.module.css";

export const folkBloomEdition = s.edition;

const copy = {
  RU: { join: "и", wedding: "Приглашение", thanks: "Спасибо, что были с нами", alt: "Фотография пары" },
  EN: { join: "&", wedding: "Wedding", thanks: "Thank you for joining us", alt: "Portrait of the couple" },
  ZH: { join: "与", wedding: "婚礼邀请函", thanks: "感谢您的到来", alt: "新人合照" },
};

type Props = {
  first: string;
  second: string;
  dateText: string;
  weddingDate: string;
  language: LanguageCode;
  photo?: string | null;
  mobilePhoto?: string | null;
  coverFocusDesktop?: CoverFocus | null;
  coverFocusMobile?: CoverFocus | null;
  coverFont?: FontCode | null;
  coverLayout?: CoverLayoutCode;
  venueName?: string;
  compact?: boolean;
  postWedding?: boolean;
};

// A brushwork flourish, not a second piece of text. The stems bracket the
// conjunction without changing how a screen reader pronounces the names.
function Tendril() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 74 24" fill="currentColor">
      <path d="M2 14C19 1 36 21 55 13C67 8 56 1 52 6C49 10 54 11 55 9M24 10C36 8 44 17 58 16C65 16 70 13 73 9" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round"/>
      <path d="M26 11Q16 7 11 4Q20 2 26 11M32 13Q21 12 16 20Q25 20 32 13M44 13Q36 11 34 3Q41 4 44 13M57 16Q46 18 42 23Q51 23 57 16Z"/>
      <circle cx="65" cy="8" r="2"/><circle cx="7" cy="17" r="1.4"/>
    </svg>
  );
}

function nameScale(name: string, font?: FontCode | null) {
  const size = [...name].reduce((n, ch) =>
    n + (/\p{Script=Han}/u.test(ch) ? 2 : /[МШЩЖЮW]/i.test(ch) ? 1.6 : /[\s'’il]/.test(ch) ? .55 : 1), 0);
  const target = font === "MONTSERRAT" || font === "PLAYFAIR" ? 5.5 : 6.7;
  return Math.min(1, Math.max(.32, target / Math.max(1, size)));
}

function position(focus?: CoverFocus | null) {
  if (!focus) return "50% 50%";
  return [focus.x + focus.width / 2, focus.y + focus.height / 2]
    .map((value) => Math.min(1, Math.max(0, value)) * 100 + "%").join(" ");
}

export function FolkBloom({
  first, second, dateText, weddingDate, language, photo, mobilePhoto, coverFocusDesktop, coverFocusMobile,
  coverFont, coverLayout = "AUTO", venueName, compact = false, postWedding = false,
}: Props) {
  const text = copy[language];
  const Wrapper = compact ? "span" : "div";
  const Title = compact ? "span" : "h1";
  const image = photo || mobilePhoto;
  const hasMobile = mobilePhoto && mobilePhoto !== image;
  const stock = !hasMobile && image?.split("?")[0] === "/vowly/folk-bloom/portrait.webp";
  const focus = photo ? coverFocusDesktop : coverFocusMobile;
  const style = {
    ...getCoverFontStyle(coverFont),
    "--bloom-fit": first || second
      ? Math.min(nameScale(first, coverFont), nameScale(second, coverFont))
      : nameScale(text.wedding, coverFont),
    "--bloom-focus": position(focus),
    "--bloom-focus-mobile": position(hasMobile ? coverFocusMobile : focus),
  } as CSSProperties;

  return (
    <Wrapper className={s.cover} data-invitation-cover="lacquer-roses" lang={language.toLowerCase()}
      data-compact={compact || undefined} data-art-layout={coverLayout} data-cover-layout={coverLayout}
      data-cover-font={coverFont} style={style}>
      {/* The lid and the painted inscription are always separate grid areas.
          Let the shared photo utility choose a side-by-side portrait only on
          wide screens. A hand-picked edge moves the inscription, never a face. */}
      {image && !compact && <CoverPlacement layout="BELOW" compact={false} focus={focus} mobileFocus={coverFocusMobile} />}
      {image ? (
        <picture className={s.portrait} data-cover-portrait="true" data-stock={stock || undefined}>
          {hasMobile && <source media="(max-width:767px)" srcSet={mobilePhoto} />}
          <Image src={image} alt={compact ? "" : text.alt} width={980} height={1225} unoptimized
            loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
        </picture>
      ) : <span className={s.unpainted} aria-hidden="true" />}

      <Wrapper className={s.lacquer}>
        <span className={s.spray} aria-hidden="true" />
        <span className={s.buds} aria-hidden="true" />
        <Wrapper className={s.label} data-photo-content="">
          {postWedding && !compact && <span className={s.thanks}>{text.thanks}</span>}
          <Title className={s.names} data-photo-names="">
            {first && <span dir="auto">{first}</span>}
            {first && second && <i><Tendril />{text.join}<Tendril /></i>}
            {second && <span dir="auto">{second}</span>}
            {!first && !second && <span>{text.wedding}</span>}
          </Title>
          <time dateTime={weddingDate || undefined}>{dateText}</time>
          {venueName && !postWedding && !compact && (
            <span className={s.venue} dir="auto" data-cover-venue="">{venueName}</span>
          )}
        </Wrapper>
      </Wrapper>
    </Wrapper>
  );
}
