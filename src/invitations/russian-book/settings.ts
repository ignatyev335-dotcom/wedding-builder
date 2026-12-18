import type { Chapter } from "../contract";

export const book = {
  version: "BOOK",
  title: "Русская свадьба",
  portraitRatio: "2 / 3",
  path: ["HERO", "WELCOME", "TIMELINE", "MAP", "GALLERY"] as const,
  chapters: {
    WELCOME: "Письмо и дата",
    COUNTDOWN: "Обратный отсчёт",
    GALLERY: "Семейный альбом",
    TIMELINE: "Программа дня",
    MAP: "Место встречи",
    TRANSFER: "Трансфер",
    DRESS_CODE: "Наряды гостей",
    WISHLIST: "Пожелания и подарки",
    COORDINATOR: "Координатор",
    FAQ: "Вопросы и ответы",
    RSVP: "Ответ гостя",
  } satisfies Record<Chapter, string>,
} as const;

export function isBook(data: {currentTheme:string; russianEdition?:string}) {
  return data.currentTheme === "FIREBIRD" && data.russianEdition === book.version;
}
