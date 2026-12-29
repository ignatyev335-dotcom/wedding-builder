import { hasLegacyLayout, editionForSlug, fixedSlug } from "@/invitations/registry";
import { studioBlockOrder, normalizeBlockOrder, type ContentBlockCode, type WeddingBuilderData } from "@/entities/wedding/model";

type Design = Pick<WeddingBuilderData, "currentTheme" | "photoComposer" | "blockOrder">;
const opening: ContentBlockCode[] = ["WELCOME"];
export const vowOrder = [
  "WELCOME", "CALENDAR", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE", "GALLERY",
  "WISHLIST", "COORDINATOR", "RSVP", "FAQ", "COUNTDOWN",
] as const satisfies readonly ContentBlockCode[];

export const tableOrder = [
  "WELCOME", "CALENDAR", "MAP", "TRANSFER", "TIMELINE", "DRESS_CODE", "GALLERY",
  "WISHLIST", "COORDINATOR", "RSVP", "FAQ", "COUNTDOWN",
] as const satisfies readonly ContentBlockCode[];

export const windowsOrder = [
  "WELCOME", "GALLERY", "CALENDAR", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE",
  "WISHLIST", "COORDINATOR", "FAQ", "RSVP", "COUNTDOWN",
] as const satisfies readonly ContentBlockCode[];

export const kissQuestion = "Вы с нами?";
export const kissOrder = [
  "WELCOME", "CALENDAR", "COUNTDOWN", "GALLERY", "TIMELINE", "MAP", "TRANSFER",
  "DRESS_CODE", "WISHLIST", "FAQ", "COORDINATOR", "RSVP",
] as const satisfies readonly ContentBlockCode[];

export const lakeQuestion = "Будете с нами?";
export const lakeOrder = [
  "WELCOME", "GALLERY", "CALENDAR", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE",
  "WISHLIST", "COORDINATOR", "FAQ", "COUNTDOWN", "RSVP",
] as const satisfies readonly ContentBlockCode[];

export const bloomQuestion = "Увидимся?";
export const bloomOrder = [
  "WELCOME", "CALENDAR", "GALLERY", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE",
  "WISHLIST", "COORDINATOR", "FAQ", "COUNTDOWN", "RSVP",
] as const satisfies readonly ContentBlockCode[];

export const lunaQuestion = "Вы с нами?";
export const lunaOrder = studioBlockOrder;

// Defaults apply only to new invitations and samples. Switching a saved design keeps the couple’s order.
export function initialOrder(edition?: string) {
  if (edition === "LUNA") return [...lunaOrder];
  if (edition === "BLOOM") return [...bloomOrder];
  if (edition === "LAKE") return [...lakeOrder];
  if (edition === "KISS") return [...kissOrder];
  if (edition === "WINDOWS") return [...windowsOrder];
  if (edition === "TABLE") return [...tableOrder];
  return [...(edition === "VOW" ? vowOrder : studioBlockOrder)];
}

export function supportsGuestLetters(edition?: string) {
  return edition === "VOW" || edition === "TABLE" || edition === "WINDOWS" || edition === "KISS" || edition === "LAKE" || edition === "BLOOM" || edition === "LUNA";
}

// The story is authored once. For a guest with a letter it stays with the album.
export function opensWithStory(d: Pick<WeddingBuilderData, "currentTheme" | "photoComposer" | "storyText" | "hiddenBlocks" | "platformContent">) {
  return d.currentTheme === "EDITORIAL" && supportsGuestLetters(d.photoComposer?.edition) &&
    !!d.photoComposer?.vowStoryIntro && !!d.storyText?.trim() && d.platformContent.greetingEnabled &&
    !d.hiddenBlocks?.includes("WELCOME") && !d.hiddenBlocks?.includes("GALLERY");
}

export function separateCalendar(v: Pick<Design,"currentTheme"|"photoComposer">) {
  if (v.currentTheme !== "EDITORIAL") return false;
  const edition = v.photoComposer?.edition;
  const slug = fixedSlug(edition);
  return !!slug && !hasLegacyLayout(slug) && editionForSlug(slug) === edition;
}

export function studioDefaults(v: Design & Pick<WeddingBuilderData, "countdownTitle" | "moduleVisibility" | "hiddenBlocks">): Partial<Pick<WeddingBuilderData, "blockOrder" | "countdownTitle" | "hiddenBlocks">> {
  if (!separateCalendar(v)) return {};
  const legacy = !v.blockOrder?.includes("CALENDAR");
  return {
    blockOrder: designOrder(v),
    countdownTitle: timerTitle(v.countdownTitle),
    ...(legacy && !v.moduleVisibility.COUNTDOWN && !v.hiddenBlocks?.includes("CALENDAR")
      ? {hiddenBlocks: [...v.hiddenBlocks ?? [], "CALENDAR" as const]} : {}),
  };
}

export const countdownLabel = "До свадьбы осталось";
export function timerTitle(title?: string) {
  const clean = title?.trim();
  return !clean || /^до (?:нашей )?встречи(?: осталось)?[.!:…]*$/iu.test(clean) || clean === "До свадьбы"
    ? countdownLabel : clean;
}

export function desktopWidth(edition?:string) {
  return edition==="FLASH" || edition==="ORANGERIE" ? 900 : edition==="SVET" ? 721 : 760;
}

export function designPreset(edition?: string) {
  if (edition === "KADR" || edition === "VOW") return { coverLimit: 3, optionalPhoto: true, calendar: true, pinned: opening };
  return { coverLimit: 1, optionalPhoto: edition === "LUNA" || edition === "BLOOM" || edition === "LAKE" || edition === "KISS" || edition === "WINDOWS" || edition === "TABLE" || edition === "SCARF" || edition === "TEREM" || edition === "EMBOSS" || edition === "IRIS" || edition === "RECORD" || edition === "VOLGA" || edition === "PARTY" || edition === "LILAC" || edition === "HYDRANGEA" || edition === "BLUE" || edition === "RIVIERA" || edition === "SWEET" || edition === "VINYL" || edition === "WIND" || edition === "SVET", calendar: true, pinned: opening };
}

// The workshop must offer exactly the photo counts a couple can publish.
export function coverPhotoCounts(edition?: string) {
  const {coverLimit,optionalPhoto} = designPreset(edition);
  const first = optionalPhoto ? 0 : 1;
  return Array.from({length:coverLimit-first+1},(_,i)=>first+i);
}

// Project the saved order without rewriting the draft on template changes.
export function designOrder(v: Design) {
  const order = normalizeBlockOrder(v.blockOrder);
  // A separate calendar marks a saved order in the new editor. Until the first
  // save, show the current default without writing to an invitation on read.
  if (separateCalendar(v)) return order.includes("CALENDAR") ? order : initialOrder(v.photoComposer?.edition);
  return [...opening, ...order.filter(code => code !== "WELCOME" && code !== "CALENDAR")];
}
