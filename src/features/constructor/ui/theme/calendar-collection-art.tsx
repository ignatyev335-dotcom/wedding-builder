import type { CalendarStyleCode } from "@/entities/wedding/model";
import { monthGrid, weekStrip } from "./guest-flow";
import s from "./calendar-collection-art.module.css";

const frames = {
  FOLIO: { layout: "spread", height: 258 },
  GATE: { layout: "garden", height: 324 },
  POSTCARD: { layout: "postmark", height: 245 },
  SIGNATURE: { layout: "signature", height: 190 },
  TAPESTRY: { layout: "weave", height: 300 },
} as const satisfies Partial<Record<CalendarStyleCode, { layout: string; height: number }>>;

export type CollectionCalendarCode = keyof typeof frames;

export function isCollectionCalendar(style: CalendarStyleCode): style is CollectionCalendarCode {
  return Object.hasOwn(frames, style);
}

const paper = "var(--cal-paper)";
const accent = "var(--cal-accent)";
const ink = "var(--cal-ink)";
const face = "var(--cal-face)";
const shade = "var(--cal-shade)";
const rule = "var(--cal-rule)";
const foil = "var(--cal-foil)";
type Marker = { "data-sample-day": string } | { "data-selected-day": string };
type DayProps = { date: Date; week: readonly string[]; marker: Marker };

function DateGrid({ date, week, marker, variant }: DayProps & { variant: "folio" | "gate" }) {
  const offset = variant === "folio" ? 139 : 56;
  const pitch = variant === "folio" ? 29 : 41.3;
  const start = variant === "folio" ? 87 : 126;
  const height = variant === "folio" ? 148 : 151;
  const month = monthGrid(date);
  const rise = height / (month.length / 7);
  const x = (index: number) => offset + index % 7 * pitch;
  const size = variant === "folio" ? 15 : 18;
  return <g fill={ink}>
    <path d={"M" + (offset - pitch * .47) + " " + start + "h" + pitch * 6.94} stroke={rule}/>
    {week.map((label, index) => <text key={index} x={x(index)} y={start - 9} fontSize={size - 3} fontWeight="600">{label}</text>)}
    {month.map((day, index) => day && <g key={day} data-collection-month-day={day}
      transform={"translate(" + x(index) + " " + (start + (Math.floor(index / 7) + .5) * rise) + ")"}>
      {day === date.getUTCDate() && (variant === "folio"
        ? <rect x="-12" y="-10" width="24" height="22" rx="3" fill={accent}/>
        : <path d="M-11-11H11L17 0 11 12H-11L-17 0Z" fill={accent}/>)}
      <text {...(day === date.getUTCDate() ? marker : {})} y="5.8" fontSize={size}
        fill={day === date.getUTCDate() ? paper : ink} fontWeight={day === date.getUTCDate() ? 650 : 450}>{day}</text>
    </g>)}
  </g>;
}

function StampRose() {
  return <path d="M0-11C8-15 13-7 10-1C16 6 7 11 2 9C-4 16-13 8-10 2C-16-3-9-13-3-10Z" fill="none" stroke={foil} strokeWidth="1.25"/>;
}

function IronLeaf({ x, side }: { x: number; side: 1 | -1 }) {
  return <g transform={"translate(" + x + " 94) scale(" + side + " 1)"} fill="none" stroke={foil}>
    <path d="M0 15C8-12 24-36 49-46M3 3C3-12 3-20 1-27C12-22 14-13 10-10M12-10C14-27 21-35 30-38C29-25 23-19 19-16M24-27C33-40 44-48 54-48C49-37 40-35 32-35"/>
    <path d="M6 17c13-14 21-17 34-17-1 10-13 16-24 13M21-16c11-10 22-12 32-8-7 7-16 9-24 6"/>
  </g>;
}

