"use client";

import Image from "next/image";
import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cleanCoverFocus, type CoverFocus, type CoverLayoutCode, type FontCode, type LanguageCode } from "@/entities/wedding/model";
import { placeCover } from "@/features/constructor/lib/cover-layout";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import s from "./folk-frost.module.css";

export const folkFrostEdition = s.edition;

const copy = {
  RU: { open: "Растопить иней", close: "Вернуть иней", portrait: "Фотография пары", after: "Спасибо, что были с нами", invitation: "Приглашение на свадьбу", and: "и" },
  EN: { open: "Melt the frost", close: "Bring back the frost", portrait: "Portrait of the couple", after: "Thank you for joining us", invitation: "Wedding invitation", and: "&" },
  ZH: { open: "融化冰霜", close: "再现冰霜", portrait: "新人合照", after: "感谢您的到来", invitation: "婚礼邀请函", and: "与" },
};

type Props = {
  first: string; second: string; dateText: string; weddingDate: string; language: LanguageCode;
  photo?: string | null; mobilePhoto?: string | null;
  coverFocusDesktop?: CoverFocus | null; coverFocusMobile?: CoverFocus | null;
  coverFont?: FontCode | null; coverLayout?: CoverLayoutCode;
  venueName?: string; compact?: boolean; postWedding?: boolean;
};

// The caption has its own grid cell. Only crop a guest's photo if the marked
// rectangle fits in the glass. Otherwise keep it intact on a wash of its colours.
function FrostPortrait({ source, mobilePhoto, coverFocusDesktop, coverFocusMobile, compact, language }: Pick<
  Props, "mobilePhoto" | "coverFocusDesktop" | "coverFocusMobile" | "compact" | "language"
> & { source: string }) {
  const ref = useRef<HTMLPictureElement>(null);
  const mobile = mobilePhoto && mobilePhoto !== source ? mobilePhoto : undefined;
  const stock = source.split("?", 1)[0] === "/vowly/folk-frost/portrait.webp" && !mobile;
  useLayoutEffect(() => {
    const pane = ref.current;
    const image = pane?.querySelector("img");
    if (!pane || !image || stock) return;
    const measure = () => {
      const focus = cleanCoverFocus(image.currentSrc && image.currentSrc !== image.src ? coverFocusMobile : coverFocusDesktop);
      const placement = placeCover({
        layout: "AUTO", compact: true, focus, caption: { width: 0, height: 0 },
        frame: { width: pane.clientWidth, height: pane.clientHeight },
        image: { width: image.naturalWidth, height: image.naturalHeight },
      });
      if ("cropX" in placement) {
        pane.style.setProperty("--frost-fit", "cover");
        pane.style.setProperty("--frost-position", placement.cropX * 100 + "% " + placement.cropY * 100 + "%");
      } else {
        pane.style.removeProperty("--frost-fit");
        pane.style.removeProperty("--frost-position");
      }
    };
    const load = () => {
      if (image.complete && image.naturalWidth) {
        const wash = pane.parentElement?.querySelector("canvas");
        wash?.getContext("2d")?.drawImage(image, 0, 0, wash.width, wash.height);
      }
      measure();
    };
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(pane);
    image.addEventListener("load", load);
    load();
    return () => {
      image.removeEventListener("load", load);
      observer?.disconnect();
      pane.style.removeProperty("--frost-fit");
      pane.style.removeProperty("--frost-position");
    };
  }, [source, mobile, stock, coverFocusDesktop, coverFocusMobile]);

  return <>
    {!stock && <canvas className={s.wash} width={8} height={8} aria-hidden="true" />}
    <picture className={s.portrait} data-cover-portrait="true" data-stock={stock || undefined} ref={ref}>
      {mobile && <source media="(max-width:767px)" srcSet={mobile} />}
      <Image src={source} alt={compact ? "" : copy[language].portrait} width={1122} height={1402} unoptimized
        loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
    </picture>
  </>;
}

export function FolkFrost({
  first, second, dateText, weddingDate, language, photo, mobilePhoto, coverFocusDesktop, coverFocusMobile,
  coverFont, coverLayout, venueName, compact = false, postWedding = false,
}: Props) {
  const [melted, setMelted] = useState(false);
  const pane = useId();
  const t = copy[language];
  const Wrapper = compact ? "span" : "div";
  const Title = compact ? "span" : "h1";
  const image = photo || mobilePhoto;
  const layout = coverLayout && coverLayout !== "AUTO" ? coverLayout : "BOTTOM";
  const interactive = !compact && !postWedding;
  const length = Math.max(1, first.length + second.length, 1.45 * Math.max(first.length, second.length));
  const style = {
    ...getCoverFontStyle(coverFont),
    "--frost-size": Math.min(1, Math.max(.58, 12.5 / length)),
    "--frost-stack": Math.min(1, Math.max(.52, 7.8 / Math.max(1, first.length, second.length))),
  } as CSSProperties;

  return <Wrapper className={s.cover} data-invitation-cover="silver-frost" lang={language.toLowerCase()}
    data-cover-layout={layout} data-art-layout={coverLayout} data-cover-font={coverFont}
    data-compact={compact || undefined} data-frost-open={interactive && melted || undefined} style={style}>
    {interactive && <noscript><style>{'[data-invitation-cover="silver-frost"] :is([data-frost-toggle],[data-frost-mist]){display:none}'}</style></noscript>}
    <Wrapper className={s.pane} id={compact ? undefined : pane}>
      {image ? <FrostPortrait source={image} mobilePhoto={mobilePhoto}
        coverFocusDesktop={photo ? coverFocusDesktop : coverFocusMobile}
        coverFocusMobile={coverFocusMobile} compact={compact} language={language} />
        : <span className={s.sky} aria-hidden="true" />}
      {interactive && <span className={s.mist} data-frost-mist="" aria-hidden="true" />}
      <span className={s.rime} aria-hidden="true"><span /><span /></span>
    </Wrapper>
    <Wrapper className={s.panel} data-photo-content="">
      <span className={s.cameo} aria-hidden="true" />
      {postWedding && !compact && <span className={s.thanks}>{t.after}</span>}
      <Title className={s.names} data-photo-names="">
        {first && <span dir="auto">{first}</span>}
        {first && second && <i>{t.and}</i>}
        {second && <span dir="auto">{second}</span>}
        {!first && !second && <span>{t.invitation}</span>}
      </Title>
      <time dateTime={weddingDate || undefined}>{dateText}</time>
      {venueName && !postWedding && !compact && <span className={s.venue} data-cover-venue="" dir="auto">{venueName}</span>}
    </Wrapper>
    {interactive && <button className={s.toggle} type="button" aria-controls={pane} aria-expanded={melted}
      onClick={() => setMelted(value => !value)} data-frost-toggle="">
      <span className={s.handle}>{melted ? t.close : t.open}</span>
    </button>}
  </Wrapper>;
}
