"use client";

export const touchDocumentQuery = "(max-width: 879px) and (pointer: coarse)";

export function usesStudioDocumentScroll(area: HTMLElement) {
  return Boolean(area.closest('[data-vowly-studio][data-native-scroll="true"]')) &&
    window.matchMedia(touchDocumentQuery).matches;
}

// The photo and zoom controls are one touch target between the fixed bars.
export function revealCoverCrop(area: HTMLElement) {
  if (!usesStudioDocumentScroll(area)) return;
  const frame = area.querySelector<HTMLElement>("[data-cover-crop-frame]");
  if (!frame?.offsetHeight) return;
  const port = studioScrollPort(area);
  const box = frame.getBoundingClientRect();
  const zoom = frame.parentElement?.querySelector("[data-crop-zoom-step='1']")?.getBoundingClientRect();
  const bottom = Math.max(box.bottom, zoom?.bottom ?? 0);
  if (bottom > port.bottom || box.top < port.top) {
    const spare = port.bottom - port.top - (bottom - box.top);
    port.move(port.position + box.top - port.top - Math.max(0, spare / 2));
  }
}

export function studioScrollPort(area: HTMLElement) {
  if (usesStudioDocumentScroll(area)) {
    const root = document.scrollingElement ?? document.documentElement;
    const studio = area.closest("[data-vowly-studio]");
    const topbar = studio?.querySelector<HTMLElement>("[data-studio-topbar]");
    const top = Math.max(0, Math.min(window.innerHeight, topbar?.getBoundingClientRect().bottom ?? 0));
    const toolbar = studio?.querySelector<HTMLElement>(
      '[data-preview-toolbar], nav[aria-label="Редактор приглашения"]',
    );
    const advance = studio?.querySelector("[data-section-drag-card]") ? null
      : studio?.querySelector<HTMLElement>("[data-studio-next]");
    const bottom = Math.min(window.innerHeight, toolbar?.getBoundingClientRect().top ?? Infinity,
      advance ? advance.getBoundingClientRect().top - 8 : Infinity);
    return {
      top, bottom: Math.max(top, bottom), position: root.scrollTop,
      scrollHeight: root.scrollHeight, clientHeight: root.clientHeight, isDocument: true,
      move: (top: number) => window.scrollTo({ top, behavior: "instant" }),
    };
  }
  const rect = area.getBoundingClientRect();
  return {
    top: rect.top, bottom: rect.top + area.clientHeight, position: area.scrollTop,
    scrollHeight: area.scrollHeight, clientHeight: area.clientHeight, isDocument: false,
    move: (top: number) => area.scrollTo({ top, behavior: "instant" }),
  };
}
