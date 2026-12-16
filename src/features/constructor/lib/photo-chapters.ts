import type { WeddingBuilderData } from "@/entities/wedding/model";
import { isUniversalDesign } from "@/features/constructor/lib/design-editions";
import type { PhotoComposer } from "@/features/constructor/lib/photo-composer";

export type PhotoChapterIcons = NonNullable<PhotoComposer["chapterIcons"]>;
export const defaultPhotoChapterIcons: PhotoChapterIcons = "INK";

// The pack doubles as the edition marker. Never add it when reading a guest's
// snapshot or freezing a live, pre-snapshot row for the first time.
export function withPublishedPhotoChapters(invitation: WeddingBuilderData): WeddingBuilderData {
  const { currentTheme, designPolicy, photoComposer } = invitation;
  if (!isUniversalDesign(currentTheme, designPolicy) || !photoComposer || photoComposer.chapterIcons) {
    return invitation;
  }
  return { ...invitation, photoComposer: { ...photoComposer, chapterIcons: defaultPhotoChapterIcons } };
}