function PostcardWeek({ date, week, marker }: DayProps) {
  const day = date.toISOString().slice(0, 10);
  return <g fill={ink}>
    {weekStrip(date).map((item, index) => {
      const stamp = item.toISOString().slice(0, 10);
      const selected = day === stamp;
      return <g key={stamp} data-collection-week-day={stamp} transform={"translate(" + (51 + index * 43) + " 0)"}>
        {selected && <rect x="-17" y="146" width="34" height="61" rx="13" fill={accent}/>}
        <text y="165" fontSize="13" fill={selected ? paper : ink}>{week[index]}</text>
        <text {...(selected ? marker : {})} y="194" fontSize="22" className={s.serif}
          fill={selected ? paper : ink} fontWeight={selected ? 650 : 500}>{item.getUTCDate()}</text>
      </g>;
    })}
  </g>;
}

export function CollectionCalendarArt({ style, date, locale, week, compact }: {
  style: CollectionCalendarCode; date: Date; locale: string; week: readonly string[]; compact: boolean;
}) {
  const { layout, height } = frames[style];
  const stamp = date.toISOString().slice(0, 10);
  const marker = compact ? { "data-sample-day": stamp } : { "data-selected-day": stamp };
  const number = String(date.getUTCDate()).padStart(2, "0");
  const month = date.toLocaleDateString(locale, { month: "long", timeZone: "UTC" });
  const title = month.charAt(0).toLocaleUpperCase(locale) + month.slice(1);
  const weekday = date.toLocaleDateString(locale, { weekday: "long", timeZone: "UTC" });
  const year = date.getUTCFullYear();
  const serif = s.serif;
  return <svg className={s.calendar} viewBox={"0 0 360 " + height} aria-hidden="true" focusable="false"
    data-calendar-art={style} data-calendar-layout={layout} textAnchor="middle">
    {style === "FOLIO" && <>
      <path d="M11 26Q71 9 121 24Q232 9 347 30V246Q232 227 121 245Q71 229 11 242Z" fill={shade}/>
      <path d="M9 20Q74 2 122 22Q225 6 348 22V239Q222 224 122 241Q68 224 9 236Z" fill={paper} stroke={rule}/>
      <path d="M16 25Q81 13 119 27V235Q71 221 16 229Z" fill={face}/>
      <path d="M119 23Q126 55 124 237M20 31V223M339 32V227" fill="none" stroke={rule}/>
      <path d="M24 62H100M33 176H92M49 195H76" fill="none" stroke={foil}/>
      <g transform="translate(62 45) scale(.8)"><StampRose/></g>
      <text x="64" y="140" className={serif} fontSize="71" fill={accent}>{number}</text>
      <text x="64" y="165" className={serif} fontSize="20" fontStyle="italic" fill={ink}>{title}</text>
      <text x="64" y="215" fontSize="12" letterSpacing="2.4" fill={ink}>{year}</text>
      <text x="226" y="56" className={serif} fontSize="25" fill={ink}>{title}</text>
      <DateGrid date={date} week={week} marker={marker} variant="folio"/>
    </>}
    {style === "GATE" && <>
      <path d="M12 306V78Q39 25 103 29C144 31 164 21 180 6C196 21 216 31 257 29Q321 25 348 78V306Z"
        fill={face} stroke={accent} strokeWidth="2"/>
      <path d="M20 297V82Q48 34 104 37C141 40 158 30 180 15C202 30 219 40 256 37Q312 34 340 82V297Z"
        fill="none" stroke={foil}/>
      <path d="M25 92V286H335V92M39 285H321M133 296H227" fill="none" stroke={rule}/>
      <IronLeaf x={38} side={1}/><IronLeaf x={322} side={-1}/>
      <path d="M180 31l3 6 7 1-6 4 2 8-6-4-6 4 2-8-6-4 7-1Z" fill={foil}/>
      <text x="180" y="83" className={serif} fontSize="28" fill={ink}>{title}</text>
      <DateGrid date={date} week={week} marker={marker} variant="gate"/>
      <text x="180" y="321" fontSize="12" letterSpacing="3" fill={ink}>{year}</text>
    </>}
    {style === "POSTCARD" && <>
      <path d="M13 21H347V235H13Z" fill={shade}/>
      <rect x="10" y="12" width="336" height="216" rx="5" fill={face} stroke={rule}/>
      <rect x="19" y="20" width="318" height="200" rx="2" fill="none" stroke={foil}/>
      <path d="M29 135H326M29 213H326M196 32V119" fill="none" stroke={rule}/>
      <path d="M34 79C56 50 91 45 131 55M39 70Q64 41 96 48M34 87Q68 71 106 75"
        fill="none" stroke={foil} strokeWidth="1.6"/>
      <text x="105" y="109" className={serif} fontSize="28" fontStyle="italic" fill={ink}>{title}</text>
      <rect x="232" y="30" width="80" height="88" rx="1" fill={paper} stroke={rule} strokeWidth="2" strokeDasharray="1 3.2"/>
      <rect x="238" y="36" width="68" height="76" rx="1" fill="none" stroke={foil}/>
      <text x="272" y="87" className={serif} fontSize="48" fill={accent}>{number}</text>
      <text x="272" y="102" fontSize="10" letterSpacing="2" fill={ink}>{year}</text>
      <path d="M209 54Q229 44 248 54M209 62Q229 52 248 62" fill="none" stroke={foil} opacity=".7"/>
      <PostcardWeek date={date} week={week} marker={marker}/>
    </>}
    {style === "SIGNATURE" && <>
      <path d="M4 23H356M4 168H356M181 44V147" fill="none" stroke={rule}/>
      <path d="M20 181h32m256 0h32M173 23l7-7 7 7-7 7Z" stroke={foil} fill="none"/>
      <path d="M17 33H148M210 155H343" fill="none" stroke={foil} opacity=".65"/>
      <text {...marker} x="83" y="141" fill={accent} className={serif} fontSize="132" fontWeight="520" letterSpacing="-6">{number}</text>
      <text x="268" y="71" fill={ink} fontSize="14" letterSpacing="1.1">{weekday.toLocaleUpperCase(locale)}</text>
      <text x="268" y="115" fill={ink} className={serif} fontStyle="italic" fontSize="35">{title}</text>
      <text x="269" y="139" fill={ink} fontSize="14" letterSpacing="3">{year}</text>
    </>}
    {style === "TAPESTRY" && <>
      <path d="M55 25H305V249L180 282 55 249Z" fill={shade}/>
      <path d="M59 21H301V245L180 272 59 245Z" fill={face} stroke={rule}/>
      <path d="M69 30H291V237L180 261 69 237Z" fill="none" stroke={foil} strokeDasharray="2.5 3.5"/>
      <path d="M87 36V227M273 36V227M109 65H251M112 202H248" fill="none" stroke={rule}/>
      {[76, 284].map(x => <g key={x} transform={"translate(" + x + " 26)"} fill="none" stroke={foil}>
        <path d="M0 21l8 13-8 13-8-13Zm0 26 8 13-8 13-8-13Zm0 26 8 13-8 13-8-13Zm0 26 8 13-8 13-8-13Zm0 26 8 13-8 13-8-13Zm0 26 8 13-8 13-8-13Z"/>
      </g>)}
      <path d="M49 16H311M57 16V24M303 16V24" fill="none" stroke={foil} strokeWidth="3" strokeLinecap="round"/>
      <circle cx="49" cy="16" r="5" fill={accent}/><circle cx="311" cy="16" r="5" fill={accent}/>
      <text x="180" y="52" fontSize="14" letterSpacing="2" fill={ink}>{weekday.toLocaleUpperCase(locale)}</text>
      <text {...marker} x="180" y="157" fill={accent} className={serif} fontSize="95">{number}</text>
      <text x="180" y="188" fill={ink} className={serif} fontSize="31" fontStyle="italic">{title}</text>
      <text x="180" y="223" fill={ink} fontSize="14" letterSpacing="3">{year}</text>
      <g transform="translate(180 241) scale(.48)"><StampRose/></g>
      <path d="M180 271v14m-7 9 7-11 7 11Z" fill="none" stroke={foil} strokeWidth="2"/>
    </>}
  </svg>;
}
