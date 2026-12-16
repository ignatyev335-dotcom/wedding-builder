import type { WeddingBuilderData } from "@/entities/wedding/model";
import { isUniversalDesign } from "@/features/constructor/lib/design-editions";
import type { PhotoComposer } from "@/features/constructor/lib/photo-composer";

export type PhotoChapterIcons = NonNullable<PhotoComposer["chapterIcons"]>;
export type PhotoChapterIconPack = Exclude<PhotoChapterIcons, "NONE">;
export const defaultPhotoChapterIcons: PhotoChapterIconPack = "INK";

// The choice doubles as the edition marker, including explicit "NONE".
// Never add it when reading or freezing an existing public invitation.
export function withPublishedPhotoChapters(invitation: WeddingBuilderData): WeddingBuilderData {
  const { currentTheme, designPolicy, photoComposer } = invitation;
  if (!isUniversalDesign(currentTheme, designPolicy) || !photoComposer || photoComposer.chapterIcons !== undefined) {
    return invitation;
  }
  return { ...invitation, photoComposer: { ...photoComposer, chapterIcons: defaultPhotoChapterIcons } };
}
