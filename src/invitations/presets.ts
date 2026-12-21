import { contentBlockCodes, type ContentBlockCode, type WeddingBuilderData } from "@/entities/wedding/model";

type Design = Pick<WeddingBuilderData, "currentTheme" | "photoComposer" | "blockOrder">;
const pinned: ContentBlockCode[] = ["WELCOME", "COUNTDOWN"];
const kadrOrder: ContentBlockCode[] = [...pinned, "GALLERY", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE", "WISHLIST", "COORDINATOR", "FAQ", "RSVP"];

export function designPreset(edition?: string) {
  if (edition === "KADR") return { coverLimit: 3, optionalPhoto: true, calendar: false, pinned };
  return { coverLimit: 1, optionalPhoto: edition === "WIND" || edition === "SVET", calendar: true, pinned: [] as ContentBlockCode[] };
}

// Project the saved order without rewriting the draft on template changes.
export function designOrder(v: Design) {
  const order = v.blockOrder;
  if (v.currentTheme !== "EDITORIAL" || v.photoComposer?.edition !== "KADR") return order;
  if (contentBlockCodes.every((code, i) => order[i] === code)) return [...kadrOrder];
  return [...pinned, ...order.filter(code => !pinned.includes(code))];
}
