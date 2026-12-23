import type { CalendarStyleCode, CountdownStyleCode, ThemeCode, WishlistItem } from "@/entities/wedding/model";

/** Older invitations could use one payment link for experiences without their own URL. */
export function giftDestination(item: Pick<WishlistItem, "url" | "type">, paymentLink: string) {
  const url = item.url?.trim() || (item.type === "EXPERIENCE" ? paymentLink?.trim() : "");
  if (!url || !/^https?:\/\//i.test(url)) return undefined;
  try {
    return new URL(url).hostname ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Reorder the actual DOM (keyboard / screen-reader order), not just CSS flex items. */
export function chapterOrder<T extends string>(order: readonly T[], visible: readonly T[]) {
  const available = new Set(visible);
  return [...new Set([...order, ...visible])].filter((code) => available.has(code));
}

/** Compute with UTC dates so a guest abroad sees the same day as the couple. */
export function monthGrid(date: Date) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const size = Math.ceil((offset + last) / 7) * 7;
  return Array.from({ length: size }, (_, i) =>
    i < offset || i >= offset + last ? null : i - offset + 1);
}

/** Always Monday-first, including the previous/next month at the ends. */
export function weekStrip(date: Date) {
  const offset = (date.getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(date);
    day.setUTCDate(date.getUTCDate() - offset + index);
    return day;
  });
}

export function resolveCalendarStyle(theme: ThemeCode, style: CalendarStyleCode = "AUTO") {
  if (style !== "AUTO") return style;
  switch (theme) {
    case "FOLK":
    case "FOLK_BLOOM": return "CARVED";
    case "FOLK_FROST": return "ORBIT";
    case "FOLK_LINEN": return "STRIP";
    case "CINEMA": return "FILM";
    case "WHISPER":
    case "EDITORIAL": return "DATE";
    default: return "MONTH";
  }
}

/** An absent mix-in preserves the original timer saved with a published invitation. */
export function resolveCountdownStyle(
  theme: ThemeCode,
  style?: CountdownStyleCode,
  original: CountdownStyleCode = "MINIMAL",
) {
  const choice = style ?? original;
  if (choice !== "AUTO") return choice;
  switch (theme) {
    case "FOLK": return "CARVED";
    case "FOLK_BLOOM": return "DIAL";
    case "FOLK_FROST": return "CRYSTAL";
    case "WHISPER":
    case "FOLK_LINEN": return "MINIMAL";
    case "CINEMA": return "FILM";
    case "PEARL": return "CRYSTAL";
    case "EDITORIAL": case "MODERN":
      return "FLIP";
    case "BOTANICAL": case "BOHO": case "PORCELAIN": case "CITRUS": case "BLOSSOM":
      return "TILES";
    default:
      return "MINIMAL";
  }
}

function mapPoint(latitude: unknown, longitude: unknown) {
  return typeof latitude === "number" && Math.abs(latitude) <= 90 &&
    typeof longitude === "number" && Math.abs(longitude) <= 180
    ? { latitude, longitude } : null;
}

/** Never silently send guests to the first of several different places. */
export function singleMapPoint(suggestions: unknown) {
  if (!Array.isArray(suggestions) || !suggestions.length) return null;
  const first = mapPoint(suggestions[0]?.latitude, suggestions[0]?.longitude);
  return first && suggestions.every((item) =>
    item?.latitude === first.latitude && item?.longitude === first.longitude) ? first : null;
}

export function venueUrl(address: string, latitude: number | null, longitude: number | null) {
  const point = mapPoint(latitude, longitude);
  if (point) return `https://yandex.ru/maps/?ll=${point.longitude}%2C${point.latitude}&z=16&pt=${point.longitude},${point.latitude},pm2rdm`;
  return address.trim() ? "https://yandex.ru/maps/?text=" + encodeURIComponent(address.trim()) : null;
}

export function directions(address: string, latitude: number | null, longitude: number | null) {
  // A plain pt sets a marker. A text search can open an object card, so keep it
  // outside the iframe. Yandex reverses coordinate order for route destinations.
  const point = mapPoint(latitude, longitude);
  return {
    embed: point
      ? `https://yandex.ru/map-widget/v1/?ll=${longitude}%2C${latitude}&z=16&l=map&pt=${longitude},${latitude}`
      : null,
    route: "https://yandex.ru/maps/?" + (point
      ? `rtext=~${latitude},${longitude}&rtt=auto` : "text=" + encodeURIComponent(address)),
  };
}
