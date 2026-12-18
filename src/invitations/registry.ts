import type { ThemeCode, WeddingBuilderData } from "@/entities/wedding/model";

type Selection=Pick<WeddingBuilderData,"currentTheme"|"minimalEdition"|"russianEdition"|"photoComposer">;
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
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "AMALFI") return "amalfi";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "FIELDS") return "fields";
  if (data.currentTheme === "EDITORIAL" && data.photoComposer?.edition === "DUET") return "duet";
  const release=releaseFor(data.currentTheme);
  if (release?.matches(data)) return release.renderer;
  return data.currentTheme==="FIREBIRD" ? "archived-book" : "classic";
}
