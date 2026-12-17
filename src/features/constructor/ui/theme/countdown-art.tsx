import { useId, type CSSProperties, type ReactElement } from "react";

import type { CountdownStyleCode, LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { AtelierCountdown, isAtelierStyle } from "./countdown-atelier";
import { isCollectionClock } from "./countdown-collection-art";
import { JournalCountdown, isJournalTimer } from "./countdown-journal";
import s from "./countdown-art.module.css";

type Style = Exclude<CountdownStyleCode, "AUTO">;
type CountdownArtProps = {
  style: Style;
  values?: readonly [number, number, number, number];
  language?: LanguageCode;
  compact?: boolean;
  collection?: boolean;
};

const units = ["days", "hours", "minutes", "seconds"] as const;
const revolutions = [365, 24, 60, 60] as const;

type PaintName = "coat" | "edge" | "liner";
type Paint = {
  name: PaintName;
  stops: readonly (readonly [number, string])[];
  radial?: boolean;
};

const cream = "var(--theme-bg, #f8f2eb)";
const amber = "var(--foil, #9a764b)";
const gold = "var(--finish-gold)";
const goldDark = "var(--finish-gold-dark)";
const mix = (color: string, light: number, withColor = "white") =>
  `color-mix(in srgb, ${color}, ${withColor} ${light}%)`;

// One set of reusable paint servers per clock, even for four wax tablets or
// four gemstone faces. IDs are local to the React tree (including SSR).
const materials: Partial<Record<Style, readonly Paint[]>> = {
  LETTER: [
    { name:"coat", stops:[[0, mix(cream, 45)], [.56, cream], [1, mix("var(--fold)", 12, "var(--stamp)")]] },
    { name:"liner", stops:[[0, mix("var(--liner)", 22)], [.67, "var(--liner)"], [1, mix("var(--liner)", 22, "var(--stamp)")]] },
    { name:"edge", stops:[[0, mix("var(--stamp)", 22)], [.5, "var(--stamp)"], [1, mix("var(--stamp)", 35, "#28150f")]] },
  ],
  BOTANICAL: [
    { name:"coat", stops:[[0, mix("var(--engraving)", 23)], [.62, "var(--engraving)"], [1, mix("var(--engraving)", 27, "var(--paper)")]] },
    { name:"edge", stops:[[0, goldDark], [.3, gold], [.63, amber], [1, goldDark]] },
  ],
  ARCH: [
    { name:"coat", radial:true, stops:[[0, mix("var(--paper)", 14, "var(--ink)")], [.61, mix("var(--paper)", 4, "var(--ink)")], [1, mix("var(--paper)", 22, "var(--ink)")]] },
    { name:"edge", stops:[[0, goldDark], [.22, gold], [.44, amber], [.54, gold], [1, goldDark]] },
  ],
  RIBBON: [
    { name:"coat", stops:[[0, mix("var(--satin)", 16, "#291916")], [.19, mix("var(--satin)", 20)], [.48, "var(--satin)"], [.7, "var(--satin)"], [.86, mix("var(--satin)", 13, "#291916")], [1, mix("var(--satin)", 11)]] },
    { name:"liner", stops:[[0, "var(--satin)"], [1, "var(--shadow)"]] },
    { name:"edge", stops:[[0, amber], [.25, gold], [.62, amber], [.83, gold], [1, goldDark]] },
  ],
  VOWS: [
    { name:"coat", stops:[[0, goldDark], [.19, gold], [.35, amber], [.58, goldDark], [.71, gold], [1, amber]] },
    { name:"edge", stops:[[0, "#ae9490"], [.2, "#f5e1c4"], [.45, "#9d7267"], [.62, "#fff4d9"], [1, "#9d7469"]] },
  ],
  SEAL: [
    { name:"coat", radial:true, stops:[[0, mix("var(--wax)", 22)], [.43, "var(--wax)"], [.74, mix("var(--wax)", 14, "#241012")], [.89, mix("var(--wax)", 18)], [1, mix("var(--wax)", 32, "#291414")]] },
    { name:"liner", radial:true, stops:[[0, mix("var(--wax)", 4)], [.62, "var(--wax)"], [1, mix("var(--wax)", 18, "#221116")]] },
    { name:"edge", stops:[[0, mix("var(--wax)", 58)], [.34, mix("var(--wax)", 23, "#221814")], [.68, mix("var(--wax)", 42)], [1, mix("var(--wax)", 25, "#221814")]] },
  ],
  PETALS: [
    { name:"coat", radial:true, stops:[[0, mix("var(--paper)", 4, "var(--ink)")], [.66, mix("var(--paper)", 13, "var(--ink)")], [1, mix("var(--paper)", 30, "var(--ink)")]] },
    { name:"edge", stops:[[0, mix("var(--engraving)", 44, "var(--paper)")], [.42, gold], [1, amber]] },
  ],
  PEARL: [
    { name:"edge", stops:[[0, goldDark], [.24, gold], [.38, amber], [.62, goldDark], [.78, gold], [1, amber]] },
  ],
  CRYSTAL: [
    { name:"coat", stops:[[0, "#fdffff"], [.47, "#ebf5f8"], [.78, "#f6e5e9"], [1, "#c8dde3"]] },
    { name:"liner", stops:[[0, "#a9c5cd"], [.33, "#eff9fc"], [.5, "#adb9cb"], [.72, "#f9eeef"], [1, "#9aabb8"]] },
    { name:"edge", stops:[[0, "#e5f4fb"], [.3, "#809dae"], [.57, "#ddedf5"], [1, "#7b9ba7"]] },
  ],
  DIAL: [
    { name:"coat", radial:true, stops:[[0, mix("var(--paper)", 4, "var(--ink)")], [.74, "var(--paper)"], [.9, mix("var(--paper)", 16, "var(--ink)")], [1, mix("var(--paper)", 4, "var(--ink)")]] },
    { name:"edge", stops:[[0, goldDark], [.19, gold], [.42, amber], [.58, goldDark], [.72, gold], [1, amber]] },
  ],
};

function PaintDefs({ paints, prefix }: { paints: readonly Paint[]; prefix: string }) {
  return (
    <svg className={s.paintDefs} width="0" height="0" aria-hidden="true">
      <defs>
        {paints.map(({ name, radial, stops }) => {
          const id = prefix + "-" + name;
          const colors = stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color}/>);
          return radial
            ? <radialGradient key={name} id={id} cx=".38" cy=".29" r=".79">{colors}</radialGradient>
            : <linearGradient key={name} id={id} x1={name === "coat" ? ".13" : "0"} y1="0" x2={name === "coat" ? ".54" : "1"} y2="1">{colors}</linearGradient>;
        })}
      </defs>
    </svg>
  );
}

