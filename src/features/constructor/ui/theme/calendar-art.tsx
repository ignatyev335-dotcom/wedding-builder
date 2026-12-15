import { useId, type CSSProperties } from "react";

import type { CalendarStyleCode } from "@/entities/wedding/model";
import { monthGrid, weekStrip } from "./guest-flow";
import s from "./calendar-art.module.css";

type Artwork = {
  style: Exclude<CalendarStyleCode, "AUTO" | "MONTH" | "DATE" | "STRIP" | "PLATE">;
  date: Date;
  locale: string;
  month: string;
  week: string[];
  compact: boolean;
};

const sprockets = Array.from({ length: 10 }, (_, n) =>
  [9, 337].map(x => `M${x} ${9 + 24 * n}h14v12h-14Z`).join("")).join("");

/** Half of a carved window casing. Mirror the woodcuts, never the lettering. */
function Casing() {
  return (
    <g fill="#982b2c">
      <path d="M5 72V53l9-8 9 8 9-12 9 11Q57 33 72 43Q88 18 105 33Q114 9 133 25L147 13L161 17L180 4V77H15Z"/>
      <path d="M4 62H180V78H33V330H180V351H41L28 369L15 357L5 363V335H10V82H4Z"/>
      <path d="M6 326H32M13 81V324M29 81V324M6 66H180M6 72H180M10 336H180M10 344H180"
        stroke="#f7dbad" strokeWidth="1.6" fill="none"/>
      <path d="M1 76H180V82H35V327H180V332H2V326H6V82H1Z" fill="#681c24"/>
      <path d="M39 88V320M44 88V320" fill="none" stroke="#ad653f" strokeWidth="1.2"/>
      <path d="M41 59Q57 48 73 48Q95 45 100 35Q108 25 120 33L134 36L120 40Q118 55 102 58H74L63 53L54 59Z"
        fill="#ffefce"/>
      <path d="M76 51Q84 47 103 42Q99 54 76 51M112 35h3" stroke="#982b2c" fill="none" strokeWidth="2"/>
      <path d="M47 48Q74 37 97 24M72 40l-8-12m18 7 3-13M118 56q16-10 29-34" stroke="#982b2c" strokeWidth="4" fill="none"/>
      <path d="M12 52l4 4-4 4-4-4Zm21-7 6 8-6 7-6-7Zm103 8 6-16 4 11Z" fill="#eac18a"/>
      {Array.from({ length: 7 }, (_, index) => (
        <g key={index} transform={`translate(21 ${101 + 34 * index})`}>
          <path d="M0-15L10 0L0 15L-10 0Z" fill="#ffe4ba"/>
          <path d="M0-8L5 0L0 8L-5 0Z" fill="#982b2c"/>
          <path d="M-1-14Q-23-20-17-1Q-6-1-1-14M-1 14Q-23 20-17 1Q-6 1-1 14"/>
        </g>
      ))}
      <path d="M20 350H180V384L167 367L155 377L142 362L131 369L115 357L104 365L88 357L72 365L60 356L46 362L37 353L28 370Z"/>
      <path d="M34 350L64 356L89 350L119 355L134 352L153 363L180 354" stroke="#f4cb97" strokeWidth="3" fill="none"/>
      <path d="M29 363l6 10-6 13-6-13zm123 7 4 7-4 8-4-8Z"/>
    </g>
  );
}

function CarvedFrame() {
  return (
    <g>
      <rect x="29" y="71" width="302" height="269" fill="#fff4e3"/>
      <Casing/>
      <g transform="translate(360 0) scale(-1 1)"><Casing/></g>
      <circle cx="180" cy="36" r="32" fill="#741d22" stroke="#982b2c" strokeWidth="6"/>
      <circle cx="180" cy="36" r="28" fill="none" stroke="#f3cb93"/>
      {Array.from({ length: 12 }, (_, index) => (
        <path key={index} d="M180 11Q188 17 180 29Q172 17 180 11" fill="#ffe4ba"
          transform={`rotate(${index * 30} 180 36)`}/>
      ))}
      <circle cx="180" cy="36" r="6" fill="#edb164"/>
      <path d="M180 344l15 15-15 17-15-17Z" fill="#f3cb93"/>
      <path d="M180 350l8 9-8 10-8-10Z" fill="#741d22"/>
    </g>
  );
}

