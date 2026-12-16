import type { ContentBlockCode } from "@/entities/wedding/model";

export type VillaChapterKey = ContentBlockCode | "POST_WEDDING";
export type VillaBeat = {type:"date"; calendar:boolean; timer:boolean} | {type:"chapter";key:VillaChapterKey};
const premiereOrder: readonly VillaChapterKey[] = [
  "COUNTDOWN", "TIMELINE", "GALLERY", "MAP", "TRANSFER", "DRESS_CODE", "WISHLIST", "COORDINATOR", "FAQ", "RSVP",
];

/** A template owns the composition, but never silently undoes the couple's chapter order. */
export function villaNarrativeOrder(order: readonly ContentBlockCode[], visible: readonly VillaChapterKey[], calendar: boolean): VillaBeat[] {
  const available = new Set(visible);
  const chapters = [...new Set([...(order.length > 0 ? order : premiereOrder), ...visible])]
    .filter(key => available.has(key));
  const beats: VillaBeat[] = [];
  if (calendar && chapters[0] === "COUNTDOWN") {
    beats.push({type:"date", calendar:true, timer:true});
    chapters.shift();
  } else if (calendar) {
    beats.push({type:"date", calendar:true, timer:false});
  }
  for (const key of chapters) {
    beats.push(key === "COUNTDOWN" ? {type:"date",calendar:false,timer:true} : {type:"chapter",key});
  }
  return beats;
}