// A step-cut stone. The facet seams outline an uninterrupted table for the figures.
function Crystal() {
  return (
    <svg viewBox="0 0 100 110" className={s.drawing} aria-hidden="true">
      <path className={s.coat} fill="#d7e3e5" d="M27 2H73L98 27V83L73 108H27L2 83V27Z"/>
      <path className={s.liner} fill="#aec5ce" d="M2 27 27 2 17 34ZM98 27 98 83 84 54ZM2 83 27 108 17 74ZM40 93 73 108 84 76Z"/>
      <path fill="#fff" d="M2 27 17 34 2 83ZM27 2 73 2 50 16ZM73 2 98 27 83 34ZM98 83 73 108 84 76ZM27 108 40 93 73 108Z"/>
      <path className={s.liner} fill="#f3d9d4" d="M27 2 50 16 17 34ZM98 27 83 34 84 54ZM2 83 17 74 9 59ZM27 108 17 74 40 93Z"/>
      <path className={s.coat} fill="#f7fcfb" d="M32 16H68L85 33V77L68 94H32L15 77V33Z"/>
      <g className={s.edge} fill="none" stroke="#688691" strokeWidth=".85">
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
      <circle className={s.dialGround} cx="50" cy="50" r="46"/>
      <circle className={s.edge} cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="2" opacity=".22"/>
      <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="3" opacity=".55"
        pathLength="60" strokeDasharray=".16 .84"/>
      <circle cx="50" cy="50" r="39" stroke="currentColor" strokeWidth="7"
        pathLength="12" strokeDasharray=".08 .92"/>
      <circle className={s.dialHand} cx="50" cy="50" r="46" stroke="var(--accent)" strokeWidth="3"
        transform="rotate(-90 50 50)" pathLength="100" strokeDasharray={100 * part + " 100"}
        suppressHydrationWarning />
      <path className={s.dialHand} d="M50 0 54 4 50 8 46 4Z" fill="var(--accent)"/>
    </svg>
  );
}

