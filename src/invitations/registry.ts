import type { ThemeCode, WeddingBuilderData } from "@/entities/wedding/model";

type Selection=Pick<WeddingBuilderData,"currentTheme"|"minimalEdition"|"russianEdition"|"photoComposer">;
export const fixedEditions = {
  TEREM:"reznoy-terem",
  SCARF:"alyy-platok",
  VOW:"do-vstrechi", TABLE:"vashe-mesto", WINDOWS:"okna-naprotiv", KISS:"gorko", LAKE:"dva-lebedya", BLOOM:"v-tsvetu", LUNA:"do-luny-i-obratno",
  EMBOSS:"beloe-tisnenie",
  PARTY:"svadebnaya-vecherinka",
  MINIMAL:"in-frame", WIND:"veter", SVET:"svet", KADR:"eshche-kadr", RECORD:"na-povtore", SWEET:"sladko", RIVIERA:"barhatny-sezon", VOLGA:"siniy-chas", LILAC:"mayskaya-siren", HYDRANGEA:"golubaya-gortenziya",
  MEADOW:"evening-fields", LIMONAIA:"limoni-amalfi", OPERA:"vecher-v-opere", UZOR7:"krasny-uzor",
  GARDEN:"granatovy-sad", SEA:"more-na-dvoih", IRIS:"oranzhereya", FLASH:"vspyshka", ZEMLYANIKA:"zemlyanika", PAPER:"bumazhnaya-skazka",
} as const;
// Old editions share catalogue URLs, not necessarily artwork or cropping rules.
const savedAliases = { ORANGERIE:"IRIS", VINYL:"RECORD", BLUE:"VOLGA", AMALFI:"LIMONAIA", FIELDS:"MEADOW", UZOR:"UZOR7" } as const;

type ComposerEdition = NonNullable<NonNullable<Selection["photoComposer"]>["edition"]>;
const renderers = {
  RECORD:"record", VOLGA:"volga",
  SCARF:"scarf", VOW:"vow", TABLE:"table", WINDOWS:"windows", KISS:"kiss", LAKE:"lake", BLOOM:"bloom", LUNA:"luna",
  TEREM:"terem", EMBOSS:"emboss", PARTY:"party", DUET:"duet", MINIMAL:"duet", KADR:"kadr", LILAC:"lilac", HYDRANGEA:"hydrangea", BLUE:"blue",
  RIVIERA:"riviera", SWEET:"sweet", VINYL:"vinyl", SVET:"svet", SEA:"sea",
  FLASH:"flash", IRIS:"iris", ORANGERIE:"orangerie", WIND:"wind", PAPER:"paper", ZEMLYANIKA:"zemlyanika",
  GARDEN:"garden", LIMONAIA:"limonaia", MEADOW:"meadow", OPERA:"opera", UZOR7:"uzor",
  AMALFI:"amalfi", FIELDS:"fields", UZOR:"uzor",
} as const satisfies Record<Exclude<ComposerEdition, CanvasSlug>, string>;

type EditorialRenderer = (typeof renderers)[keyof typeof renderers];
const editorialRenderers = new Set<string>(Object.values(renderers));
export function isEditorialRenderer(renderer: string): renderer is EditorialRenderer {
  return editorialRenderers.has(renderer);
}

const inlineReply = new Set<EditorialRenderer>(["iris","record","volga","wind","svet","kadr","vinyl","sweet","riviera","blue","hydrangea","lilac","party","emboss","terem","scarf","vow","table","windows","kiss","lake","bloom","luna"]);
const openDemo = new Set<ComposerEdition>(["GARDEN","FLASH","PAPER","ZEMLYANIKA","IRIS","ORANGERIE","SEA","MEADOW","VOW","TABLE","WINDOWS","KISS","LAKE","BLOOM","LUNA"]);

export function inlineRsvp(renderer: ReturnType<typeof rendererFor>) {
  return isEditorialRenderer(renderer) && inlineReply.has(renderer);
}

export function demoRsvpOpen(edition?: ComposerEdition) {
  return !!edition && openDemo.has(edition);
}

// Retiring a design must not change its saved calendar, section order or map.
const legacyLayouts = new Set<string>([
  fixedEditions.LIMONAIA, fixedEditions.OPERA, fixedEditions.MEADOW, fixedEditions.UZOR7,
  fixedEditions.GARDEN, fixedEditions.ZEMLYANIKA, fixedEditions.PAPER, fixedEditions.WIND,
]);
export function hasLegacyLayout(slug?:string) {
  return slug !== undefined && legacyLayouts.has(slug);
}
export function archivedDesign(slug?:string) {
  return hasLegacyLayout(slug) || slug === fixedEditions.TEREM;
}
export type CanvasSlug = `canvas-${string}`;
export function isCanvas(slug?:string|null):slug is CanvasSlug {
  return typeof slug==="string" && /^canvas-[0-9a-f]{12}$/.test(slug);
}
export function fixedSlug(edition?:string) {
  if(isCanvas(edition)) return edition;
  if (edition && Object.hasOwn(savedAliases, edition)) return fixedEditions[savedAliases[edition as keyof typeof savedAliases]];
  return edition && Object.hasOwn(fixedEditions,edition) ? fixedEditions[edition as keyof typeof fixedEditions] : undefined;
}
export function editionForSlug(slug:string) {
  if(isCanvas(slug)) return slug;
  return (Object.keys(fixedEditions) as (keyof typeof fixedEditions)[]).find(key=>fixedEditions[key]===slug) ?? "DUET";
}
// Saved aliases, free canvases and retired designs keep their original presentation.
export function isCatalogueEdition(edition?: string): edition is keyof typeof fixedEditions {
  return !!edition && Object.hasOwn(fixedEditions, edition) && !archivedDesign(fixedSlug(edition));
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
  const edition = data.photoComposer?.edition;
  if (data.currentTheme === "EDITORIAL" && edition) {
    if (isCanvas(edition)) return "duet";
    if (Object.hasOwn(renderers, edition)) return renderers[edition];
  }
  const release=releaseFor(data.currentTheme);
  if (release?.matches(data)) return release.renderer;
  return data.currentTheme==="FIREBIRD" ? "archived-book" : "classic";
}
