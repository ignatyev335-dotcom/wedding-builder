import type { FaqItem, WeddingBuilderData } from "@/entities/wedding/model";

type Venue = Pick<WeddingBuilderData, "venueName" | "venueAddress" | "venuePhoto" | "mapLatitude" | "mapLongitude">;

export function guestVenue(d: Venue) {
  const title = d.venueName?.trim();
  const name = title && title !== "Место проведения" ? title : "";
  const address = d.venueAddress?.trim() || "";
  const pin = typeof d.mapLatitude === "number" && Math.abs(d.mapLatitude) <= 90 &&
    typeof d.mapLongitude === "number" && Math.abs(d.mapLongitude) <= 180;
  return { name, address, pin, visible: Boolean(name || address || pin || d.venuePhoto?.trim()) };
}

export function hasTransfer(d: Pick<WeddingBuilderData,"transferTime" | "transferMeetingPoint" | "transferDescription">) {
  return Boolean(d.transferTime?.trim() || d.transferMeetingPoint?.trim() || d.transferDescription?.trim());
}

export function answered(item: FaqItem) {
  return Boolean(item.question?.trim() && item.answer?.trim());
}

export function guestWishes(d: Pick<WeddingBuilderData, "wishlistText" | "wishlistItems" | "noFlowersEnabled" | "noFlowersText">) {
  const text = d.wishlistText?.trim() || "";
  const flowers = d.noFlowersEnabled ? d.noFlowersText?.trim() || "" : "";
  const items = d.wishlistItems?.filter(item => item.title?.trim() || item.url?.trim()) ?? [];
  return { text, flowers, items, visible: Boolean(text || flowers || items.length) };
}