// Fixed engravings are shared by the picker and the guest clock. Keep all four
// live values as HTML, never as outlines or SVG text. The artwork contains no
// references of its own; Photo Studio lends each piece its material paint.
const ornaments: Partial<Record<Style, ReactElement>> = {
  LETTER: (
    <svg className={s.mount} viewBox="0 0 400 212" preserveAspectRatio="none" aria-hidden="true">
      <path d="M3 116 195 2Q200 0 205 2L397 116V210H3Z" fill="var(--fold)"/>
      <path d="M3 116 195 2Q200 0 205 2L397 116" stroke="var(--tint)" strokeWidth="2" fill="none"/>
      <path className={s.coat} d="M17 15H383V203H17Z" fill="var(--stock)" stroke="var(--tint)"/>
      <path d="M24 22H376V192H24Z" fill="none" stroke="var(--stamp)" opacity=".55"/>
      <path className={s.liner} d="M3 116 200 202 397 116V210H3Z" fill="var(--liner)" stroke="var(--tint)"/>
      <path className={s.pocket} d="M3 210 171 146Q200 138 229 146L397 210Z" fill="var(--fold)" stroke="var(--tint)"/>
      <path d="M140 31H190M210 31H260" stroke="var(--stamp)" opacity=".7"/>
      <path d="M200 25 204 31 200 37 196 31Z" fill="var(--stamp)"/>
      <circle className={s.plated} cx="200" cy="169" r="23" fill="var(--stamp)"/>
      <circle cx="200" cy="169" r="19" stroke="var(--stock)" strokeOpacity=".7" fill="none"/>
      <path d="M200 178C174 160 198 156 200 166C202 156 226 160 200 178Z" fill="var(--stock)"/>
    </svg>
  ),
  BOTANICAL: (
    <svg className={s.mount} viewBox="0 0 400 52" fill="currentColor" aria-hidden="true">
      {[1, -1].map(side => (
        <g className={s.coat} key={side} transform={`translate(200 0) scale(${side} 1)`}>
          <path d="M-1 35C58 11 124 48 180 13" fill="none" stroke="currentColor" strokeWidth="1.6"/>
          <path d="M20 30Q28 21 41 16M74 28Q87 36 94 41M116 29Q129 20 144 15M147 24Q159 24 171 29"
            fill="none" stroke="currentColor" strokeWidth="1.2"/>
          <path d="M9 33Q8 21 23 14Q23 27 9 33ZM26 29Q39 30 55 42Q37 45 26 29ZM48 27Q53 12 77 9Q67 27 48 27Z"/>
          <path d="M65 27Q83 24 93 9Q73 10 65 27ZM95 29Q100 19 119 11Q112 27 95 29ZM100 29Q108 44 131 44Q119 28 100 29ZM147 24Q160 20 165 5Q147 10 147 24Z" opacity=".7"/>
          <path d="M128 27Q136 40 158 39Q147 27 128 27ZM174 17Q177 7 197 8Q186 19 174 17Z"/>
          <path className={s.veins} d="M10 31 19 20M29 30 48 39M50 25 69 14M69 25 85 13M98 27 112 16M103 32 122 42M132 28 151 37M149 22 161 10M177 16 192 10"/>
          <g className={s.plated} fill="var(--foil)">
            <circle cx="42" cy="15" r="3.6"/><circle cx="95" cy="41" r="3.7"/>
            <circle cx="144" cy="15" r="3.1"/><circle cx="172" cy="29" r="3.7"/>
          </g>
        </g>
      ))}
      <path className={s.plated} fill="var(--foil)" d="M200 13Q200 33 212 36Q200 37 200 51Q200 37 188 36Q200 33 200 13Z"/>
    </svg>
  ),
  ARCH: (
    <svg className={s.mount} viewBox="0 0 400 216" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden="true">
      <path className={s.coat} d="M3 213V146A197 143 0 0 1 397 146V213Z" fill="currentColor" fillOpacity=".045" strokeWidth="1.7"/>
      <path className={s.edge} d="M10 206V147A190 136 0 0 1 390 147V206Z"/>
      <g className={s.edge} transform="translate(200 87)" stroke="var(--foil)">
        {Array.from({ length: 19 }, (_, i) => (
          <path className={s.sunRay} key={i} transform={`rotate(${(i - 9) * 10})`} d={i % 2 ? "M0 -33V-65" : "M0 -36V-50"} strokeWidth="1.5"/>
        ))}
        <path d="M-28 0A28 28 0 0 1 28 0ZM-114 0H114" strokeWidth="1.5"/>
        <path className={s.plated} d="M-17 0A17 17 0 0 1 17 0Z" fill="var(--foil)" stroke="none"/>
      </g>
      <path d="M85 196H190M210 196H315"/>
      <path d="M192 196 200 192 208 196 200 200Z" fill="currentColor"/>
    </svg>
  ),
  RIBBON: (
    <svg className={s.mount} viewBox="0 0 400 102" fill="var(--satin)" aria-hidden="true">
      <path className={s.liner} d="M1 22Q32 26 62 13V96Q33 104 1 98L20 60ZM399 22Q368 26 338 13V96Q367 104 399 98L380 60Z"/>
      <path d="M32 80 62 96V70ZM368 80 338 96V70Z" fill="var(--shadow)"/>
      <path className={s.coat} d="M32 1Q200 12 368 1V80Q200 91 32 80Z" stroke="var(--shadow)" strokeWidth=".7"/>
      <path className={s.edge} d="M33 8Q200 19 367 8M33 73Q200 84 367 73" fill="none" stroke="var(--paper)" strokeOpacity=".62" strokeWidth="1.6"/>
      <path d="M33 3Q200 14 367 3M33 78Q200 89 367 78" fill="none" stroke="var(--paper)" strokeOpacity=".34"/>
      {[120, 200, 280].map(x => (
        <path key={x} transform={`translate(${x} 45)`} d="M0 -7 3 0 0 7 -3 0Z" fill="var(--paper)"/>
      ))}
    </svg>
  ),
  VOWS: (
    <svg className={s.mount} viewBox="0 0 400 180" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden="true">
      <ellipse className={s.band} cx="92" cy="99" rx="89" ry="76" strokeWidth="2.2" transform="rotate(-19 92 99)"/>
      <ellipse className={s.edge} cx="100" cy="93" rx="86" ry="74" stroke="var(--foil)" strokeWidth="3" transform="rotate(24 100 93)"/>
      <g transform="translate(137 23) rotate(25)" strokeWidth="1.6">
        <path className={s.gem} d="M0 10 -16 -4 -9 -12H9L16 -4Z" fill="var(--paper)"/>
        <path d="M-16 -4H16M-2 -12 -7 -4 0 10 7 -4 2 -12"/>
        <path d="M-22 0H-30M22 0H30M-17 -11 -23 -17M17 -11 23 -17"/>
      </g>
    </svg>
  ),
  SEAL: (
    <svg className={s.drawing} viewBox="0 0 100 100" fill="var(--wax)" aria-hidden="true">
      <g>
        <path className={s.coat} d="M7 29Q5 18 21 15Q30 11 35 6Q43 1 52 5Q60 8 68 6Q78 5 82 14Q83 21 91 25Q99 32 95 43Q92 51 97 60Q99 71 88 76Q81 80 79 87Q76 95 65 93Q58 92 49 97Q42 100 34 94Q29 88 18 88Q9 87 9 76Q10 69 5 62Q1 56 5 47Q11 39 7 29Z" stroke="var(--shadow)" strokeWidth="2.2"/>
        <path d="M11 37Q8 21 23 19Q30 17 37 9Q41 5 53 9M65 9Q76 6 79 16Q81 24 89 27" fill="none" stroke="white" opacity=".28" strokeWidth="2.6" strokeLinecap="round"/>
        <circle className={s.liner} cx="50" cy="50" r="39" stroke="var(--shadow)" strokeWidth="4"/>
        <circle className={s.edge} cx="50" cy="51" r="38" stroke="white" strokeOpacity=".34" strokeWidth="1.8"/>
        <circle cx="50" cy="50" r="34" stroke="var(--paper)" strokeOpacity=".42" strokeDasharray=".6 3.4" strokeLinecap="round" strokeWidth="1.25"/>
        <path d="M50 20 53 25 50 30 47 25ZM50 70 53 75 50 80 47 75Z" fill="var(--paper)"/>
      </g>
    </svg>
  ),
  PETALS: (
    <svg className={s.mount} viewBox="0 0 360 224" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
      {["1 1", "-1 1", "1 -1", "-1 -1"].map(scale => (
        <g key={scale} transform={`translate(180 112) scale(${scale})`}>
          <path className={s.coat} d="M0 0C16 -13 -14 -107 71 -109C102 -111 104 -97 133 -97C175 -97 192 -40 158 -18C126 6 36 -20 0 0Z"
            fillOpacity=".115" stroke="currentColor" strokeWidth="1.15"/>
          <path className={s.edge} d="M21 -11C56 -20 125 -3 152 -22C181 -43 170 -88 134 -90C104 -90 99 -104 70 -102C12 -98 17 -38 12 -23"
            stroke="currentColor" strokeOpacity=".5" fill="none"/>
          <path d="M1 -1Q13 -21 38 -27Q23 -24 1 -1ZM0 0Q20 -9 30 -9Q15 -4 0 0Z"/>
          <circle className={s.plated} cx="40" cy="-28" r="2.8" fill="var(--foil)"/>
        </g>
      ))}
      <circle className={s.plated} cx="180" cy="112" r="7" fill="var(--foil)"/>
      <circle cx="180" cy="112" r="12" stroke="var(--foil)" strokeWidth="3" strokeDasharray=".3 6" strokeLinecap="round" fill="none"/>
    </svg>
  ),
  PEARL: (
    <svg className={s.mount} viewBox="0 0 400 70" fill="none" stroke="var(--foil)" aria-hidden="true">
      <path className={s.edge} d="M1 2Q50 55 100 2Q150 55 200 2Q250 55 300 2Q350 55 399 2" strokeWidth="1.5"/>
      <path className={s.edge} d="M3 4Q50 57 100 4Q150 57 200 4Q250 57 300 4Q350 57 397 4" strokeDasharray="1 9" strokeLinecap="round" strokeWidth="5"/>
      {[50, 150, 250, 350].map(x => (
        <g className={s.edge} key={x} transform={`translate(${x} 29)`}>
          <circle r="5" strokeWidth="2" fill="var(--paper)"/>
          <path className={s.plated} d="M0 4V13M-10 15Q0 3 10 15Z" strokeWidth="2" fill="var(--foil)"/>
        </g>
      ))}
    </svg>
  ),
};

