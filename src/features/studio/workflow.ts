import type { EditableBlock } from "@/entities/wedding/model";
import { studioDestination, type DesignSection, type GuestSection, type StudioTab } from "@/features/studio/sections";

export const steps = ["design","details","guests","publish"] as const;
export type Step = typeof steps[number];
export type Target = { block: EditableBlock };
export type Screen =
  | { step:"design"; area:DesignSection; from?:"publish" }
  | { step:"details"; target?:Target; from?:"publish"; tool?:"after" | "gallery" | "media" }
  | { step:"guests"; area?:GuestSection }
  | { step:"publish" };

export function initialScreen(tab:StudioTab, design?:DesignSection, guest?:GuestSection, gallery?:boolean):Screen {
  switch(tab) {
    case "design": return {step:"design",area:design ?? "templates"};
    case "styles": return {step:"design",area:"decor"};
    case "music": return {step:"design",area:"music"};
    case "guests": return {step:"guests",area:guest};
    case "crew": return {step:"guests",area:"day"};
    case "publish": return {step:"publish"};
    case "media": return {step:"details",tool:gallery?"gallery":"media"};
    case "after": return {step:"details",tool:"after"};
    case "content": return {step:"details"};
  }
}

export function destination(id:string|undefined, screen:Screen) {
  switch(screen.step) {
    case "design": return studioDestination(id,"design",screen.area);
    case "guests": return studioDestination(id,"guests",screen.area);
    case "publish": return studioDestination(id,"publish");
    case "details":
      if (screen.tool==="after") return studioDestination(id,"after");
      if (screen.tool) return studioDestination(id,"media",screen.tool);
      return studioDestination(id,"content","details");
  }
}

export function nextScreen(screen:Screen, needsPhoto:boolean, tools:readonly DesignSection[] = ["templates","cover","music"]): {screen:Screen;label:string}|null {
  switch(screen.step) {
    case "design":
      if (screen.area==="cover" && screen.from==="publish")
        return {screen:{step:"publish"},label:"К публикации"};
      if (screen.area==="templates" && tools.includes("cover"))
        return {screen:{step:"design",area:"cover"},label:needsPhoto ? "Добавить фото" : "К обложке"};
      if (screen.area!=="music" && tools.includes("music"))
        return {screen:{step:"design",area:"music"},label:"К музыке"};
      return {screen:{step:"details"},label:"К деталям свадьбы"};
    case "details": return screen.from==="publish"
      ? {screen:{step:"publish"},label:"К публикации"} : screen.tool
      ? {screen:{step:"details",target:screen.tool==="gallery"?{block:"GALLERY"}:undefined},label:"К деталям свадьбы"}
      : {screen:{step:"guests"},label:"К гостям"};
    case "guests": return {screen:{step:"publish"},label:"К публикации"};
    case "publish": return null;
  }
}
