import { useId } from "react";
import { monthGrid, weekStrip } from "./guest-flow";
import s from "./calendar-journal.module.css";

const designs = ["VERANDA", "HERBARIUM", "DUET", "KNOT", "CAMEO", "PLEDGE"] as const;
export type JournalCalendarCode = typeof designs[number];
export function isJournalCalendar(code: string): code is JournalCalendarCode {
  return designs.some(item => item === code);
}

const ink = "var(--theme-accent)", paper = "var(--theme-bg)";
const heart = "M0 16 C-6 10 -21 3 -18 -9 Q-13 -21 0 -11 Q13 -21 18 -9 C21 3 6 10 0 16Z";

function Sprig() {
  return <g fill="currentColor">
    <path d="M0 0Q41 -3 77 -47M33 -10Q30 -31 16 -41M53 -23L79 -21" stroke="currentColor" fill="none" strokeWidth="1.2"/>
    <path d="M14 -2Q3 -15 -10 -11Q-2 2 14 -2M24 -7Q9 -12 8 -27Q23 -23 24 -7M32 -10Q12 -7 11 8Q28 4 32 -10M49 -19Q27 -17 23 -34Q44 -34 49 -19M39 -14Q53 -27 43 -44Q35 -33 39 -14M52 -22Q72 -22 80 -7Q57 -6 52 -22M62 -30Q49 -52 63 -66Q69 -51 62 -30M69 -38Q74 -59 96 -63Q94 -46 69 -38M68 -36Q88 -42 99 -31Q83 -25 68 -36" opacity=".8"/>
    <circle cx="13" cy="-44" r="3.3"/><circle cx="5" cy="-40" r="2"/><circle cx="82" cy="-21" r="3.5"/>
  </g>;
}

function Bow({ fill }: {fill:string}) {
  return <g transform="translate(180 46)" fill={fill} stroke={ink} strokeWidth=".8">
    <path d="M0 0Q-7 32 -80 42L-68 30L-86 25Q-24 23 0 0M0 0Q21 39 71 40L63 27L81 23Q29 19 0 0"/>
    <path d="M0 1Q-77 -65 -67 -8Q-66 16 0 1Q65 15 68 -10Q73 -62 0 1Z"/>
    <path d="M0 1Q-66 -21 -65 -4Q-64 12 0 1Q65 12 65 -4Q64 -22 0 1" fill={ink}/>
    <rect x="-7" y="-10" width="14" height="19" rx="5"/>
  </g>;
}

type Props = {style:JournalCalendarCode; date:Date; locale:string; week:string[]; compact:boolean};

