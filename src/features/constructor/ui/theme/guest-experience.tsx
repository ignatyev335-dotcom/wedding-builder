import { Children, cloneElement, isValidElement, useId, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUpRight, Check, Copy, MapPin } from "lucide-react";

import type { CalendarStyleCode, ContentBlockCode, LanguageCode, ThemeCode } from "@/entities/wedding/model";
import { chapterOrder, directions, monthGrid, resolveCalendarStyle, weekStrip } from "./guest-flow";
import { Keepsake, Pavilion } from "./illustrations";
import css from "./experience.module.css";
import { CalendarArt } from "./calendar-art";
import art from "./calendar-art.module.css";

const locales = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const labels = {
  RU: {
    nav: "К разделам приглашения", RSVP: "Ответить", MAP: "Как добраться", TIMELINE: "Программа",
    open: "Показать карту", hide: "Скрыть карту", map: "Карта", directions: "Построить маршрут",
    copy: "Скопировать адрес", copied: "Адрес скопирован", select: "Выделите адрес и скопируйте его", start: "Начало",
    calendar: "Дата свадьбы", week: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  },
  EN: {
    nav: "Invitation sections", RSVP: "RSVP", MAP: "Directions", TIMELINE: "Schedule",
    open: "Show map", hide: "Hide map", map: "Map", directions: "Get directions",
    copy: "Copy address", copied: "Address copied", select: "Select and copy the address", start: "Starts",
    calendar: "Wedding day", week: ["M", "T", "W", "T", "F", "S", "S"],
  },
  ZH: {
    nav: "婚礼邀请导航", RSVP: "回复", MAP: "路线", TIMELINE: "安排",
    open: "显示地图", hide: "关闭地图", map: "地图", directions: "获取路线",
    copy: "复制地址", copied: "地址已复制", select: "请选择并复制地址", start: "开始时间",
    calendar: "婚礼日期", week: ["一", "二", "三", "四", "五", "六", "日"],
  },
};

type Chapter = ContentBlockCode | "POST_WEDDING";
type SectionProps = {
  "data-vowly-block": Chapter;
  "data-chapter"?: string;
  style?: React.CSSProperties;
  id?: string;
  tabIndex?: number;
};

export function OrderedChapters({ children, order, prefix }: {
  children: ReactNode;
  order: ContentBlockCode[];
  prefix: string;
}) {
  const chapters = new Map(Children.toArray(children)
    .filter((child) => isValidElement<SectionProps>(child))
    .map((child) => [child.props["data-vowly-block"], child] as const));
  return (
    <div className="wedding-sortable-blocks">
      {chapterOrder<Chapter>(order, [...chapters.keys()]).map((key, index) => {
        const node = chapters.get(key);
        if (!node) return null;
        return cloneElement(node, {
          id: prefix + key, tabIndex: -1,
          "data-chapter": String(index + 1).padStart(2, "0"),
        });
      })}
    </div>
  );
}

