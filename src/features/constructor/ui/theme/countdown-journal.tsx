import type { CSSProperties } from "react";
import type { LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import s from "./countdown-journal.module.css";

const designs = ["SONATA","CLOISTER","DEW","CADENCE","SILHOUETTE","VINTAGE"] as const;
type Style = typeof designs[number];
export function isJournalTimer(code: string): code is Style {
  return designs.some(item => item === code);
}

function Flourish({ vintage }: { vintage:boolean }) {
  return <svg viewBox="0 0 344 40" className={s.flourish} fill="none" stroke="currentColor" aria-hidden="true">
    {vintage ? <>
      <path d="M2 32H89Q135 32 144 15C156 -5 163 16 145 22Q126 27 123 15C121 6 132 6 136 13M342 32H255Q209 32 200 15C188 -5 181 16 199 22Q218 27 221 15C223 6 212 6 208 13"/>
      <path d="M159 32Q172 26 172 9Q172 26 185 32Q172 30 172 37Q172 30 159 32Z" fill="currentColor"/>
    </> : <>
      <path d="M12 23H141M203 23H332" opacity=".53"/>
      <g transform="translate(172 22) rotate(-17)" strokeWidth="1.7">
        <circle cx="-7" r="11"/><circle cx="7" r="11"/>
        <path d="M3 -11L7 -16L11 -11"/>
      </g>
    </>}
  </svg>;
}

type Props = {style:Style; values:readonly number[]; compact:boolean; language:LanguageCode};
export function JournalCountdown({ style, values, compact, language }:Props) {
  const copy = weddingCopy[language];
  return <span className={s.time} data-countdown-art={style} data-countdown-style={compact ? undefined : style}
    data-countdown-sample={compact || undefined} aria-hidden={compact || undefined}
    role={compact ? undefined : "timer"} lang={language.toLowerCase()}>
    {(style==="SONATA" || style==="VINTAGE") && <Flourish vintage={style==="VINTAGE"}/>}
    <span className={s.face} style={{ "--length": Math.max(2, String(values[0]).length) } as CSSProperties}>
      {(["days", "hours", "minutes", "seconds"] as const).map((unit,i)=>{
        const value = String(values[i]).padStart(2,"0");
        return <span key={unit} className={s.unit} data-countdown-unit={unit}>
          <strong key={value} data-countdown-value={unit} data-digits={value.length} suppressHydrationWarning>{value}</strong>
          <small>{copy[unit]}</small>
        </span>;
      })}
    </span>
    {style==="VINTAGE" && <Flourish vintage/>}
  </span>;
}
