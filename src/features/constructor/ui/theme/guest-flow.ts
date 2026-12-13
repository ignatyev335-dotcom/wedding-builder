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