type Shortcut = "TIMELINE" | "MAP" | "RSVP";
export function InvitationGuide({ language, prefix, visible, order }: {
  language: LanguageCode;
  prefix: string;
  visible: Record<Shortcut, boolean>;
  order: ContentBlockCode[];
}) {
  const t = labels[language];
  const shortcuts = (Object.keys(visible) as Shortcut[]).filter((key) => visible[key]);
  if (!shortcuts.length) return null;
  const sequence = chapterOrder(order.filter((key): key is Shortcut => key in visible), shortcuts);
  return (
    <nav className={css.guide} data-invitation-links="" aria-label={t.nav}>
      {sequence.map((key) => (
        <a key={key} href={"#" + prefix + key} data-shortcut={key} onClick={(event) => {
          const section = document.getElementById(prefix + key);
          if (!section) return;
          event.preventDefault();
          section.focus({ preventScroll: true });
          section.scrollIntoView({
            block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          });
        }}>
          {t[key]} <ArrowDown size={14} aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}

export function WeddingDateCard({ date, time, language, theme, calendarStyle, compact = false }: {
  date: Date;
  time: string;
  language: LanguageCode;
  theme: ThemeCode;
  calendarStyle?: CalendarStyleCode;
  compact?: boolean;
}) {
  const style = resolveCalendarStyle(theme, calendarStyle);
  const stamp = date.toISOString().slice(0, 10);
  const t = labels[language];
  const day = date.getUTCDate();
  const clock = time.slice(0, 5);
  const month = new Intl.DateTimeFormat(locales[language], {
    month: "long", year: "numeric", timeZone: "UTC",
  }).format(date).replace(/\sг\.$/, "");
  const marker = compact ? { "data-sample-day": stamp } : { "data-selected-day": stamp };
  // The mixer renders this same artwork inside a label. Its spans are
  // decorative, not a second guest calendar or another selected date.
  const Panel = compact ? "span" : "div";
  const artwork = (
    style === "DATE" ? (
      <Panel className={css.clapper} aria-hidden="true">
        <span>{month}</span>
        <strong {...marker}>{String(day).padStart(2, "0")}</strong>
      </Panel>
    ) : style === "STRIP" ? (
      <Panel className={css.strip} data-week-strip={compact ? undefined : ""} aria-hidden="true">
        <strong>{month}</strong>
        <Panel className={css.week}>
          {weekStrip(date).map((item, index) => {
            const iso = item.toISOString().slice(0, 10);
            return (
              <time
                key={iso}
                dateTime={iso}
                {...(iso === stamp ? marker : {})}
                data-adjacent-month={item.getUTCMonth() !== date.getUTCMonth() || undefined}
              >
                <b>{t.week[index]}</b>
                {item.getUTCDate()}
              </time>
            );
          })}
        </Panel>
      </Panel>
    ) : style === "MONTH" ? (
      <Panel className={css.calendar} data-month-grid={compact ? undefined : ""} aria-hidden="true">
        <strong>{month}</strong>
        <Panel className={css.days}>
          {t.week.map((name, i) => <b key={i}>{name}</b>)}
          {monthGrid(date).map((value, i) => (
            <span
              key={i}
              className={value === day ? css.weddingDay : undefined}
              {...(value === day ? marker : {})}
            >
              {value}
              {value === day && (
                <svg viewBox="0 0 42 39" fill="none" stroke="currentColor" strokeWidth="1.3">
                  <path pathLength="1" d="M22 37Q-4 18 2 9Q9-6 21 6Q36-6 40 10C44 20 33 29 18 37" />
                </svg>
              )}
            </span>
          ))}
        </Panel>
      </Panel>
    ) : (
      <CalendarArt style={style} date={date} locale={locales[language]} month={month} week={t.week} compact={compact}/>
    )
  );
  if (compact) {
    return <span className={art.sample} data-calendar-sample={style} aria-hidden="true">{artwork}</span>;
  }
  const full = new Intl.DateTimeFormat(locales[language], {
    dateStyle: "full", timeZone: "UTC",
  }).format(date);
  return (
    <div className={css.dateCard} data-invitation-date={stamp} data-calendar-style={style}>
      <time dateTime={stamp} className={css.srOnly}>{t.calendar}: {full}</time>
      {artwork}
      {clock && <span className={css.clock}>{t.start} <time dateTime={clock}>{clock}</time></span>}
    </div>
  );
}

export function InteractiveYandexMap({ address, latitude, longitude, language }: {
  address: string;
  latitude: number | null;
  longitude: number | null;
  language: LanguageCode;
}) {
  const t = labels[language];
  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState<"copied" | "select" | null>(null);
  const id = useId();
  const { embed, route } = directions(address, latitude, longitude);
  return (
    <div className={css.location} data-location="">
      <div className={css.mapButtons} data-location-actions="">
        <a href={route} target="_blank" rel="noreferrer">
          <MapPin size={16} aria-hidden="true" /> {t.directions} <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? t.hide : t.open}
        </button>
        {address && (
          <button type="button" aria-label={t.copy} title={t.copy} onClick={async () => {
            try {
              await navigator.clipboard.writeText(address);
              setCopyState("copied");
            } catch {
              setCopyState("select");
            }
          }}>
            {copyState === "copied" ? <Check size={18} /> : <Copy size={17} />}
          </button>
        )}
      </div>
      <span className={css.notice} role="status">{copyState ? t[copyState] : null}</span>
      <div id={id} className={css.map} hidden={!open}>
        {open && <iframe src={embed} title={t.map + ": " + address}
          referrerPolicy="no-referrer" allowFullScreen />}
      </div>
    </div>
  );
}

export function SectionDrawing({ theme, place = false }: { theme: ThemeCode; place?: boolean }) {
  return (
    <div className={place ? css.venueDrawing : css.flourish} aria-hidden="true">
      {place ? <Pavilion /> : <Keepsake theme={theme} />}
    </div>
  );
}
