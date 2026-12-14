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
    case "FOLK": return "CARVED";
    case "CINEMA": return "FILM";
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

export function directions(address: string, latitude: number | null, longitude: number | null) {
  const point = latitude !== null && longitude !== null &&
    Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  const search = "text=" + encodeURIComponent(address);
  return {
    embed: "https://yandex.ru/map-widget/v1/?" + (point
      ? `ll=${longitude}%2C${latitude}&z=16&pt=${longitude},${latitude},pm2rdm`
      : search + "&z=15"),
    route: "https://yandex.ru/maps/?" + (point ? `rtext=~${latitude},${longitude}&rtt=auto` : search),
  };
}
