import type { Chapter } from "./contract";

const tail: Chapter[] = [
  "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE", "WISHLIST", "COORDINATOR", "FAQ", "RSVP",
];

// Keep the catalog and default desktop rows in sync, independent of demo content.
export const desktopOrder: Record<"GARDEN" | "UZOR7" | "SEA" | "MEADOW" | "LIMONAIA", Chapter[]> = {
  LIMONAIA: ["WELCOME","COUNTDOWN","GALLERY",...tail],
  MEADOW: ["WELCOME","COUNTDOWN","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","RSVP"],
  GARDEN: ["COUNTDOWN", "WELCOME", "GALLERY", ...tail],
  SEA: ["WELCOME","COUNTDOWN","TIMELINE","DRESS_CODE","GALLERY","MAP","TRANSFER","WISHLIST","COORDINATOR","FAQ","RSVP"],
  UZOR7: ["WELCOME", "COUNTDOWN", "GALLERY", ...tail],
};
