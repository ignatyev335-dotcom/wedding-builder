import type { CalendarStyleCode, CountdownStyleCode } from "@/entities/wedding/model";

// The gallery is a curated list, not the set of supported saved values.
// Older invitations and author editions can still use their original art.
export const universalCalendars: readonly CalendarStyleCode[] = [
  "VERANDA", "HERBARIUM", "DUET", "KNOT", "CAMEO", "PLEDGE",
];

export const universalTimers: readonly CountdownStyleCode[] = [
  "SONATA", "CLOISTER", "DEW", "CADENCE", "SILHOUETTE", "VINTAGE",
];

export const calendarLabels: Record<CalendarStyleCode, string> = {
  VERANDA:"Веранда", HERBARIUM:"Гербарий", DUET:"Дуэт", KNOT:"Бант", CAMEO:"Камея", PLEDGE:"Обещание",
  AUTO:"По шаблону", MONTH:"Месяц", DATE:"Крупная дата", STRIP:"Неделя",
  FILM:"Кинолента", CARVED:"Резной", TICKET:"Билет", ORBIT:"Орбита",
  LETTER:"Письмо", BOTANICAL:"Ветвь", ARCH:"Арка", RIBBON:"Лента",
  VOWS:"Клятвы", SEAL:"Печать", PETALS:"Лепестки", ALMANAC:"Альманах", PLATE:"Медальон",
  PORCELAIN:"Фарфор", VELLUM:"Калька", GARLAND:"Гирлянда",
  FOLIO:"Разворот", GATE:"Садовые ворота", POSTCARD:"Открытка", SIGNATURE:"Автограф", TAPESTRY:"Гобелен",
};
export const timerLabels: Record<CountdownStyleCode, string> = {
  SONATA:"Соната", CLOISTER:"Аркада", DEW:"Роса", CADENCE:"Ритм", SILHOUETTE:"Силуэт", VINTAGE:"Винтаж",
  AUTO:"По шаблону", MINIMAL:"Минимализм", TILES:"Карточки", FLIP:"Табло",
  CRYSTAL:"Кристалл", FILM:"Кинолента", CARVED:"Резной", DIAL:"Циферблаты",
  LETTER:"Письмо", BOTANICAL:"Ветвь", ARCH:"Арка", RIBBON:"Лента",
  VOWS:"Клятвы", SEAL:"Печать", PETALS:"Лепестки", PEARL:"Жемчуг",
  HOURGLASS:"Песочные часы", CONSTELLATION:"Созвездие", LACE:"Кружево", PENDANTS:"Подвески",
  LEDGER:"Дневник", PAVILION:"Беседка", TOAST:"Тост", MONOGRAM:"Вензель",
};

export const legacyCalendars: readonly CalendarStyleCode[] =
  ["AUTO","MONTH","DATE","STRIP","FILM","CARVED","TICKET","ORBIT"];
export const legacyTimers: readonly CountdownStyleCode[] =
  ["AUTO","MINIMAL","TILES","FLIP","CRYSTAL","FILM","CARVED","DIAL"];
