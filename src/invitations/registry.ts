import type { ThemeCode, WeddingBuilderData } from "@/entities/wedding/model";

type Selection=Pick<WeddingBuilderData,"currentTheme"|"minimalEdition"|"russianEdition"|"photoComposer">;
const portraitTools = ["templates","cover"] as const;
export const fullTools = ["templates","cover","date","decor","music"] as const;
export const releases = {
  EDITORIAL: { renderer:"frame", tools:fullTools, required:true, matches:(v:Selection)=>Boolean(v.photoComposer) },
  WHISPER: { renderer:"album", tools:portraitTools, required:false, matches:(v:Selection)=>v.minimalEdition==="ALBUM" },
  FIREBIRD: { renderer:"book", tools:portraitTools, required:true, matches:(v:Selection)=>v.russianEdition==="BOOK" },
} as const;
export const activeTemplates=Object.keys(releases) as (keyof typeof releases)[];

export function releaseFor(code:ThemeCode) {
  return Object.hasOwn(releases,code) ? releases[code as keyof typeof releases] : undefined;
}

export function rendererFor(data:Selection) {
  const release=releaseFor(data.currentTheme);
  if (release?.matches(data)) return release.renderer;
  return data.currentTheme==="FIREBIRD" ? "archived-book" : "classic";
}