export function JournalCalendar({style, date, locale, week, compact}:Props) {
  const prefix = useId().replace(/:/g, "");
  const paint = (key:string) => "url(#"+prefix+key+")";
  const stamp = date.toISOString().slice(0,10);
  const marker = compact ? {"data-sample-day":stamp} : {"data-selected-day":stamp};
  const day = date.getUTCDate(), year = date.getUTCFullYear();
  const part = (field:"month"|"weekday") => new Intl.DateTimeFormat(locale, {[field]:"long",timeZone:"UTC"}).format(date);
  const month = part("month"), weekday = part("weekday");
  const arch = style === "VERANDA", knot = style === "KNOT", herbs = style === "HERBARIUM";
  const foreground = arch ? paper : ink;
  const cells = monthGrid(date);
  const isWeek = style === "PLEDGE";
  const height = isWeek ? 228 : style === "DUET" ? 280 : 392;
  const head = arch ? 115 : knot ? 126 : 100;
  // Keep the entire heart inside the plate even for months with six rows.
  const rows = cells.length / 7;
  const line = Math.min(41, ((herbs ? 325 : 347) - head - 47) / (rows - 1 + .77));
  const digits = String(day).padStart(2,"0");
  return <svg viewBox={"0 0 360 "+height} className={s.calendar} data-calendar-art={style}
    aria-hidden="true" focusable="false" fill={foreground} textAnchor="middle">
    <defs>
      <linearGradient id={prefix+"stock"} x1="0" x2="1" y1="0" y2="1">
        <stop stopColor={arch ? ink : "#fff"}/><stop offset=".46" stopColor={arch ? ink : paper}/>
        <stop offset="1" stopColor={arch ? "var(--theme-text)" : "color-mix(in srgb,var(--theme-bg) 91%,var(--theme-accent))"}/>
      </linearGradient>
      <linearGradient id={prefix+"foil"} x1="0" x2="1" y2=".3">
        {["#987344","#f7dfb4","#ad884f","#fff0ca","#ad8148"].map((color,i)=>
          <stop key={color} offset={i/4} stopColor={color}/>)}
      </linearGradient>
      <linearGradient id={prefix+"silk"}>
        {[0,1,2,3,4,5,6].map(i=><stop key={i} offset={i/6} stopColor={i%2 ? ink : "color-mix(in srgb,var(--theme-accent) 50%,white)"}/>)}
      </linearGradient>
    </defs>
    {arch && <>
      <path d="M8 380V172a172 162 0 0 1 344 0V380Z" fill={paint("stock")}/>
      <path d="M17 371V172a163 153 0 0 1 326 0V371Z" stroke={paint("foil")} fill="none" strokeWidth="1.3"/>
      <g transform="translate(180 56)" stroke={paint("foil")} fill="none">
        <circle cx="-8" r="12" strokeWidth="2"/><circle cx="8" r="12" strokeWidth="2"/>
        <path d="M-78 3H-31M31 3H78M0 -25V-18M-9 -22L-5 -16M9 -22L5 -16"/>
      </g>
    </>}
    {herbs && <>
      <rect x="17" y="12" width="326" height="368" rx="3" fill={paint("stock")} stroke={paint("foil")}/>
      <path d="M94 30H328V287M32 107V362H266" fill="none" stroke={ink} opacity=".35"/>
      <g transform="translate(21 82) rotate(-12)"><Sprig/></g>
      <g transform="translate(342 344) rotate(177) scale(.66)"><Sprig/></g>
    </>}
    {knot && <>
      <rect x="20" y="42" width="320" height="339" rx="8" fill={paint("stock")} stroke={ink} strokeOpacity=".24"/>
      <path d="M20 50H340" stroke={paint("silk")} strokeWidth="11"/>
      <Bow fill={paint("silk")}/>
    </>}
    {(arch || herbs || knot) && <>
      <text x="180" y={head-12} className={s.month}>{month}</text>
      <text x="180" y={head+14} className={s.year}>{year}</text>
      <path d={`M64 ${head+25}H296`} stroke={foreground} opacity=".32"/>
      {week.map((label,i)=><text key={i} x={60+40*i} y={head+49} fontSize="16">{label}</text>)}
      {cells.map((number,i)=>number && <g key={i} transform={`translate(${60+40*(i%7)} ${head+47+line*(.77+Math.floor(i/7))})`}>
        {number===day && <path d={heart} fill={foreground} transform="scale(.97)"/>}
        <text y="5" fontSize="18" fill={number===day ? (arch ? ink : paper) : foreground}
          {...(number===day ? marker : {})}>{number}</text>
      </g>)}
    </>}
    {style==="DUET" && <>
      <g fill={paint("stock")} stroke={paint("foil")} strokeWidth="2.5">
        <ellipse cx="106" cy="139" rx="94" ry="127" transform="rotate(-18 106 139)"/>
        <ellipse cx="254" cy="139" rx="94" ry="127" transform="rotate(18 254 139)"/>
      </g>
      <ellipse cx="106" cy="139" rx="94" ry="127" transform="rotate(-18 106 139)" stroke={paint("foil")} fill="none" strokeWidth="2"/>
      <text x="95" y="164" fontSize="90" className={s.display} {...marker}>{digits}</text>
      <text x="258" y="132" fontSize="25" className={s.display}>{month}</text>
      <text x="258" y="162" className={s.year}>{year}</text>
    </>}
    {style==="CAMEO" && <>
      <ellipse cx="180" cy="196" rx="145" ry="183" fill={paint("stock")} stroke={paint("foil")} strokeWidth="3"/>
      <ellipse cx="180" cy="196" rx="135" ry="173" stroke={ink} strokeDasharray="1 5" strokeLinecap="round" fill="none"/>
      <g transform="translate(170 313) scale(.86)"><Sprig/></g><g transform="translate(190 313) scale(-.86 .86)"><Sprig/></g>
      <text x="180" y="99" className={s.month}>{month}</text>
      <text x="180" y="214" fontSize="119" className={s.display} {...marker}>{digits}</text>
      <text x="180" y="256" className={s.year}>{year}</text>
    </>}
    {isWeek && <>
      <rect x="6" y="10" width="348" height="208" rx="7" fill={paint("stock")} stroke={paint("foil")}/>
      <text x="180" y="57" className={s.month}>{month} {year}</text>
      <path d="M28 75H332" stroke={paint("foil")}/>
      {weekStrip(date).map((current,i)=><g key={i} transform={`translate(${45+i*45} 105)`}>
        <text fontSize="16">{week[i]}</text>
        {current.getUTCDate()===day && <path transform="translate(0 29) scale(1.13)" d={heart} fill={ink}/>}
        <text y="35" fontSize="19" {...(current.getUTCDate()===day ? marker : {})} fill={current.getUTCDate()===day ? paper : ink}>{current.getUTCDate()}</text>
      </g>)}
      <text x="180" y="192" fontSize="23" className={s.display}>{weekday}</text>
    </>}
  </svg>;
}
