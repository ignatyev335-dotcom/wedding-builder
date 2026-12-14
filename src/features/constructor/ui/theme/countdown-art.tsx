import type { CSSProperties } from "react";

import type { CountdownStyleCode, LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import s from "./countdown-art.module.css";

type Style = Exclude<CountdownStyleCode, "AUTO">;
type CountdownArtProps = {
  style: Style;
  values?: readonly [number, number, number, number];
  language?: LanguageCode;
  compact?: boolean;
};

const units = ["days", "hours", "minutes", "seconds"] as const;
const revolutions = [365, 24, 60, 60] as const;

// A step-cut stone. The facet seams outline an uninterrupted table for the figures.
function Crystal() {
  return (
    <svg viewBox="0 0 100 110" className={s.drawing} aria-hidden="true">
      <path fill="#d7e3e5" d="M27 2H73L98 27V83L73 108H27L2 83V27Z"/>
      <path fill="#aec5ce" d="M2 27 27 2 17 34ZM98 27 98 83 84 54ZM2 83 27 108 17 74ZM40 93 73 108 84 76Z"/>
      <path fill="#fff" d="M2 27 17 34 2 83ZM27 2 73 2 50 16ZM73 2 98 27 83 34ZM98 83 73 108 84 76ZM27 108 40 93 73 108Z"/>
      <path fill="#f3d9d4" d="M27 2 50 16 17 34ZM98 27 83 34 84 54ZM2 83 17 74 9 59ZM27 108 17 74 40 93Z"/>
      <path fill="#f7fcfb" d="M32 16H68L85 33V77L68 94H32L15 77V33Z"/>
      <g fill="none" stroke="#688691" strokeWidth=".85">
        <path d="M27 2H73L98 27V83L73 108H27L2 83V27Z"/>
        <path d="M32 16H68L85 33V77L68 94H32L15 77V33Z" strokeOpacity=".65"/>
        <path d="M2 27 15 33 27 2 32 16 73 2 68 16 98 27 85 33 98 83 85 77 73 108 68 94 27 108 32 94 2 83 15 77 2 27Z" strokeOpacity=".45"/>
      </g>
      <path fill="#fff" stroke="#668491" strokeWidth=".85" d="M78 4Q79 19 91 20Q79 21 78 35Q77 21 65 20Q77 19 78 4Z"/>
    </svg>
  );
}

// Perforations are drawn within each frame so the strip stays continuous as it scales.
function FilmFrame() {
  return (
    <svg viewBox="0 0 100 100" className={s.drawing} aria-hidden="true">
      <rect x="3" y="12" width="94" height="76" rx="3" fill="#eac998"/>
      <path fill="#d9a665" d="M50 50V12H94Q97 12 97 15V33Z"/>
      <g stroke="#7c4c28" strokeOpacity=".58" fill="none">
        <circle cx="50" cy="50" r="32"/>
        <circle cx="50" cy="50" r="29" strokeWidth=".7"/>
        <path d="M3 50H97M50 12V88" strokeOpacity=".44"/>
      </g>
      {[3, 91].map(y => (
        <path key={y} stroke="#f8e9d1" strokeWidth="6" strokeDasharray="9 11"
          d={"M5.5 " + (y + 3) + "h89"} />
      ))}
    </svg>
  );
}

// A symmetrical two-block engraving: scalloped edges, carved leaves and berry punches.
function Carving() {
  return (
    <svg viewBox="0 0 100 126" className={s.drawing} aria-hidden="true">
      <path fill="var(--carving-paper)" d="M4 28 20 21 23 10 38 11 50 2 62 11 77 10 80 21 96 28V98L80 105 77 116 62 115 50 124 38 115 23 116 20 105 4 98Z"/>
      {[0, 180].map(angle => (
        <g key={angle} transform={"rotate(" + angle + " 50 63)"} fill="currentColor">
          <path fill="none" stroke="currentColor" strokeWidth="2"
            d="M4 63V28Q19 27 23 10Q38 15 50 2Q62 15 77 10Q81 27 96 28V63"/>
          <path d="M50 11 56 19 50 27 44 19ZM41 28Q29 28 27 16Q38 16 41 28ZM59 28Q71 28 73 16Q62 16 59 28Z"/>
          <path d="M14 33Q24 27 34 35Q22 41 14 33ZM86 33Q76 27 66 35Q78 41 86 33Z"/>
          <path fill="none" stroke="currentColor" strokeWidth="1.5" d="M10 55Q10 32 35 33Q44 34 50 27Q56 34 65 33Q90 32 90 55"/>
          <circle cx="50" cy="35" r="3" fill="#bd873f"/>
          <path d="M10 53 14 63H6ZM90 53 94 63H86Z"/>
        </g>
      ))}
    </svg>
  );
}

function Dial({ value, revolution }: { value: number; revolution: number }) {
  // Days complete a revolution each year; hours, minutes and seconds use their usual scales.
  const part = value > 0 ? ((value - 1) % revolution + 1) / revolution : 0;
  return (
    <svg viewBox="0 0 100 100" className={s.drawing} fill="none" aria-hidden="true">
      <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="2" opacity=".22"/>
      <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="3" opacity=".55"
        pathLength="60" strokeDasharray=".16 .84"/>
      <circle cx="50" cy="50" r="39" stroke="currentColor" strokeWidth="7"
        pathLength="12" strokeDasharray=".08 .92"/>
      <circle cx="50" cy="50" r="46" stroke="var(--accent)" strokeWidth="3"
        transform="rotate(-90 50 50)" pathLength="100" strokeDasharray={100 * part + " 100"}
        suppressHydrationWarning />
      <path d="M50 0 54 4 50 8 46 4Z" fill="var(--accent)"/>
    </svg>
  );
}

/** Stateless: the editor shows the same artwork without starting seven more clocks. */
export function CountdownArt({ style, values = [128, 8, 30, 5], language = "RU", compact = false }: CountdownArtProps) {
  const Container = compact ? "span" : "div";
  const legacy = !compact && (style === "MINIMAL" || style === "TILES" || style === "FLIP");
  const copy = weddingCopy[language];
  return (
    <Container
      className={s.art + (legacy ? " countdown-grid countdown-" + style.toLowerCase() : "")}
      data-countdown-art={style}
      data-countdown-style={compact ? undefined : style}
      data-countdown-sample={compact || undefined}
      aria-hidden={compact || undefined}
      role={compact ? undefined : "timer"}
      lang={language.toLowerCase()}
    >
      {units.map((unit, index) => {
        const value = values[index];
        const shown = String(value).padStart(2, "0");
        return (
          <Container key={unit} className={s.unit} data-countdown-unit={unit}>
            <span className={s.face}>
              {style === "CRYSTAL" && <Crystal />}
              {style === "FILM" && <FilmFrame />}
              {style === "CARVED" && <Carving />}
              {style === "DIAL" && <Dial value={value} revolution={revolutions[index]} />}
              <strong className={s.digit + (style === "FLIP" && !compact ? " countdown-flip-value" : "")}
                key={style === "FLIP" ? shown : unit}
                style={{ "--places": shown.length } as CSSProperties}
                data-countdown-value={unit} data-digits={shown.length} suppressHydrationWarning>
                {shown}
              </strong>
            </span>
            <small className={s.caption}>{copy[unit]}</small>
          </Container>
        );
      })}
    </Container>
  );
}
