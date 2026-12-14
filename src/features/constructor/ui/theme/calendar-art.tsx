import type { CalendarStyleCode } from "@/entities/wedding/model";
import { monthGrid, weekStrip } from "./guest-flow";
import s from "./calendar-art.module.css";

type Artwork = {
  style: Extract<CalendarStyleCode, "FILM" | "CARVED" | "TICKET" | "ORBIT">;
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

export function CalendarArt({ style, date, locale, month, week, compact }: Artwork) {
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

  return (
    <svg {...shared} className={s.orbit} viewBox="0 0 360 360">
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
              <text x={x} y={y - 4} fontSize="13" fontWeight="500">{week[index]}</text>
              <text x={x} y={y + 15} fontSize="18" fontWeight="500">{item.getUTCDate()}</text>
            </g>
          </g>
        );
      })}
      <g fill="currentColor">
        <text x="180" y="126" fontSize="14" letterSpacing="1.5">{weekday.toLocaleUpperCase(locale)}</text>
        <text {...marker} x="180" y="207" fontFamily="Vowly Studio Display, Georgia, serif" fontSize="82">{number}</text>
        <text x="180" y="238" fontSize="16" letterSpacing=".4">{month.toLocaleUpperCase(locale)}</text>
      </g>
    </svg>
  );
}
