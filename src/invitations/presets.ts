import { contentBlockCodes, type ContentBlockCode, type WeddingBuilderData } from "@/entities/wedding/model";

type Design = Pick<WeddingBuilderData, "currentTheme" | "photoComposer" | "blockOrder">;
const opening: ContentBlockCode[] = ["WELCOME"];
const pinned: ContentBlockCode[] = [...opening, "COUNTDOWN"];
const kadrOrder: ContentBlockCode[] = [...pinned, "GALLERY", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE", "WISHLIST", "COORDINATOR", "FAQ", "RSVP"];

export function desktopWidth(edition?:string) {
  return edition==="FLASH" || edition==="ORANGERIE" ? 900 : edition==="SVET" ? 721 : 760;
}

export function designPreset(edition?: string) {
  if (edition === "KADR") return { coverLimit: 3, optionalPhoto: true, calendar: true, pinned };
  return { coverLimit: 1, optionalPhoto: edition === "IRIS" || edition === "RECORD" || edition === "VOLGA" || edition === "PARTY" || edition === "LILAC" || edition === "HYDRANGEA" || edition === "BLUE" || edition === "RIVIERA" || edition === "SWEET" || edition === "VINYL" || edition === "WIND" || edition === "SVET", calendar: true, pinned: opening };
}

// The workshop must offer exactly the photo counts a couple can publish.
export function coverPhotoCounts(edition?: string) {
  const {coverLimit,optionalPhoto} = designPreset(edition);
  const first = optionalPhoto ? 0 : 1;
  return Array.from({length:coverLimit-first+1},(_,i)=>first+i);
}

// Project the saved order without rewriting the draft on template changes.
export function designOrder(v: Design) {
  const order = v.blockOrder;
  if (v.currentTheme !== "EDITORIAL" || v.photoComposer?.edition !== "KADR") {
    return order[0] === "WELCOME" ? order : [...opening, ...order.filter(code => code !== "WELCOME")];
  }
  if (contentBlockCodes.every((code, i) => order[i] === code)) return [...kadrOrder];
  return [...pinned, ...order.filter(code => !pinned.includes(code))];
}
