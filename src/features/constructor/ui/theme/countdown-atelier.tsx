import { memo, type CSSProperties } from "react";
import type { CountdownStyleCode, LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import s from "./countdown-atelier.module.css";
import {
  clockDecoration, collectionClockClass, CollectionClockCell, CollectionClockFrame, isCollectionClock,
  type CollectionClockStyle,
} from "./countdown-collection-art";

type Style = Exclude<CountdownStyleCode, "AUTO">;
const stationery = {
  MINIMAL: "rule", ARCH: "arch", BOTANICAL: "herbarium", LETTER: "fold",
  RIBBON: "satin", SEAL: "sigil", PETALS: "petals", VOWS: "vows",
  PEARL: "pearl", TILES: "placecards", CRYSTAL: "etched", DIAL: "ticks",
} as const satisfies Partial<Record<Style, string>>;
type AtelierStyle = keyof typeof stationery | CollectionClockStyle;

export function isAtelierStyle(style: Style): style is AtelierStyle {
  return Object.hasOwn(stationery, style) || isCollectionClock(style);
}

const units = ["days", "hours", "minutes", "seconds"] as const;

const Ornament = memo(function Ornament({ style }: { style: keyof typeof stationery }) {
  // Unlike the readings, these marks can vary freely. Each stays in its own row
  // so nothing intersects a digit or label, even in a thumbnail.
  const path = {
    MINIMAL: "M5 10h39m8 0h39M46 10l2-2 2 2-2 2z",
    ARCH: "M5 16h26C32 8 38 3 48 3s16 5 17 13h26M38 16c1-5 5-8 10-8s9 3 10 8",
    BOTANICAL: "M6 13c14 3 24 2 32-7m20 0c8 9 18 10 32 7M14 14c-7-2-9-6-10-9 7 0 11 3 14 9m7-1c-4-5-3-8-3-11 5 2 8 5 8 9m50 3c7-2 9-6 10-9-7 0-11 3-14 9m-7-1c4-5 3-8 3-11-5 2-8 5-8 9",
    LETTER: "M6 12h26m32 0h26M37 5h22v12H37zm0 0 11 7 11-7m-22 12 7-6m15 6-7-6",
    RIBBON: "M4 10h32m24 0h32M36 10l6-3 6 3-6 3zm12 0 6-3 6 3-6 3z",
    SEAL: "M5 10h32m22 0h32M48 2l6 2 2 6-2 6-6 2-6-2-2-6 2-6zm0 5 3 3-3 3-3-3z",
    PETALS: "M12 14c9-7 17-8 23-5m26 0c6-3 14-2 23 5M48 10c-9-1-11-8-6-8 3 0 5 3 6 8Zm0 0c9-1 11-8 6-8-3 0-5 3-6 8Zm0 0c-6 1-7 5-4 7 2 1 4-2 4-7Zm0 0c6 1 7 5 4 7-2 1-4-2-4-7Z",
    VOWS: "M7 10h27m29 0h26M50 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm8 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z",
    PEARL: "M6 13c12 0 22-4 36-4m12 0c14 0 24 4 36 4M48 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM16 11v3m8-5v3m8-5v3m32-3v3m8-1v3m8-1v3",
    TILES: "M14 10h12m10 0h12m7 0h12m10 0h12M19 7v6m22-6v6m19-6v6m22-6v6",
    CRYSTAL: "M7 10h27m28 0h27M36 10 43 4h10l7 6-7 6H43zm0 0h24M43 4l5 12 5-12",
    DIAL: "M13 4v12m10-9v6m10-6v6m15-9v12m15-9v6m10-6v6m10-9v12",
  }[style];
  return <svg className={s.ornament} width="96" height="20" viewBox="0 0 96 20" fill="none"
    stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path}/>
  </svg>;
});

export function AtelierCountdown({ style, values, language, compact }: {
  style: AtelierStyle;
  values: readonly [number, number, number, number];
  language: LanguageCode;
  compact: boolean;
}) {
  const Container = compact ? "span" : "div";
  const strings = values.map(value => String(value).padStart(2, "0"));
  const places = Math.max(...strings.map(value => value.length));
  const embellished = isCollectionClock(style);
  return (
    <Container className={embellished ? s.atelier + " " + collectionClockClass : s.atelier} style={{ "--countdown-places": places } as CSSProperties}
      data-countdown-edition="atelier" data-countdown-art={style}
      data-countdown-style={compact ? undefined : style} data-countdown-finish={embellished ? clockDecoration(style) : stationery[style]}
      data-countdown-sample={compact || undefined}
      aria-hidden={compact || undefined} role={compact ? undefined : "timer"} lang={language.toLowerCase()}>
      {embellished ? <CollectionClockFrame style={style}/> : <Ornament style={style}/>}
      <span className={s.readings} data-countdown-grid="aligned">
        {units.map((unit, i) => <span className={s.reading} key={unit} data-countdown-unit={unit}>
          {embellished && <CollectionClockCell style={style}/>}
          <strong className={s.figure} data-countdown-value={unit} suppressHydrationWarning>{strings[i]}</strong>
          <small className={s.label} data-countdown-label={unit}>{weddingCopy[language][unit]}</small>
        </span>)}
      </span>
    </Container>
  );
}
