import type { Chapter } from "./contract";

const tail: Chapter[] = [
  "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE", "WISHLIST", "COORDINATOR", "FAQ", "RSVP",
];

// Keep the catalog and default desktop rows in sync, independent of demo content.
export const desktopOrder: Record<"GARDEN" | "UZOR7", Chapter[]> = {
  GARDEN: ["COUNTDOWN", "WELCOME", "GALLERY", ...tail],
  UZOR7: ["WELCOME", "COUNTDOWN", "GALLERY", ...tail],
};
