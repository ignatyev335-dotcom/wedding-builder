export type PreviewOffset = { unit: "pixels" | "section"; value: number };

export function capturePreviewOffset(scrollTop: number, sectionTop: number, sectionHeight: number): PreviewOffset {
  const offset = scrollTop - sectionTop;
  return offset < 0
    ? { unit: "pixels", value: offset }
    : { unit: "section", value: offset / Math.max(1, sectionHeight) };
}

export function restorePreviewOffset(offset: PreviewOffset | null, sectionTop: number, sectionHeight: number) {
  return sectionTop + (offset?.unit === "section" ? offset.value * sectionHeight : offset?.value ?? 0);
}

export function previewScrollTop(top: number, scrollHeight: number, viewHeight: number) {
  return Math.max(0, Math.min(top, scrollHeight - viewHeight));
}
