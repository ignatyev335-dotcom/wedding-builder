import type { BuilderModule, ContentBlockCode, ExtraBlockCode, TimelineEvent, WeddingBuilderData } from "@/entities/wedding/model";

export type StudioBlock = ContentBlockCode | ExtraBlockCode;
export const blockTitles: Record<StudioBlock, string> = {
  WELCOME: "Приглашение",
  GALLERY: "Love Story",
  COUNTDOWN: "Обратный отсчёт",
  TIMELINE: "Программа дня",
  DRESS_CODE: "Дресс-код",
  MAP: "Место встречи",
  TRANSFER: "Трансфер",
  WISHLIST: "Подарки",
  COORDINATOR: "Координатор",
  FAQ: "Частые вопросы",
  RSVP: "Анкета гостей",
};
export const studioTabs = [
  "content", "design", "publish", "guests",
  "media", "music", "styles", "after", "crew",
] as const;
export type StudioTab = typeof studioTabs[number];
export type TabParam = string | string[] | undefined;
export function studioTab(param: TabParam): StudioTab {
  const value = Array.isArray(param) ? param[0] : param;
  return studioTabs.find((item) => item === value) ?? "content";
}

const guestSections = ["list", "add", "rsvp", "day"] as const;
export type GuestSection = typeof guestSections[number];
export function studioGuestSection(param?: TabParam): GuestSection | undefined {
  const value = Array.isArray(param) ? param[0] : param;
  return guestSections.find(item => item === value);
}

export const designSections = ["templates", "cover", "date", "decor", "music"] as const;
export type DesignSection = typeof designSections[number];
const portraitAuthorSections = ["templates", "cover"] as const;
const illustratedAuthorSections = ["templates"] as const;
export type DesignEdition = "legacy" | "free" | "author";

export function designSectionsFor(edition: DesignEdition, portrait: boolean): readonly DesignSection[] {
  return edition !== "author" ? designSections :
    portrait ? portraitAuthorSections : illustratedAuthorSections;
}


export function studioDesignSection(section: TabParam, tab?: StudioTab): DesignSection {
  if (tab === "styles") return "decor";
  if (tab === "music") return "music";
  const value = Array.isArray(section) ? section[0] : section;
  return designSections.find(item => item === value) ?? "templates";
}

export function studioDestination(siteId: TabParam, tab?: TabParam, section?: TabParam) {
  const id = Array.isArray(siteId) ? siteId[0] : siteId;
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return "/create";
  const page = studioTab(tab);
  if (page === "crew") return "/builder/" + id + "?tab=guests&section=day";
  if (page === "design" || page === "styles" || page === "music") {
    const area = studioDesignSection(section, page);
    return "/builder/" + id + "?tab=design" + (area === "templates" ? "" : "&section=" + area);
  }
  const guests = page === "guests" ? studioGuestSection(section) : undefined;
  const detail = guests ? "&section=" + guests :
    page === "media" && section === "gallery" ? "&section=gallery" : "";
  return "/builder/" + id + (page === "content" ? "" : "?tab=" + page + detail);
}

export function isModule(code: StudioBlock): code is BuilderModule {
  return code !== "WELCOME" && code !== "GALLERY" && code !== "WISHLIST"
    && code !== "COORDINATOR" && code !== "FAQ";
}

export function blockEnabled(state: WeddingBuilderData, code: StudioBlock) {
  return isModule(code) ? state.moduleVisibility[code] : !state.hiddenBlocks?.includes(code);
}

// The store performs the actual move, so disabled sections retain their settings.
export function moveBlock(
  order: ContentBlockCode[], code: ContentBlockCode, step: 1 | -1,
  enabled: (id: ContentBlockCode) => boolean,
): ContentBlockCode | null {
  const index = order.indexOf(code);
  if (index < 0) return null;
  const skipHidden = enabled(code);
  for (let n = index + step; n >= 0 && n < order.length; n += step) {
    if (!skipHidden || enabled(order[n])) return order[n];
  }
  return null;
}

export function retimeCeremony(events: TimelineEvent[], previous: string, next: string) {
  if (!next || next === previous) return events;
  const index = events.findIndex((event) => event.id === "ceremony" && event.time === previous);
  if (index < 0) return events;
  return events.map((event, n) => n === index ? { ...event, time: next } : event);
}

type CoverOrigin = "templates" | "publish" | "editor";
export type CoverTool = "photo" | "text";

export function designNextStep(
  section: DesignSection, edition: DesignEdition, coverTool: CoverTool,
  origin: CoverOrigin, needsPhoto: boolean, hasPhoto: boolean,
): { target: DesignSection | "text" | "guests" | "publish"; label: string } {
  if (section === "cover" && coverTool === "photo") {
    if (origin === "publish" && !needsPhoto) return { target: "publish", label: "Вернуться к публикации" };
    if (origin === "editor" || needsPhoto) return { target: "templates", label: "К шаблонам" };
  }
  if (section === "templates" && needsPhoto) return { target: "cover", label: "Добавить фото" };
  if (edition === "author" || section === "music") return { target: "guests", label: "К гостям" };
  if (section === "date") return { target: "music", label: "Выбрать музыку" };
  if (section === "cover" && coverTool === "text") return { target: "date", label: "К календарю и таймеру" };
  if (section === "decor") return edition === "free" && hasPhoto
    ? { target: "text", label: "Настроить надпись" }
    : { target: "date", label: "К календарю и таймеру" };
  return { target: "decor", label: "Выбрать стиль" };
}