/** Stateless: the editor uses the same artwork without starting more clocks. */
export function CountdownArt({
  style, values = [128, 8, 30, 5], language = "RU", compact = false, collection = false,
}: CountdownArtProps) {
  if (isJournalTimer(style)) return <JournalCountdown style={style} values={values} language={language} compact={compact}/>;
  if (isAtelierStyle(style) && (collection || isCollectionClock(style)))
    return <AtelierCountdown style={style} values={values} language={language} compact={compact}/>;
  return <ClassicCountdownArt style={style} values={values} language={language} compact={compact}/>;
}

function ClassicCountdownArt({
  style, values, language, compact,
}: Required<Pick<CountdownArtProps, "style" | "values" | "language" | "compact">>) {
  const Container = compact ? "span" : "div";
  const prefix = "clock-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const paints = materials[style];
  const finish = paints ? Object.fromEntries(paints.map(({ name }) => [
    `--clock-${name}`, `url(#${prefix}-${name})`,
  ])) as CSSProperties : undefined;
  const legacy = !compact && (style === "MINIMAL" || style === "TILES" || style === "FLIP");
  const copy = weddingCopy[language];
  const art = ornaments[style];
  return (
    <Container
      className={s.art + (art ? " " + s.stationery : "") + (legacy ? " countdown-grid countdown-" + style.toLowerCase() : "")}
      data-countdown-art={style}
      data-countdown-style={compact ? undefined : style}
      data-countdown-sample={compact || undefined}
      aria-hidden={compact || undefined}
      role={compact ? undefined : "timer"}
      lang={language.toLowerCase()}
      style={finish}
    >
      {paints && <PaintDefs paints={paints} prefix={prefix}/>}
      {style !== "SEAL" && art}
      {units.map((unit, index) => {
        const value = values[index];
        const shown = String(value).padStart(2, "0");
        return (
          <Container key={unit} className={s.unit} data-countdown-unit={unit}>
            <span className={s.face}>
              {style === "SEAL" && art}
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
