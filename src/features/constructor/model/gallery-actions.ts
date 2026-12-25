import { galleryPositions, type GalleryFocus, type WeddingBuilderData } from "@/entities/wedding/model";

export type GalleryActions = {
  addGalleryPhotos: (photos: string[]) => void;
  setGalleryFocus: (index: number, position: GalleryFocus) => void;
  removeGalleryPhoto: (index: number) => void;
  reorderGalleryPhotos: (activeIndex: number, overIndex: number) => void;
  addDressMoodboardPhotos: (photos: string[]) => void;
  removeDressMoodboardPhoto: (index: number) => void;
};

export function galleryActions(set: (update: (state: WeddingBuilderData) => Partial<WeddingBuilderData>) => void): GalleryActions {
  return {
    addGalleryPhotos: (photos) =>
      set((state) => {
        const galleryPhotos = [...state.galleryPhotos, ...photos].slice(0, 30);
        return { galleryPhotos, galleryFocus: galleryPositions(galleryPhotos, state.galleryFocus) };
      }),
    setGalleryFocus: (index, position) => set(state => {
      if (!state.galleryPhotos[index]) return state;
      const galleryFocus = galleryPositions(state.galleryPhotos, state.galleryFocus);
      galleryFocus[index] = position;
      return { galleryFocus };
    }),
    removeGalleryPhoto: (index) =>
      set((state) => ({
        galleryFocus: state.galleryFocus?.filter((_, i) => i !== index),
        galleryPhotos: state.galleryPhotos.filter(
          (_, currentIndex) => currentIndex !== index,
        ),
      })),
    reorderGalleryPhotos: (activeIndex, overIndex) =>
      set((state) => {
        if (
          activeIndex === overIndex ||
          activeIndex < 0 ||
          overIndex < 0 ||
          activeIndex >= state.galleryPhotos.length ||
          overIndex >= state.galleryPhotos.length
        ) {
          return state;
        }

        const galleryPhotos = [...state.galleryPhotos];
        const [movedPhoto] = galleryPhotos.splice(activeIndex, 1);
        galleryPhotos.splice(overIndex, 0, movedPhoto);
        const galleryFocus = galleryPositions(state.galleryPhotos, state.galleryFocus);
        const [movedFocus] = galleryFocus.splice(activeIndex, 1);
        galleryFocus.splice(overIndex, 0, movedFocus);
        return { galleryPhotos, galleryFocus };
      }),
    addDressMoodboardPhotos: (photos) =>
      set((state) => ({
        dressMoodboard: [...state.dressMoodboard, ...photos].slice(0, 4),
      })),
    removeDressMoodboardPhoto: (index) =>
      set((state) => ({
        dressMoodboard: state.dressMoodboard.filter(
          (_, currentIndex) => currentIndex !== index,
        ),
      })),
  };
}