type Stationery = Exclude<Artwork["style"], "FILM" | "CARVED" | "TICKET" | "ORBIT">;
type DayMarker = { "data-sample-day": string } | { "data-selected-day": string };
const paper = "var(--theme-bg)";
const ink = "currentColor";

const materialKeys = {
  LETTER: ["dye", "stock", "fold"], BOTANICAL: ["stock"], ARCH: ["dye", "foil"],
  RIBBON: ["dye", "satin"], VOWS: ["foil"], SEAL: ["wax"],
  PETALS: ["stock"], ALMANAC: ["stock", "dye", "foil"], ORBIT: ["stock", "foil"],
} as const;

/** Vector finishes keep print-sized detail at both guest and specimen scale.
 * Each SVG owns its paint server IDs, including when many proofs coexist. */
function MaterialInks({ id, style }: { id: string; style: Stationery | "ORBIT" }) {
  const keys: readonly string[] = materialKeys[style];
  return (
    <defs>
      {keys.includes("stock") && <linearGradient id={id + "-stock"} x1="0%" y1="0%" x2="86%" y2="100%">
        <stop stopColor="var(--print-paper-light)"/>
        <stop offset=".58" stopColor={paper}/>
        <stop offset="1" stopColor="var(--print-paper-edge)"/>
      </linearGradient>}
      {keys.includes("dye") && <linearGradient id={id + "-dye"} x1="4%" y1="0%" x2="88%" y2="100%">
        <stop stopColor="var(--print-ink-light)"/>
        <stop offset=".48" stopColor={ink}/>
        <stop offset="1" stopColor="var(--print-ink-edge)"/>
      </linearGradient>}
      {keys.includes("foil") && <linearGradient id={id + "-foil"} x1="10%" y1="0%" x2="88%" y2="95%">
        <stop stopColor="var(--print-foil-edge)"/>
        <stop offset=".25" stopColor="var(--print-foil-glint)"/>
        <stop offset=".43" stopColor="var(--print-foil-edge)"/>
        <stop offset=".66" stopColor="var(--print-foil-core)"/>
        <stop offset=".89" stopColor="var(--print-foil-edge)"/>
        <stop offset="1" stopColor="var(--print-foil-core)"/>
      </linearGradient>}
      {keys.includes("fold") && <linearGradient id={id + "-fold"} x1="20%" y1="0%" x2="65%" y2="100%">
        <stop stopColor="var(--print-paper-edge)"/>
        <stop offset=".07" stopColor="var(--print-ink-light)"/>
        <stop offset=".63" stopColor={ink}/>
        <stop offset="1" stopColor="var(--print-ink-edge)"/>
      </linearGradient>}
      {keys.includes("satin") && <linearGradient id={id + "-satin"} x1="13%" y1="0%" x2="75%" y2="100%">
        <stop stopColor="var(--print-ink-edge)"/>
        <stop offset=".32" stopColor="var(--print-ink-light)"/>
        <stop offset=".57" stopColor={ink}/>
        <stop offset=".96" stopColor="var(--print-ink-edge)"/>
      </linearGradient>}
      {keys.includes("wax") && <radialGradient id={id + "-wax"} cx="39%" cy="34%" r="65%">
        <stop offset=".16" stopColor="var(--print-ink-light)"/>
        <stop offset=".6" stopColor={ink}/>
        <stop offset=".88" stopColor="var(--print-ink-edge)"/>
        <stop offset=".96" stopColor="var(--print-ink-light)"/>
        <stop offset="1" stopColor="var(--print-ink-edge)"/>
      </radialGradient>}
    </defs>
  );
}

function materialStyle(id: string, style: Stationery | "ORBIT") {
  return Object.fromEntries(materialKeys[style].map(key => ["--print-" + key, `url(#${id}-${key})`])) as CSSProperties;
}

// All four month compositions use the very same Monday-first UTC cells. The
// height of a row adapts to a 4/5/6-week month, not to the specimen's width.
const monthLayouts = {
  BOTANICAL: { x: 180, pitch: 41, top: 127, height: 187 },
  ARCH: { x: 180, pitch: 41, top: 139, height: 186 },
  PETALS: { x: 180, pitch: 42, top: 106, height: 202 },
  ALMANAC: { x: 204, pitch: 39, top: 117, height: 200 },
};
type MonthStyle = keyof typeof monthLayouts;

