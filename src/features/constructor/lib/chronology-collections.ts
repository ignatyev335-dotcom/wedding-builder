import type { CalendarStyleCode, CountdownStyleCode } from "@/entities/wedding/model";

// The gallery is a curated list, not the set of supported saved values.
// Older invitations and author editions can still use their original art.
export const universalCalendars: readonly CalendarStyleCode[] = [
  "ARCH", "BOTANICAL", "LETTER", "RIBBON", "SEAL", "PETALS",
  "VOWS", "ALMANAC", "PLATE", "MONTH", "STRIP", "ORBIT",
  "PORCELAIN", "VELLUM", "GARLAND",
];

export const universalTimers: readonly CountdownStyleCode[] = [
  "MINIMAL", "ARCH", "BOTANICAL", "LETTER", "RIBBON", "SEAL",
  "PETALS", "VOWS", "PEARL", "TILES", "CRYSTAL", "DIAL",
];

export const calendarLabels: Record<CalendarStyleCode, string> = {
  AUTO:"По шаблону", MONTH:"Месяц", DATE:"Крупная дата", STRIP:"Неделя",
  FILM:"Кинолента", CARVED:"Резной", TICKET:"Билет", ORBIT:"Орбита",
  LETTER:"Письмо", BOTANICAL:"Ветвь", ARCH:"Арка", RIBBON:"Лента",
  VOWS:"Клятвы", SEAL:"Печать", PETALS:"Лепестки", ALMANAC:"Альманах", PLATE:"Медальон",
  PORCELAIN:"Фарфор", VELLUM:"Калька", GARLAND:"Гирлянда",
};
export const timerLabels: Record<CountdownStyleCode, string> = {
  AUTO:"По шаблону", MINIMAL:"Минимализм", TILES:"Карточки", FLIP:"Табло",
  CRYSTAL:"Кристалл", FILM:"Кинолента", CARVED:"Резной", DIAL:"Циферблаты",
  LETTER:"Письмо", BOTANICAL:"Ветвь", ARCH:"Арка", RIBBON:"Лента",
  VOWS:"Клятвы", SEAL:"Печать", PETALS:"Лепестки", PEARL:"Жемчуг",
};

export const legacyCalendars: readonly CalendarStyleCode[] =
  ["AUTO","MONTH","DATE","STRIP","FILM","CARVED","TICKET","ORBIT"];
export const legacyTimers: readonly CountdownStyleCode[] =
  ["AUTO","MINIMAL","TILES","FLIP","CRYSTAL","FILM","CARVED","DIAL"];
