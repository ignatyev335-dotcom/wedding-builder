import type { ThemeCode, WeddingBuilderData } from "@/entities/wedding/model";

type Selection=Pick<WeddingBuilderData,"currentTheme"|"minimalEdition"|"russianEdition"|"photoComposer">;
export const fixedEditions = {
  MINIMAL:"in-frame", WIND:"veter", SVET:"svet", KADR:"eshche-kadr", VINYL:"na-povtore", SWEET:"sladko", RIVIERA:"barhatny-sezon", BLUE:"siniy-chas", HYDRANGEA:"golubaya-gortenziya",
  MEADOW:"evening-fields", LIMONAIA:"limoni-amalfi", OPERA:"vecher-v-opere", UZOR7:"krasny-uzor",
  GARDEN:"granatovy-sad", SEA:"more-na-dvoih", ORANGERIE:"oranzhereya", FLASH:"vspyshka", ZEMLYANIKA:"zemlyanika", PAPER:"bumazhnaya-skazka",
} as const;
// Keep the renderer and assets for projects that still use these designs.
// Resolve the old FIELDS and UZOR aliases through fixedSlug before checking a saved edition.
const archivedSlugs = new Set<string>([
  fixedEditions.LIMONAIA, fixedEditions.OPERA, fixedEditions.MEADOW, fixedEditions.UZOR7,
  fixedEditions.GARDEN, fixedEditions.ZEMLYANIKA, fixedEditions.PAPER, fixedEditions.WIND,
]);
export function archivedDesign(slug?:string) {
  return slug !== undefined && archivedSlugs.has(slug);
}
export type CanvasSlug = `canvas-${string}`;
export function isCanvas(slug?:string|null):slug is CanvasSlug {
  return typeof slug==="string" && /^canvas-[0-9a-f]{12}$/.test(slug);
}
export function fixedSlug(edition?:string) {
  if(isCanvas(edition)) return edition;
  if (edition === "AMALFI") return fixedEditions.LIMONAIA;
  if (edition === "FIELDS") return fixedEditions.MEADOW;
  if (edition === "UZOR") return fixedEditions.UZOR7;
  return edition && Object.hasOwn(fixedEditions,edition) ? fixedEditions[edition as keyof typeof fixedEditions] : undefined;
}
export function editionForSlug(slug:string) {
  if(isCanvas(slug)) return slug;
  return (Object.keys(fixedEditions) as (keyof typeof fixedEditions)[]).find(key=>fixedEditions[key]===slug) ?? "DUET";
}
const portraitTools = ["templates","cover"] as const;
export const fullTools = ["templates","cover","date","decor","music"] as const;
export const releases = {
  EDITORIAL: { renderer:"frame", premium:false, tools:fullTools, required:true, matches:(v:Selection)=>Boolean(v.photoComposer) },
  WHISPER: { renderer:"album", premium:true, tools:portraitTools, required:false, matches:(v:Selection)=>v.minimalEdition==="ALBUM" },
  FIREBIRD: { renderer:"book", premium:true, tools:portraitTools, required:true, matches:(v:Selection)=>v.russianEdition==="BOOK" },
} as const;
// Only this list may start a project. The renderers above also read existing links.
export const activeTemplates = ["EDITORIAL"] as const satisfies readonly (keyof typeof releases)[];
export function canSelectTemplate(code:ThemeCode, saved?:ThemeCode) {
  return code === saved || activeTemplates.some(active => active === code);
}

export function releaseFor(code:ThemeCode) {
  return Object.hasOwn(releases,code) ? releases[code as keyof typeof releases] : undefined;
}

export function rendererFor(data:Selection) {
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "MEADOW") return "meadow";
  if (data.currentTheme === "EDITORIAL" && fixedSlug(data.photoComposer?.edition) === fixedEditions.UZOR7) return "uzor";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "OPERA") return "opera";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "GARDEN") return "garden";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "SEA") return "sea";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "ORANGERIE") return "orangerie";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "ZEMLYANIKA") return "zemlyanika";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "FLASH") return "flash";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "LIMONAIA") return "limonaia";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "AMALFI") return "amalfi";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "FIELDS") return "fields";
  if (data.currentTheme === "EDITORIAL" && (isCanvas(data.photoComposer?.edition) || data.photoComposer?.edition === "DUET" || data.photoComposer?.edition === "MINIMAL")) return "duet";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "KADR") return "kadr";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "BLUE") return "blue";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "HYDRANGEA") return "hydrangea";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "RIVIERA") return "riviera";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "SWEET") return "sweet";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "VINYL") return "vinyl";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "SVET") return "svet";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "WIND") return "wind";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "PAPER") return "paper";
  const release=releaseFor(data.currentTheme);
  if (release?.matches(data)) return release.renderer;
  return data.currentTheme==="FIREBIRD" ? "archived-book" : "classic";
}
