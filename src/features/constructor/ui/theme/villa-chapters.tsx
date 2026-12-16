import Image from "next/image";
import { useState, type CSSProperties } from "react";

import type { LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import type { IllustratedChapter } from "./chapters";
import { monthGrid } from "./guest-flow";
import { VillaMonogram } from "./villa-cover";
import css from "./villa-chapters.module.css";

const locales = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const weekdays = {
  RU: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  EN: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  ZH: ["一", "二", "三", "四", "五", "六", "日"],
};

const rubrics = {
  WELCOME: { RU: "Письмо", EN: "A letter", ZH: "邀请函" },
  GALLERY: { RU: "Мы", EN: "Us", ZH: "我们的故事" },
  COUNTDOWN: { RU: "В ожидании", EN: "Counting down", ZH: "期待相见" },
  TIMELINE: { RU: "Распорядок", EN: "Our day", ZH: "当日安排" },
  MAP: { RU: "Место", EN: "Venue", ZH: "婚礼场地" },
  TRANSFER: { RU: "Дорога", EN: "Getting there", ZH: "交通" },
  DRESS_CODE: { RU: "Стиль", EN: "Style", ZH: "着装" },
  WISHLIST: { RU: "С заботой", EN: "With care", ZH: "心意" },
  COORDINATOR: { RU: "На связи", EN: "Get in touch", ZH: "联系方式" },
  FAQ: { RU: "Детали", EN: "Details", ZH: "婚礼细节" },
  RSVP: { RU: "Ответ", EN: "RSVP", ZH: "回复" },
  POST_WEDDING: { RU: "После свадьбы", EN: "After the wedding", ZH: "婚礼之后" },
  FINAL: { RU: "С любовью", EN: "With love", ZH: "爱你们的" },
} satisfies Record<IllustratedChapter | "FINAL", Record<LanguageCode, string>>;

// Numbers are counted in rendered DOM order, including the optional fixed greeting.
// They never become part of the editor's block identifiers or a saved text.
export function VillaEmblem({ chapter, language }: {
  chapter: IllustratedChapter | "FINAL";
  language: LanguageCode;
}) {
  return (
    <div className={css.rubric} data-villa-rubric={chapter} aria-hidden="true">
      {rubrics[chapter][language]}
    </div>
  );
}

function writtenDate(date: Date, language: LanguageCode, weekday = false) {
  return new Intl.DateTimeFormat(locales[language], {
    dateStyle: weekday ? "full" : "long", timeZone: "UTC",
  }).format(date).replace(/\sг\.$/, "");
}

export function VillaCalendar({ date, language }: { date: Date; language: LanguageCode }) {
  // invitationDay() and monthGrid() share the same UTC, Monday-first civil calendar.
  const cells = monthGrid(date);
  const stamp = date.toISOString().slice(0, 10);
  const month = new Intl.DateTimeFormat(locales[language], {
    month: "long", timeZone: "UTC",
  }).format(date);
  const year = date.getUTCFullYear();

  return (
    <div data-invitation-date={stamp} data-calendar-style="VILLA" className={css.calendar}>
      <time dateTime={stamp}>{writtenDate(date, language, true)}</time>
      <div className={css.sheet} aria-hidden="true">
        <div className={css.month}>
          {language === "ZH" ? <><i>{year}年</i> {month}</> : <>{month} <i>{year}</i></>}
        </div>
        <div className={css.days} data-month-grid="">
          {weekdays[language].map(day => <small key={day}>{day}</small>)}
          {Array.from({ length: 42 }, (_, i) => (
            <span key={i} data-selected-day={cells[i] === date.getUTCDate() ? stamp : undefined}>
              {cells[i]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const units = ["days", "hours", "minutes", "seconds"] as const;
const ruForms = {
  days: ["день", "дня"],
  hours: ["час", "часа"],
  minutes: ["минута", "минуты"],
  seconds: ["секунда", "секунды"],
};
const ruPlurals = new Intl.PluralRules("ru");

function unitText(unit: typeof units[number], n: number, language: LanguageCode) {
  const name = weddingCopy[language][unit].toLowerCase();
  if (language === "RU") {
    const form = ruPlurals.select(n);
    if (form === "one") return ruForms[unit][0];
    if (form === "few") return ruForms[unit][1];
  }
  return language === "EN" && n === 1 ? name.slice(0, -1) : name;
}

export function VillaCountdown({ values, language }: {
  values: readonly [number, number, number, number];
  language: LanguageCode;
}) {
  return (
    <div role="timer" aria-live="off" className={css.timer} data-countdown-art="VILLA" data-countdown-style="VILLA">
      {units.map((unit, index) => {
        const input = values[index];
        const value = Number.isFinite(input) ? Math.max(0, Math.trunc(input)) : 0;
        const digits = String(value).padStart(index === 0 ? 1 : 2, "0");
        return (
          <div key={unit} data-countdown-unit={unit}>
            <strong
              style={{ "--villa-places": digits.length } as CSSProperties}
              data-countdown-value={unit}
              suppressHydrationWarning
            >
              {digits}
            </strong>
            <small suppressHydrationWarning>{unitText(unit, value, language)}</small>
          </div>
        );
      })}
    </div>
  );
}

const engraving = "/vowly/villa/villa-landscape.svg";

export function VillaLandscape({ photo, language, afterWedding = false }: {
  photo?: string | null;
  language: LanguageCode;
  afterWedding?: boolean;
}) {
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const src = photo && unavailable !== photo ? photo : null;
  const alt = afterWedding
    ? { RU: "Свадебная фотография", EN: "Wedding photograph", ZH: "婚礼照片" }
    : { RU: "Фото площадки", EN: "Venue photo", ZH: "场地照片" };

  return (
    <figure className={afterWedding ? css.keepsake : css.venue}
      data-villa-venue={afterWedding ? undefined : ""}
      data-venue-photo={src && !afterWedding ? "" : undefined}
    >
      {src ? (
        <Image src={src} width={afterWedding ? 800 : 1240} height={afterWedding ? 800 : 620}
          unoptimized loading="lazy" alt={alt[language]} onError={() => setUnavailable(src)}/>
      ) : (
        <Image src={engraving} alt="" width={640} height={340} unoptimized loading="lazy" className={css.engraving}/>
      )}
    </figure>
  );
}

export function VillaPhone() {
  return <div aria-hidden="true" className={css.phone}/>;
}

export function VillaColophon({ first, second, date, language }: {
  first: string;
  second: string;
  date: Date | null;
  language: LanguageCode;
}) {
  return (
    <section className={css.closing} data-villa-end="">
      <VillaEmblem chapter="FINAL" language={language}/>
      <h2>{{ RU: "До скорой встречи!", EN: "See you soon!", ZH: "期待与你相见！" }[language]}</h2>
      <Image src="/vowly/villa/narrative-etching.webp" className={css.engraving} alt="" width={640} height={340} unoptimized loading="lazy"/>
      {(first || second) && <>
        <div className={css.initials}><VillaMonogram first={first} second={second}/></div>
        <h3>
          {first}{first && second && <i>{{ RU: " и ", EN: " and ", ZH: " 和 " }[language]}</i>}{second}
        </h3>
      </>}
      {date && <p><time dateTime={date.toISOString().slice(0, 10)}>{writtenDate(date, language)}</time></p>}
    </section>
  );
}
