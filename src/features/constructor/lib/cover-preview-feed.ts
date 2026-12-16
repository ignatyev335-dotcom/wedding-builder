import type { PhotoComposer } from "./photo-composer";

export type CoverPreviewDevice = "mobile" | "desktop";

// The editing surface writes here while the pointer is down. Only the
// right-hand cover subscribes; the save store receives the committed gesture.
export type CoverPreviewDraft = {
  device: CoverPreviewDevice;
  patch: Partial<PhotoComposer>;
};
export type CoverPreviewFeed = {
  getSnapshot: () => CoverPreviewDraft | null;
  subscribe: (listener: () => void) => () => void;
};

export function createCoverPreviewFeed() {
  let draft: CoverPreviewDraft | null = null;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => draft,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(next: CoverPreviewDraft | null) {
      if (draft === next) return;
      draft = next;
      for (const listener of listeners) listener();
    },
  };
}
