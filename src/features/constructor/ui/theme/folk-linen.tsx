import type { CSSProperties } from "react";
import Image from "next/image";
import type { CoverFocus, CoverLayoutCode, FontCode, LanguageCode } from "@/entities/wedding/model";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import { CoverPlacement } from "./cover-placement";
import s from "./folk-linen.module.css";

export const folkLinenEdition = s.edition;

const copy = {
  RU: { join: "и", title: "Приглашение на свадьбу", after: "Спасибо, что были с нами", alt: "Фотография пары" },
  EN: { join: "&", title: "A wedding invitation", after: "Thank you for joining us", alt: "Portrait of the couple" },
  ZH: { join: "与", title: "婚礼邀请函", after: "感谢您的到来", alt: "新人合照" },
};

type Props = {
  first: string; second: string; dateText: string; weddingDate: string; language: LanguageCode;
  photo?: string | null; mobilePhoto?: string | null; coverFocusDesktop?: CoverFocus | null; coverFocusMobile?: CoverFocus | null;
  coverFont?: FontCode | null; coverLayout?: CoverLayoutCode;
  venueName?: string; compact?: boolean; postWedding?: boolean;
};

function focusPoint(box?: CoverFocus | null) {
  if (!box) return "50% 50%";
  return [box.x + box.width / 2, box.y + box.height / 2]
    .map(value => Math.min(1, Math.max(0, value)) * 100 + "%").join(" ");
}

function nameWidth(name: string) {
  return Array.from(name).reduce((sum, ch) =>
    sum + (/[ЖМШЩЫЮW\p{Script=Han}]/iu.test(ch) ? 1.6 : /[\s'’il]/.test(ch) ? .55 : 1), 0);
}

const sample = (src?: string | null) => src?.split("?", 1)[0] === "/vowly/folk-linen/portrait.webp";

export function FolkLinen({
  first, second, dateText, weddingDate, language, photo, mobilePhoto, coverFocusDesktop, coverFocusMobile,
  coverFont, coverLayout = "AUTO", venueName, compact = false, postWedding = false,
}: Props) {
  const t = copy[language];
  const Wrapper = compact ? "span" : "div";
  const Title = compact ? "span" : "h1";
  const image = photo || mobilePhoto;
  const mobile = mobilePhoto && mobilePhoto !== image ? mobilePhoto : undefined;
  const focus = photo ? coverFocusDesktop : coverFocusMobile;
  const layout = coverLayout === "AUTO" ? "BELOW" : coverLayout;
  const wideFont = coverFont === "MONTSERRAT" || coverFont === "PLAYFAIR";
  const a = nameWidth(first);
  const b = nameWidth(second);
  const together = a + b + (a && b ? 1.5 : 0);
  const stacked = !!(a && b && together > (wideFont ? 9 : 12));
  const style = {
    ...getCoverFontStyle(coverFont),
    "--linen-fit": Math.min(1, Math.max(.29, (wideFont ? 7.6 : 9.5) / Math.max(1, stacked ? Math.max(a, b) : together))),
    "--linen-focus": focusPoint(focus),
    "--linen-focus-mobile": focusPoint(mobile ? coverFocusMobile : focus),
  } as CSSProperties;

  return (
    <Wrapper className={s.cover} data-invitation-cover="linen-vow" data-compact={compact || undefined}
      data-cover-layout={layout} data-art-layout={coverLayout} data-cover-font={coverFont}
      data-stock={sample(image) || undefined} data-stock-mobile={sample(mobile || image) || undefined}
      data-empty={!image || undefined} lang={language.toLowerCase()} style={style}>
      {/* The photograph and the embroidered lettering have their own cloth panels.
          Measure the selected source to unfold portraits beside the letter on wide screens. */}
      {image && !compact && <CoverPlacement layout="BELOW" compact={false} focus={focus} mobileFocus={coverFocusMobile} />}
      {image && (
        <picture className={s.portrait} data-cover-portrait="true">
          {mobile && <source media="(max-width: 767px)" srcSet={mobile} />}
          <Image src={image} alt={compact ? "" : t.alt} width={1122} height={1402} unoptimized
            loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
        </picture>
      )}
      <Wrapper className={s.letter} data-photo-content="">
        <span className={s.doves} aria-hidden="true" />
        {postWedding && <span className={s.thanks}>{t.after}</span>}
        <Title className={s.names} data-stacked={stacked || undefined}>
          {first && <span dir="auto">{first}</span>}
          {first && second && <i>{t.join}</i>}
          {second && <span dir="auto">{second}</span>}
          {!first && !second && <span className={s.blank}>{t.title}</span>}
        </Title>
        <time className={s.date} dateTime={weddingDate || undefined}>{dateText}</time>
        {venueName && !compact && !postWedding && <span className={s.venue} data-cover-venue="" dir="auto">{venueName}</span>}
      </Wrapper>
    </Wrapper>
  );
}