function Blossom() {
  return <path d="M0-12C12-27 27-12 12 0C27 12 12 27 0 12C-12 27-27 12-12 0C-27-12-12-27 0-12Z"/>;
}

function MonthRows({ style, date, week, marker }: Pick<Artwork, "date" | "week"> & {
  style: MonthStyle; marker: DayMarker;
}) {
  const { x, pitch, top, height } = monthLayouts[style];
  const grid = monthGrid(date);
  const rows = grid.length / 7;
  const row = height / rows;
  const col = (index: number) => x + (index % 7 - 3) * pitch;
  const color = style === "ARCH" ? paper : ink;
  const line = pitch * 3.5;
  return (
    <g fill={color}>
      <g fontSize="14" fontWeight="500" letterSpacing=".4">
        {week.map((label, index) => <text key={index} x={col(index)} y={top - 11}>{label}</text>)}
      </g>
      <path d={`M${x - line} ${top}h${line * 2}`} stroke={color} opacity=".45"/>
      {style === "ALMANAC" && Array.from({ length: rows - 1 }, (_, i) =>
        <path key={i} d={`M${x - line} ${top + row * (i + 1)}h${line * 2}`} stroke={ink} opacity=".17"/>)}
      {grid.map((day, index) => {
        if (!day) return null;
        const selected = day === date.getUTCDate();
        return (
          <g key={day} data-month-day={day} transform={`translate(${col(index)} ${top + (Math.floor(index / 7) + .5) * row})`}>
            {selected && (style === "ARCH" ? <path d="M-15 14V-1a15 15 0 0 1 30 0V14Z"/>
              : style === "PETALS" ? <g transform="scale(.86)"><Blossom/></g>
              : style === "BOTANICAL" ? <circle r="15.5"/>
              : <path d="M-16-15H16V15H-16Z"/>)}
            <text {...(selected ? marker : {})} y="6.5" fontSize="19" fontWeight={selected ? 600 : 400}
              fill={selected ? (style === "ARCH" ? ink : paper) : style === "ARCH" ? paper : "var(--theme-text)"}>
              {day}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Olive woodcut; the two corners face each other, not the lettering. */
function Sprig() {
  return (
    <g>
      <path d="M10 158Q14 29 135 12M18 105Q29 77 51 71M49 46Q71 29 97 38M76 30Q87 13 110 9"
        fill="none" stroke={ink} strokeWidth="1.6"/>
      <path d="M12 133Q-4 114 4 87Q14 97 12 133M19 97Q1 67 18 42Q28 65 19 97M32 65Q23 33 49 12Q40 52 32 65M55 42Q55 13 85 5Q75 29 55 42M106 17Q135 0 165 12Q146 22 106 17"/>
      <path opacity=".6" d="M13 122Q19 89 37 89Q34 107 13 122M31 81Q49 59 71 61Q60 76 31 81M38 61Q50 42 79 42Q69 57 38 61M81 35Q95 21 121 34Q107 44 81 35"/>
      <ellipse cx="46" cy="82" rx="4" ry="7" transform="rotate(54 46 82)"/>
      <ellipse cx="97" cy="23" rx="4" ry="7" transform="rotate(66 97 23)"/>
      <circle cx="23" cy="34" r="3"/>
    </g>
  );
}

function MonthSheet({ style, date, locale, week, marker }: Pick<Artwork, "date" | "locale" | "week"> & {
  style: MonthStyle; marker: DayMarker;
}) {
  const month = date.toLocaleDateString(locale, { month: "long", timeZone: "UTC" });
  const title = month.charAt(0).toLocaleUpperCase(locale) + month.slice(1);
  const year = date.getUTCFullYear();
  const arch = "M19 355V166a161 161 0 0 1 322 0V355Z";
  return (
    <>
      {style === "BOTANICAL" && <>
        <g className={s.printExtra}>
          <rect x="4" y="12" width="352" height="340" rx="8" className={s.stockFace} stroke="var(--print-paper-edge)"/>
          <path d="M17 150V339H239M112 22H344V228" fill="none" stroke={ink} opacity=".31"/>
          <path d="M18 150V338H239M112 23H343V228" fill="none" stroke="var(--print-paper-light)"/>
        </g>
        <g className={s.printLeaf} transform="scale(.83)"><Sprig/></g>
        <g className={s.printLeaf} transform="translate(360 360) scale(-.65)"><Sprig/></g>
        <text className={s.scriptFace} x="180" y="65" fontSize="38">{title}</text>
        <text x="182" y="95" fontSize="15" letterSpacing="4">{year}</text>
        <path d="M109 90h30m82 0h30" fill="none" stroke={ink} opacity=".55"/>
      </>}
      {style === "ARCH" && <>
        <path d={arch} className={s.dyedFace}/>
        <g className={s.printExtra}>
          <path d={arch} fill="none" stroke="var(--print-foil)" strokeWidth="4.5"/>
          <path d="M27 349H333" fill="none" stroke="var(--print-ink-edge)" strokeWidth="4"/>
          <path d="M14 355H346L342 358H18Z" fill="var(--print-foil)"/>
        </g>
        <g fill="none" stroke={paper} className={s.fanlight}>
          <path d="M26 348V166a154 154 0 0 1 308 0V348Z"/>
          {Array.from({ length: 19 }, (_, index) =>
            <path key={index} d={index % 2 ? "M180 45V31" : "M180 47V23"}
              transform={`rotate(${(index - 9) * 10} 180 69)`}/>)}
          <path d="M116 69H244M83 334H130M230 334H277" opacity=".45"/>
          <path d="M165 69a15 15 0 0 1 30 0" fill={paper}/>
        </g>
        <text x="180" y="102" className={s.printFace} fontSize="26" fill={paper}>{title}</text>
        <text x="182" y="339" fontSize="14" letterSpacing="4" fill={paper}>{year}</text>
      </>}
      {style === "PETALS" && <>
        <path fill="var(--petal)" stroke={ink} strokeWidth="1.2" className={s.cutPaper}
          d="M30 30Q30 2 58 16Q80-6 101 16Q121-6 140 16Q161-6 180 16Q199-6 220 16Q239-6 259 16Q280-6 302 16Q330 2 330 30Q358 30 344 58Q366 80 344 101Q366 121 344 140Q366 161 344 180Q366 199 344 220Q366 239 344 259Q366 280 344 302Q358 330 330 330Q330 358 302 344Q280 366 259 344Q239 366 220 344Q199 366 180 344Q161 366 140 344Q121 366 101 344Q80 366 58 344Q30 358 30 330Q2 330 16 302Q-6 280 16 259Q-6 239 16 220Q-6 199 16 180Q-6 161 16 140Q-6 121 16 101Q-6 80 16 58Q2 30 30 30Z"/>
        <rect x="25" y="25" width="310" height="310" rx="32" fill={paper} stroke={ink} strokeDasharray="1 4" className={s.laidPaper}/>
        <rect className={s.printExtra} x="27" y="26" width="306" height="306" rx="30" fill="none" stroke="var(--print-paper-light)" strokeDasharray="1 4"/>
        {[55, 305].map(x => <g key={x} className={s.emboss} transform={`translate(${x} 55) scale(.7)`}><Blossom/><circle r="4" fill={paper}/></g>)}
        <text x="180" y="67" fontSize="37" fontFamily="Vowly Cormorant, Georgia, serif" fontStyle="italic">{title}</text>
        <text x="182" y="325" fontSize="15" letterSpacing="4">{year}</text>
      </>}
      {style === "ALMANAC" && <>
        <path d="M13 31H347V351H13Z" fill="var(--petal)" stroke={ink}/>
        <path d="M13 338H347M13 344H347" stroke={ink} opacity=".7"/>
        <path d="M13 19H347V318L327 338H13Z" fill={paper} stroke={ink} strokeWidth="1.5" className={s.stockFace}/>
        <path d="M13 19H61V338H13Z" className={s.dyedFace}/>
        <path d="M327 338V318H347Z" className={s.dyedFace}/>
        <g className={s.printExtra}>
          <path d="M19 24V331M23 24V331M53 24V331" fill="none" stroke={paper} opacity=".36" strokeWidth="1.2"/>
          <path d="M61 20H343M61 336H323" stroke="var(--print-paper-light)" fill="none"/>
          <path d="M326 319H346L326 339Z" fill="none" stroke="var(--print-paper-light)" opacity=".74"/>
        </g>
        <text x="0" y="0" transform="translate(48 183) rotate(-90)" fill={paper} className={s.printFace} fontSize="32" letterSpacing="8">{year}</text>
        {[109, 145, 262, 298].map(x => <g key={x} transform={`translate(${x} 4)`}>
          <circle cy="25" r="6"/>
          <rect x="-3.5" width="7" height="28" rx="3.5" fill={paper} stroke={ink} strokeWidth="2" className={s.binding}/>
        </g>)}
        <text x="204" y="74" className={s.printFace} fontSize="31">{title}</text>
        <path d="M68 85H340M68 88H340" stroke={ink}/>
      </>}
      <MonthRows style={style} date={date} week={week} marker={marker}/>
    </>
  );
}

function Bow() {
  return (
    <g className={s.satinFace}>
      <path d="M180 36C131 43 114 86 55 58C37 50 17 53 6 69Q20 59 29 65L21 82Q37 66 58 76C120 96 138 43 180 41C239 38 257 98 306 67Q335 52 354 65L339 51L350 42Q326 38 301 52C251 78 237 29 180 36Z"/>
      <path d="M180 38C154 14 122-5 106 9C83 32 127 60 180 40C204 52 271 41 253 13C241-6 202 20 180 38Z"/>
      <path d="M169 36C121 17 103 20 112 34Q118 46 169 36M189 38C227 21 262 16 243 30Q229 42 189 38"
        fill={paper} opacity=".82"/>
      <path d="M34 59C78 68 78 94 146 52M234 48C303 91 291 45 337 46" fill="none" stroke={paper} opacity=".55"/>
      <rect x="173" y="30" width="14" height="16" rx="4" stroke={paper} strokeWidth="1.5"/>
    </g>
  );
}

function StationeryDrawing({ style, date, locale, month, week, marker, weekday }: Omit<Artwork, "style" | "compact"> & {
  style: Stationery; marker: DayMarker; weekday: string;
}) {
  const number = String(date.getUTCDate()).padStart(2, "0");
  const caption = month.charAt(0).toLocaleUpperCase(locale) + month.slice(1);
  if (style === "LETTER") return (
    <>
      <path d="M15 143L180 8L345 143V302H15Z" stroke={ink} fill="var(--petal)"/>
      <path d="M42 8H318V276H42Z" fill={paper} stroke={ink} strokeWidth="1.3"/>
      <path d="M51 211V17H309V211M126 54H234" fill="none" stroke={ink} opacity=".58"/>
      <text x="180" y="43" fontSize="14" letterSpacing="2">{weekday.toLocaleUpperCase(locale)}</text>
      <text {...marker} x="180" y="127" fontSize="76" className={s.printFace}>{number}</text>
      <text x="180" y="179" fontSize="27" className={s.scriptFace}>{caption}</text>
      <path d="M15 143L180 231L345 143V302H15Z"/>
      <path d="M15 302L180 204L345 302Z" fill={paper} opacity=".16"/>
      <path d="M15 302L180 204L345 302M23 158V293H337V158" fill="none" stroke={paper} opacity=".67"/>
      <circle cx="180" cy="216" r="23" stroke={ink} strokeWidth="2" fill={paper}/>
      <circle cx="180" cy="216" r="19" fill="none" stroke={ink}/>
      <path d="M180 225C162 213 172 202 180 211C188 202 198 213 180 225Z"/>
    </>
  );

  if (style === "RIBBON") return (
    <>
      <Bow/>
      <text x="180" y="108" fontFamily="Vowly Cormorant, Georgia, serif" fontSize="34" fontStyle="italic">{caption}</text>
      <path d="M4 142H59V209H4L16 174ZM356 142H301V209H356L344 174Z"/>
      <path d="M24 197L59 209V197ZM336 197L301 209V197Z" fill={paper}/>
      <path d="M24 197L59 209V197ZM336 197L301 209V197Z" fill={ink} opacity=".43"/>
      <path d="M24 123H336V197H24Z" stroke={paper} strokeWidth="1.5"/>
      {weekStrip(date).map((item, index) => {
        const stamp = item.toISOString().slice(0, 10);
        const selected = date.getUTCDate() === item.getUTCDate();
        return (
          <g key={stamp} data-ribbon-day={stamp} transform={`translate(${54 + 42 * index} 0)`}
            fill={paper} opacity={item.getUTCMonth() === date.getUTCMonth() ? 1 : .65}>
            {selected && <path d="M-18 126H18V191L0 184L-18 191Z" className={s.ribbonTag}/>}
            <text y="145" fontSize="14" fill={selected ? ink : paper}>{week[index]}</text>
            <text {...(selected ? marker : {})} y="175" fontSize="23" className={s.printFace} fill={selected ? ink : paper}>{item.getUTCDate()}</text>
          </g>
        );
      })}
    </>
  );

  if (style === "VOWS") {
    const name = date.toLocaleDateString(locale, { month: "long", timeZone: "UTC" });
    return (
      <>
        <g className={s.printExtra}>
          <ellipse cx="104" cy="205" rx="72" ry="3" className={s.ringShadow}/>
          <ellipse cx="257" cy="205" rx="72" ry="3" className={s.ringShadow}/>
        </g>
        <g fill="none" stroke={ink}>
          {[103, 257].map(x => <g key={x}>
            <circle cx={x} cy="112" r="91" stroke={paper} strokeWidth="12" className={s.ringBand}/>
            <circle cx={x} cy="112" r="94" strokeWidth="2.4" className={s.ringRule}/>
            <circle cx={x} cy="112" r="88"/>
          </g>)}
          <g transform="rotate(18 103 112)" strokeDasharray="34 326">
            <circle pathLength="360" cx="103" cy="112" r="91" stroke={paper} strokeWidth="12" className={s.ringBand}/>
            <circle pathLength="360" cx="103" cy="112" r="94" strokeWidth="2.4" className={s.ringRule}/>
            <circle pathLength="360" cx="103" cy="112" r="88"/>
          </g>
          <g transform="translate(294 26) rotate(23)" fill={paper} strokeWidth="1.5">
            <path d="M0 5L-19-10L-12-19H12L19-10Z" className={s.ringGem}/>
            <path d="M-12-19H0L-8-10H-19Z" fill="var(--print-foil-glint)" stroke="none" className={s.printExtra}/>
            <path d="M-19-10H19M0 5L-8-10L0-19L8-10Z" fill="none"/>
          </g>
          <path d="M31 232H76M284 232H329"/>
        </g>
        <text {...marker} x="90" y="143" className={s.printFace} fontSize="81">{number}</text>
        <text x="267" y="102" fontFamily="Vowly Cormorant, Georgia, serif" fontSize="27" fontStyle="italic">{name}</text>
        <path d="M245 115H289" stroke={ink}/>
        <text x="269" y="147" fontSize="23" letterSpacing="4">{date.getUTCFullYear()}</text>
        <text x="181" y="238" fontSize="16" letterSpacing="2">{weekday.toLocaleUpperCase(locale)}</text>
      </>
    );
  }

  if (style === "SEAL") return (
    <>
      <path d="M7 120Q52 147 116 96L241 98Q314 143 353 111L337 147L352 190Q311 208 245 170L120 170Q43 211 7 194L23 162Z" opacity=".24"/>
      <path d="M8 126Q58 150 111 105M349 120Q313 145 241 105M9 189Q43 203 116 166M350 185Q314 202 243 163"
        stroke={ink} fill="none" opacity=".6"/>
      <path d="M182 10C220 0 229 22 250 26Q286 37 296 80Q327 112 309 150C310 189 304 208 281 226Q258 264 213 265C190 283 168 260 141 269Q101 267 78 226Q46 205 51 171C30 133 63 117 54 94Q54 66 87 49Q107 10 151 15Q165 2 182 10Z" className={s.raisedWax}/>
      <g className={s.printExtra}>
        <circle cx="180" cy="140" r="107" fill="var(--print-wax)" stroke="var(--print-ink-edge)" strokeWidth="2.4"/>
        <path d="M80 105A107 107 0 0 1 236 48M219 239a107 107 0 0 0 63-68"
          fill="none" stroke="var(--print-ink-light)" strokeWidth="2"/>
      </g>
      <g fill="none" stroke={paper}>
        <circle cx="180" cy="140" r="117" strokeWidth="6" opacity=".24"/>
        <circle cx="180" cy="140" r="111"/>
        <circle cx="180" cy="140" r="105" strokeWidth="2.4" strokeDasharray=".4 6.2" strokeLinecap="round"/>
        <path d="M144 89H216M144 178H216M78 77Q97 32 144 25M119 244Q155 267 209 257" opacity=".6"/>
      </g>
      <g fill={paper}>
        <text x="181" y="76" fontSize="14" letterSpacing="1.6">{weekday.toLocaleUpperCase(locale)}</text>
        <text {...marker} x="180" y="162" fontSize="76" className={s.printFace}>{number}</text>
        <text x="180" y="207" fontSize="20" fontFamily="Vowly Cormorant, Georgia, serif" letterSpacing=".4">{caption}</text>
        <path d="M180 219l3 5 5 2-5 2-3 5-3-5-5-2 5-2Z"/>
      </g>
    </>
  );

  return <MonthSheet style={style} date={date} locale={locale} week={week} marker={marker}/>;
}

export function CalendarArt({ style, date, locale, month, week, compact }: Artwork) {
  const id = "cal-" + useId();
  const stamp = date.toISOString().slice(0, 10);
  const marker = compact ? { "data-sample-day": stamp } : { "data-selected-day": stamp };
  const day = date.getUTCDate();
  const number = String(day).padStart(2, "0");
  const weekday = date.toLocaleDateString(locale, { weekday: "long", timeZone: "UTC" });
  const shared = { "aria-hidden": true, focusable: false, "data-calendar-art": style, textAnchor: "middle" } as const;

  if (style === "FILM") {
    return (
      <svg {...shared} className={s.film} viewBox="0 0 360 246">
        <path fillRule="evenodd" d={"M1 0H359V246H1Z" + sprockets} fill="#24201d"/>
        <rect x="31" y="6" width="298" height="234" rx="5" fill="#eee5ca"/>
        <path d="M180 123V6H324Q329 6 329 11V54Z" fill="#b9a78b"/>
        <path d="M31 123H329M180 6V240" stroke="#332d25" opacity=".62"/>
        <g fill="none" stroke="#3b342c">
          <circle cx="180" cy="123" r="84" strokeWidth="2"/>
          <circle cx="180" cy="123" r="78"/>
          <path d="M45 42V20H66M294 20H315V42M45 204V226H66M294 226H315V204" strokeWidth="2"/>
        </g>
        <path d="M72 8H288V36H72ZM75 210H285V236H75Z" fill="#eee5ca"/>
        <g fill="#2b2520">
          <text x="180" y="28" fontSize="16" letterSpacing="2">{month.toLocaleUpperCase(locale)}</text>
          <text {...marker} x="180" y="160" fontSize="103" fontWeight="500" letterSpacing="-5">{number}</text>
          <text x="180" y="229" fontSize="15" letterSpacing="2">{weekday.toLocaleUpperCase(locale)}</text>
        </g>
      </svg>
    );
  }

  if (style === "CARVED") {
    const grid = monthGrid(date);
    const rows = grid.length / 7;
    return (
      <svg {...shared} className={s.carved} viewBox="0 0 360 390">
        <CarvedFrame/>
        <text x="180" y="116" fill="#982b2c" fontFamily="Vowly Triodion, Vowly Cormorant, Georgia, serif"
          fontSize="30">{month.slice(0, 1).toLocaleUpperCase(locale) + month.slice(1)}</text>
        <path d="M51 127H309M51 152H309" stroke="#c88a67"/>
        <g fill="#89252a" fontSize="14" fontWeight="550">
          {week.map((label, index) => <text key={index} x={69 + 37 * index} y="145">{label}</text>)}
        </g>
        {grid.map((value, i) => value && (
          <g key={value} data-carved-day={value}
            transform={`translate(${69 + 37 * (i % 7)} ${155 + (Math.floor(i / 7) + .5) * 167 / rows})`}>
            {value === day && <path d="M0-15C4-11 12-15 13-8Q18 0 13 8C12 15 4 11 0 15C-4 11-12 15-13 8Q-18 0-13-8C-12-15-4-11 0-15"
              fill="#982b2c"/>}
            <text {...(value === day ? marker : {})} y="6.5" fontSize="18" fontWeight={value === day ? 600 : 400}
              fill={value === day ? "#fff6e6" : "#462320"}>{value}</text>
          </g>
        ))}
      </svg>
    );
  }

  if (style === "TICKET") {
    const monthName = date.toLocaleDateString(locale, { month: "long", timeZone: "UTC" });
    return (
      <svg {...shared} className={s.ticket} viewBox="0 0 360 202">
        <path fill="currentColor"
          d="M6 2H253a10 10 0 0 0 20 0H354V83a18 18 0 0 0 0 36V200H273a10 10 0 0 0-20 0H6V119A18 18 0 0 0 6 83Z"/>
        <g fill="none" stroke="var(--theme-bg)">
          <path strokeDasharray="4 5" strokeWidth="2" d="M263 17V185"/>
          <path d="M16 12H242L253 23V179L242 190H16V129Q50 101 16 73ZM30 50H239M30 150H239" opacity=".78"/>
        </g>
        <g fill="var(--theme-bg)">
          <text x="135" y="38" fontSize="15" letterSpacing="2.2">{weekday.toLocaleUpperCase(locale)}</text>
          <text {...marker} x="135" y="133" fontFamily="Vowly Studio Display, Georgia, serif" fontSize="85">{number}</text>
          <path d="M60 91l3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM210 91l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>
          <text x="135" y="177" fontSize="18" letterSpacing="2">{monthName.toLocaleUpperCase(locale)}</text>
          <g transform="translate(307 101) rotate(-90)">
            <text y="15" fontSize="33" letterSpacing="5" fontWeight="500">{date.getUTCFullYear()}</text>
            <path d="M-83-19h166" stroke="var(--theme-bg)" strokeWidth="11" strokeDasharray="2 2 4 2 1 4 3 2 5 4 1 3"/>
          </g>
        </g>
      </svg>
    );
  }

  if (style !== "ORBIT") {
    const height = { LETTER: 309, RIBBON: 215, VOWS: 250, SEAL: 280, BOTANICAL: 360, ARCH: 360, PETALS: 360, ALMANAC: 360 };
    return (
      <svg {...shared} className={s.stationery} style={materialStyle(id, style)} viewBox={`0 0 360 ${height[style]}`}>
        <MaterialInks id={id} style={style}/>
        <StationeryDrawing style={style} date={date} locale={locale} month={month} week={week} marker={marker} weekday={weekday}/>
      </svg>
    );
  }

  return (
    <svg {...shared} className={s.orbit} style={materialStyle(id, "ORBIT")} viewBox="0 0 360 360">
      <MaterialInks id={id} style="ORBIT"/>
      <g className={s.printExtra}>
        <circle cx="180" cy="180" r="177" className={s.orbitFoil}/>
        <circle cx="180" cy="180" r="165" className={s.stockFace}/>
        <circle cx="180" cy="180" r="117" fill="none" stroke={paper} strokeWidth="7" opacity=".8"/>
        <circle cx="180" cy="180" r="105" className={s.stockFace} stroke="var(--print-paper-edge)" strokeWidth="2"/>
      </g>
      <g fill="none" stroke="currentColor">
        <circle cx="180" cy="180" r="178" opacity=".4"/>
        <circle cx="180" cy="180" r="171" strokeDasharray="1 4.37"/>
        <circle cx="180" cy="180" r="113" opacity=".5"/>
        <circle cx="180" cy="180" r="108"/>
      </g>
      {weekStrip(date).map((item, index) => {
        const angle = 2 * Math.PI * index / 7;
        const x = 180 + Math.round(142 * Math.sin(angle));
        const y = 180 - Math.round(142 * Math.cos(angle));
        const iso = item.toISOString().slice(0, 10);
        return (
          <g key={iso} data-orbit-day={iso}>
            <path d="M180 30l2 7 5 1-5 2-2 7-2-7-5-2 5-1Z" fill="currentColor" transform={`rotate(${(index + .5) * 360 / 7} 180 180)`}/>
            {iso === stamp && <circle cx={x} cy={y} r="26" fill="currentColor"/>}
            <g fill={iso === stamp ? "var(--theme-bg)" : "currentColor"}>
              <text className={s.orbitWeekday} x={x} y={y - 4} fontSize="13" fontWeight="500">{week[index]}</text>
              <text x={x} y={y + 15} fontSize="18" fontWeight="500">{item.getUTCDate()}</text>
            </g>
          </g>
        );
      })}
      <g fill="currentColor">
        <text className={s.orbitWeekdayMain} x="180" y="126" fontSize="14" letterSpacing="1.5">{weekday.toLocaleUpperCase(locale)}</text>
        <text {...marker} className={s.orbitNumber} x="180" y="207" fontFamily="Vowly Studio Display, Georgia, serif" fontSize="82">{number}</text>
        <text className={s.orbitMonth} x="180" y="238" fontSize="16" letterSpacing=".4">{month.toLocaleUpperCase(locale)}</text>
      </g>
    </svg>
  );
}
