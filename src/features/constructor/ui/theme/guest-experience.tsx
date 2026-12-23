import { Children, cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUpRight, Check, Copy, MapPin } from "lucide-react";

import type { CalendarStyleCode, ContentBlockCode, LanguageCode, ThemeCode } from "@/entities/wedding/model";
import { chapterOrder, directions, monthGrid, resolveCalendarStyle, singleMapPoint, venueUrl, weekStrip } from "./guest-flow";
import { Keepsake, Pavilion } from "./illustrations";
import css from "./experience.module.css";
import { CalendarArt } from "./calendar-art";
import art from "./calendar-art.module.css";
import { WhisperCalendar } from "./whisper-calendar";

const locales = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const labels = {
  RU: {
    nav: "К разделам приглашения", RSVP: "Ответить", MAP: "Как добраться", TIMELINE: "Программа",
    open: "Показать карту", hide: "Скрыть карту", map: "Карта", directions: "Построить маршрут",
    search: "Найти адрес в Яндекс Картах", locating: "Ищем место на карте…",
    fallback: "Точное место не определено. Проверьте адрес в Яндекс Картах.",
    coordinates: "Скопировать координаты", pointCopied: "Координаты скопированы", selectPoint: "Выделите координаты и скопируйте их",
    copy: "Скопировать адрес", copied: "Адрес скопирован", select: "Выделите адрес и скопируйте его",
    calendar: "Дата свадьбы", week: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  },
  EN: {
    nav: "Invitation sections", RSVP: "RSVP", MAP: "Directions", TIMELINE: "Schedule",
    open: "Show map", hide: "Hide map", map: "Map", directions: "Get directions",
    search: "Find address on Yandex Maps", locating: "Finding the venue…",
    fallback: "We couldn’t pinpoint the venue. Check the address on Yandex Maps.",
    coordinates: "Copy coordinates", pointCopied: "Coordinates copied", selectPoint: "Select and copy the coordinates",
    copy: "Copy address", copied: "Address copied", select: "Select and copy the address",
    calendar: "Wedding day", week: ["M", "T", "W", "T", "F", "S", "S"],
  },
  ZH: {
    nav: "婚礼邀请导航", RSVP: "回复", MAP: "路线", TIMELINE: "安排",
    open: "显示地图", hide: "关闭地图", map: "地图", directions: "获取路线",
    search: "在 Yandex 地图中查找地址", locating: "正在查找地点…",
    fallback: "无法确定准确位置，请在 Yandex 地图中核对地址。",
    coordinates: "复制坐标", pointCopied: "坐标已复制", selectPoint: "请选择并复制坐标",
    copy: "复制地址", copied: "地址已复制", select: "请选择并复制地址",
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

export function WeddingDateCard({
  date, language, theme, calendarStyle, compact = false,
}: {
  date: Date;
  language: LanguageCode;
  theme: ThemeCode;
  calendarStyle?: CalendarStyleCode;
  compact?: boolean;
}) {
  const stamp = date.toISOString().slice(0, 10);
  const t = labels[language];
  const day = date.getUTCDate();
  const stationery = theme === "WHISPER" && !compact;
  const month = new Intl.DateTimeFormat(locales[language], {
    month: "long", year: "numeric", timeZone: "UTC",
  }).format(date).replace(/\sг\.$/, "");
  const full = compact ? "" : new Intl.DateTimeFormat(locales[language], {
    dateStyle: "full", timeZone: "UTC",
  }).format(date);
  // This author edition has its own printed calendar, not a mixer preset.
  if (stationery) {
    return <WhisperCalendar date={date} stamp={stamp} month={month} week={t.week}
      title={`${t.calendar}: ${full}`}/>;
  }
  const style = resolveCalendarStyle(theme, calendarStyle);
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
    ) : style === "PLATE" ? (
      <Panel className={css.plate} aria-hidden="true">
        <time dateTime={stamp} className={css.plateDay} {...marker}>{String(day).padStart(2, "0")}</time>
        <span className={css.plateMonth}>{month}</span>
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
  return (
    <div className={css.dateCard} data-invitation-date={stamp} data-calendar-style={style}>
      <time dateTime={stamp} className={css.srOnly}>{t.calendar}: {full}</time>
      {artwork}
    </div>
  );
}

type LocationProps = {
  address: string;
  latitude: number | null;
  longitude: number | null;
  language: LanguageCode;
  villa?: boolean;
  direct?: boolean;
};

export function InteractiveYandexMap(props: LocationProps) {
  if (props.direct) {
    const url = venueUrl(props.address, props.latitude, props.longitude);
    return url ? <a className={css.venueLink} data-map-route="" href={url} target="_blank" rel="noopener noreferrer">
      <MapPin size={20} aria-hidden/>Показать в Яндекс Картах
    </a> : null;
  }
  // Changing the venue in the editor closes the old frame and clears its copy/lookup state.
  const key = [props.latitude, props.longitude, props.address].join(":");
  return <VenueMap key={key} {...props} address={props.address.trim()}/>;
}

function selectLocation(input: HTMLTextAreaElement) {
  input.focus({ preventScroll: true });
  input.select();
  input.setSelectionRange(0, input.value.length);
}

function VillaMapFrame({ embed, title, language }: {embed:string; title:string; language:LanguageCode}) {
  const [status,setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  useEffect(() => {
    const timeout = window.setTimeout(() => setStatus(current => current === "loading" ? "fallback" : current), 8500);
    return () => window.clearTimeout(timeout);
  }, []);
  const copy = {
    RU: ["Загружаем карту…", "Если карта не открылась, постройте маршрут или скопируйте адрес выше."],
    EN: ["Loading the map…", "If the map doesn’t open, use directions or copy the address above."],
    ZH: ["正在加载地图…", "如果地图无法打开，请使用路线或复制上方的地址。"],
  }[language];
  return <div data-villa-map-state={status}>
    {status === "loading" && <p role="status">{copy[0]}</p>}
    <iframe data-map-frame="" src={embed} title={title} referrerPolicy="no-referrer" allowFullScreen
      onLoad={() => setStatus("ready")} onError={() => setStatus("fallback")}/>
    <p data-villa-map-help="" role={status === "fallback" ? "status" : undefined}>{copy[1]}</p>
  </div>;
}

function VenueMap({ address, latitude, longitude, language, villa = false }: LocationProps) {
  const t = labels[language];
  const [open, setOpen] = useState(false);
  const [lookup, setLookup] = useState<ReturnType<typeof singleMapPoint>>();
  const [copyState, setCopyState] = useState<"copied" | "select" | null>(null);
  const manual = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const { embed, route } = directions(address, lookup?.latitude ?? latitude, lookup?.longitude ?? longitude);
  const locating = !embed && lookup === undefined && address.length >= 3 && address.length <= 200;

  useEffect(() => {
    if (!open || !locating) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      controller.abort();
      setLookup(null);
    }, 8000);
    // Address-only legacy invitations use the same public lookup as the editor.
    // No geocoding before the guest explicitly opens the map; never forward a guest URL.
    void fetch("/api/geocode?q=" + encodeURIComponent(address), {
      signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer",
    }).then(async (response) => {
      const result = response.ok ? await response.json() : null;
      if (!controller.signal.aborted) setLookup(singleMapPoint(result?.suggestions));
    }).catch(() => {
      if (!controller.signal.aborted) setLookup(null);
    }).finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [open, locating, address]);

  useEffect(() => {
    if (copyState === "select" && manual.current) selectLocation(manual.current);
    if (copyState !== "copied") return;
    const timeout = window.setTimeout(() => setCopyState(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [copyState]);

  if (!address && !embed) return null;
  const text = address || [latitude, longitude].join(", ");
  const copyLabel = address ? t.copy : t.coordinates;
  const selectLabel = address ? t.select : t.selectPoint;
  async function copyLocation() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("select");
      if (manual.current) selectLocation(manual.current);
    }
  }

  return (
    <div className={css.location} data-location="">
      <div className={css.mapButtons} data-location-actions="">
        <button type="button" data-map-toggle="" aria-expanded={open} aria-controls={id} onClick={() => {
          if (!open && lookup === null) setLookup(undefined);
          setOpen(!open);
        }}>
          <MapPin size={16} aria-hidden/> {open ? t.hide : t.open}
        </button>
        <a data-map-route="" href={route} target="_blank" rel="noopener noreferrer">
          {embed ? t.directions : t.search} <ArrowUpRight size={16} aria-hidden/>
        </a>
        <button type="button" data-map-copy="" onClick={() => void copyLocation()}>
          {copyState === "copied" ? <Check size={17} aria-hidden/> : <Copy size={16} aria-hidden/>}
          {copyLabel}
        </button>
      </div>
      <span className={css.notice} role="status" data-map-status="">
        {copyState === "copied" ? (address ? t.copied : t.pointCopied) : copyState === "select" ? selectLabel : null}
      </span>
      {copyState === "select" && (
        <textarea ref={manual} className={css.manual} data-map-manual="" rows={2} readOnly
          aria-label={selectLabel} value={text} onClick={(event) => selectLocation(event.currentTarget)}/>
      )}
      <div id={id} className={css.map} data-map-panel="" hidden={!open}>
        {open && (embed ? (villa ? <VillaMapFrame key={embed} embed={embed} title={t.map + ": " + text} language={language}/> :
          <iframe data-map-frame="" src={embed} title={t.map + ": " + text}
            referrerPolicy="no-referrer" allowFullScreen/>
        ) : (
          <span className={css.notice} role="status" data-map-fallback={locating ? undefined : ""}>
            {locating ? t.locating : t.fallback}
          </span>
        ))}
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
