import { memo } from "react";
import type { CountdownStyleCode } from "@/entities/wedding/model";
import s from "./countdown-collection-art.module.css";

const frames = {
  HOURGLASS: "hourglass", CONSTELLATION: "constellation", LACE: "lace", PENDANTS: "pendants",
  LEDGER: "ledger", PAVILION: "pavilion", TOAST: "toast", MONOGRAM: "monogram",
} as const satisfies Partial<Record<CountdownStyleCode, string>>;

export type CollectionClockStyle = keyof typeof frames;

export function isCollectionClock(style: CountdownStyleCode): style is CollectionClockStyle {
  return Object.hasOwn(frames, style);
}

export const collectionClockClass = s.collection;
export function clockDecoration(style: CollectionClockStyle) {
  return frames[style];
}

const foil = "var(--clock-foil)";
const face = "var(--clock-face)";
const shadow = "var(--clock-shadow)";
const rule = "var(--clock-rule)";
const glint = "var(--clock-glint)";
const thin = {
  fill: "none", stroke: foil, strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round",
} as const;

export const CollectionClockCell = memo(function CollectionClockCell({ style }: { style: CollectionClockStyle }) {
  const shape = frames[style];
  if (style === "HOURGLASS") return <svg className={s.cell} data-clock-decoration={shape}
    viewBox="0 0 66 66" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <g {...thin}>
      <path d="M7 3H59M7 63H59"/>
      <path d="M12 5C12 15 15 21 24 26L30 32 24 39C16 44 12 50 12 61H54C54 50 50 44 42 39L36 32 42 26C51 21 54 15 54 5Z"
        fill={face}/>
      <path d="M16 52Q33 41 50 52L52 59H14Z" fill={shadow} stroke="none"/>
      <path d="M17 8v7M49 8v7M17 55v2M49 55v2" stroke={glint}/>
    </g>
  </svg>;
  if (style === "PENDANTS") return <svg className={s.cell} data-clock-decoration={shape}
    viewBox="0 0 66 72" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <g {...thin}>
      <path d="M33 1v10M11 20l22-9 22 9 2 38-24 13-24-13Z" fill={face}/>
      <path d="M15 23l18-7 18 7 2 31-20 11-20-11Z" fill="none" stroke={rule}/>
      <circle cx="33" cy="12" r="3" fill={glint}/>
      <path d="M30 59h6" stroke={rule}/>
    </g>
  </svg>;
  if (style === "TOAST") return <svg className={s.cell} data-clock-decoration={shape}
    viewBox="0 0 66 72" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <g {...thin}>
      <path d="M7 6H59C57 32 54 43 33 46C12 43 9 32 7 6Z" fill={face}/>
      <path d="M10 28C18 27 24 31 33 29C43 27 49 27 56 29C50 40 44 42 33 43C22 42 16 40 10 28Z"
        fill={shadow} stroke="none"/>
      <path d="M33 46V66M19 69Q33 63 47 69"/>
      <path d="M15 11l2 9M49 11h4" stroke={glint}/>
      <circle cx="43" cy="35" r="1.25" fill={glint} stroke="none"/>
      <circle cx="47" cy="30" r=".9" fill={glint} stroke="none"/>
    </g>
  </svg>;
  return null;
});

export const CollectionClockFrame = memo(function CollectionClockFrame({ style }: { style: CollectionClockStyle }) {
  const shape = frames[style];
  if (style === "CONSTELLATION") return <svg className={s.frame} data-clock-decoration={shape}
    viewBox="0 0 320 29" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="M7 18H26L40 10 79 21 120 9 164 21 200 9 241 19 280 10 295 18H313"
      {...thin} strokeDasharray="1.5 3.2"/>
    <path d="M40 1l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5ZM120 0l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5ZM200 0l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5ZM280 1l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5Z"
      fill={glint}/>
  </svg>;
  if (style === "LACE") return <svg className={s.frame} data-clock-decoration={shape}
    viewBox="0 0 320 86" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path {...thin} fill={face}
      d="M15 14Q20 4 35 9Q47 0 61 8Q74 0 89 8Q102 0 117 8Q131 0 146 8Q160 0 174 8Q189 0 203 8Q218 0 231 8Q246 0 259 8Q273 0 285 9Q300 4 305 14Q316 20 311 31Q321 43 311 55Q316 66 305 72Q300 82 285 77Q273 86 259 78Q246 86 231 78Q218 86 203 78Q189 86 174 78Q160 86 146 78Q131 86 117 78Q102 86 89 78Q74 86 61 78Q47 86 35 77Q20 82 15 72Q4 66 9 55Q-1 43 9 31Q4 20 15 14Z"/>
    <rect x="14" y="12" width="292" height="62" rx="14" fill="none" stroke={foil} strokeDasharray="1 3" strokeWidth="1.7"/>
    <rect x="19" y="17" width="282" height="52" rx="10" fill="none" stroke={rule}/>
  </svg>;
  if (style === "LEDGER") return <svg className={s.frame} data-clock-decoration={shape}
    viewBox="0 0 320 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="M5 8Q85-2 160 12Q235-2 315 8V83Q233 76 160 90Q87 76 5 83Z" fill={shadow}/>
    <path d="M7 5Q83-3 160 10Q237-3 313 5V78Q237 73 160 86Q83 73 7 78Z" fill={face} stroke={rule}/>
    <path d="M160 10V86M19 17Q91 10 151 20M169 20Q229 10 301 17" {...thin}/>
    <path d="M153 14Q156 38 153 75M165 14Q162 38 165 75" stroke={rule} fill="none"/>
    <path d="M75 5V72M245 5V72" stroke={rule} fill="none" opacity=".22" strokeDasharray="2 3"/>
    <path d="M261 1h16v16l-8-4-8 4Z" fill={foil}/>
  </svg>;
  if (style === "PAVILION") return <svg className={s.frame} data-clock-decoration={shape}
    viewBox="0 0 320 44" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <g {...thin}>
      <path d="M5 39H315V31H303L160 3 17 31H5Z" fill={face}/>
      <path d="M19 31 160 10 301 31M16 34H304M63 40v3m65-3v3m64-3v3m65-3v3"/>
      <path d="M160 18l6 6-6 6-6-6Z" fill={glint}/>
      <path d="M146 24h-16m44 0h16" stroke={rule}/>
    </g>
  </svg>;
  if (style === "MONOGRAM") return <>
    {[false, true].map(end => <svg className={s.flourish} data-clock-decoration={shape} data-clock-edge={end ? "end" : "start"}
      key={String(end)} viewBox="0 0 45 95" aria-hidden="true" focusable="false">
      <g transform={end ? "translate(45 0) scale(-1 1)" : undefined} {...thin}>
        <path d="M8 5V88M9 34C33 10 45 27 36 42C29 55 18 51 21 43C24 39 29 44 27 47M9 59C26 73 39 66 36 55C34 47 27 52 28 57"/>
        <path d="M8 47C1 44 1 36 8 33C16 36 16 44 8 47Zm0 5C1 55 1 63 8 66C16 63 16 55 8 52Z" fill={face}/>
        <path d="M8 2l4 4-4 4-4-4Zm0 82 4 4-4 4-4-4Z" fill={foil}/>
      </g>
    </svg>)}
  </>;
  return null;
});
