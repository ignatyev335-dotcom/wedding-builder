import { defaultPhotoChapterIcons } from "@/features/constructor/lib/photo-chapters";
import { defaultPhotoComposer, type PhotoComposer } from "@/features/constructor/lib/photo-composer";

// Seed only new or explicitly selected Photo Studio designs. Existing snapshots
// without these options keep their original typography and chapter artwork.
export const journalStyle = {
  palette: "LAKE",
  lettering: "JOURNAL",
  chapterFinish: "JOURNAL",
  chapterIcons: defaultPhotoChapterIcons,
} as const;

export const journalDate = { calendarStyle: "VERANDA", timerStyle: "SONATA" } as const;

export const newPhotoStudioComposer = {
  ...defaultPhotoComposer,
  ...journalStyle,
  edition: "DUET",
  overlay: "BALANCED",
  textMode: "NAMES",
} satisfies PhotoComposer;
