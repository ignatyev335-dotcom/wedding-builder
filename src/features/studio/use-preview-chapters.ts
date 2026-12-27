"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Target } from "./workflow";
import { blockTitles } from "./sections";
import { capturePreviewOffset, previewScrollTop, restorePreviewOffset, type PreviewOffset } from "./preview-scroll";
import { studioScrollPort, usesStudioDocumentScroll } from "./studio-scroll-port";

export type PreviewChapter = Target["block"] | "POST_WEDDING";
export const chapterTitles: Record<PreviewChapter, string> = {
  HERO: "Обложка", ...blockTitles, FOOTER: "Финальная фраза", POST_WEDDING: "После свадьбы",
};

function chaptersIn(area: HTMLElement) {
  return Array.from(area.querySelectorAll<HTMLElement>("[data-vowly-block]"))
    .map((node) => ({ node, code: node.dataset.vowlyBlock as PreviewChapter }))
    .filter(({ code }) => Object.hasOwn(chapterTitles, code));
}

function chapterBounds(port: ReturnType<typeof studioScrollPort>, node: HTMLElement, code: PreviewChapter) {
  const rect = node.getBoundingClientRect();
  return { top: code === "HERO" ? 0 : rect.top - port.top + port.position, height: rect.height };
}

// Use the invitation's actual order and visibility, not a second copy of its
// publication rules. Empty galleries, disabled modules and past weddings differ.
export function usePreviewChapters(enabled: boolean, authoredLayout: "VILLA_TOSCANA" | "FIREBIRD" | "BOOK" | undefined = undefined) {
  const canvas = useRef<HTMLDivElement>(null);
  const target = useRef<PreviewChapter>("HERO");
  const offset = useRef<PreviewOffset | null>(null);
  const pending = useRef<number | null>(null);
  const directedTop = useRef<number | null>(null);
  const [sections, setSections] = useState<PreviewChapter[]>(["HERO"]);
  const [unavailable, setUnavailable] = useState<PreviewChapter>();

  const aim = useCallback((block?: PreviewChapter) => {
    if (block) {
      target.current = block;
      offset.current = null;
    }
    if (pending.current !== null) cancelAnimationFrame(pending.current);
    pending.current = requestAnimationFrame(() => {
      pending.current = null;
      const area = canvas.current;
      if (!area?.clientHeight) return; // phone: keep the target until preview opens
      const code = target.current;
      const section = chaptersIn(area).find((item) => item.code === code);
      if (!section) {
        setUnavailable(code);
        return;
      }
      setUnavailable(undefined);
      const port = studioScrollPort(area);
      // In an open book the editable greeting is on the portrait spread.
      const letter = code === "WELCOME" ? area.querySelector<HTMLElement>("[data-open=true] [data-letter]") : null;
      const {top, height} = chapterBounds(port, letter ?? section.node, code);
      port.move(previewScrollTop(restorePreviewOffset(offset.current, top, height), port.scrollHeight, port.clientHeight));
      // Two short final sections can share the same clamped scroll position.
      // Keep the explicit selection until the reader actually scrolls away.
      directedTop.current = studioScrollPort(area).position;
    });
  }, []);

  useEffect(() => {
    const area = canvas.current;
    if (!enabled || !area) return;
    let rows = chaptersIn(area);
    let size = "";
    let reading: number | null = null;
    function track() {
      reading = null;
      if (!area?.clientHeight || !rows.length || pending.current !== null) return;
      const port = studioScrollPort(area);
      if (directedTop.current === port.position && rows.some(({ code }) => code === target.current)) return;
      directedTop.current = null;
      const line = port.top + Math.min((port.bottom - port.top) * .25, 100);
      const atEnd = port.position > 0 && port.scrollHeight - port.clientHeight - port.position < 2;
      const active = atEnd ? rows[rows.length - 1]
        : rows.reduce((last, item) => item.node.getBoundingClientRect().top <= line ? item : last);
      const {top, height} = chapterBounds(port, active.node, active.code);
      target.current = active.code;
      offset.current = capturePreviewOffset(port.position, top, height);
      setUnavailable(undefined);
    }

    function scheduleTrack() {
      if (reading === null) reading = requestAnimationFrame(track);
    }

    function refresh() {
      if (!area) return;
      rows = chaptersIn(area);
      const order = rows.map(({ code }) => code);
      setSections(previous => previous.length === order.length && previous.every((code, i) => code === order[i]) ? previous : order);
      if (rows.some(({ code }) => code === target.current)) aim();
      else if (area.clientHeight) scheduleTrack();
      else {
        target.current = "HERO";
        offset.current = null;
      }
    }
    // Observe the two containers with chapter children only. A timer tick,
    // typing into a field or playing music should never reposition the reader.
    const structure = new MutationObserver(refresh);
    for (const host of area.querySelectorAll(".wedding-site-preview, .wedding-sortable-blocks, [data-invitation-theme=RUSSIAN_BOOK], [data-edition=duet], [data-edition=fields], [data-edition=limonaia], [data-edition=meadow], [data-edition=amalfi], [data-edition=opera], [data-edition=uzor], [data-edition=garden], [data-edition=sea], [data-edition=iris], [data-edition=orangerie], [data-edition=flash], [data-edition=paper], [data-edition=wind], [data-edition=svet], [data-edition=vinyl], [data-edition=lilac], [data-edition=terem], [data-edition=scarf], [data-edition=emboss], [data-edition=party], [data-edition=hydrangea], [data-edition=blue], [data-edition=riviera], [data-edition=sweet], [data-edition=kadr], [data-summer-chapters], [data-sea-chapters], [data-minimal-edition=ALBUM]")) {
      structure.observe(host, { childList: true });
    }
    const resize = new ResizeObserver(() => {
      // Safari's chrome changes the viewport height while swiping. Do not
      // fight that gesture by repositioning the document on every change.
      const native = usesStudioDocumentScroll(area);
      const next = native ? "page:" + area.clientWidth : area.clientWidth + ":" + area.clientHeight;
      if (size === next) return;
      size = next;
      if (area.clientWidth && area.clientHeight) aim();
    });
    resize.observe(area);
    const trackElement = () => { if (!usesStudioDocumentScroll(area)) scheduleTrack(); };
    const trackDocument = () => { if (usesStudioDocumentScroll(area)) scheduleTrack(); };
    area.addEventListener("scroll", trackElement, { passive: true });
    window.addEventListener("scroll", trackDocument, { passive: true });
    refresh();
    return () => {
      structure.disconnect();
      resize.disconnect();
      area.removeEventListener("scroll", trackElement);
      window.removeEventListener("scroll", trackDocument);
      if (reading !== null) cancelAnimationFrame(reading);
      if (pending.current !== null) cancelAnimationFrame(pending.current);
      pending.current = null;
    };
  // An authored layout replaces the article instead of changing its skin.
  }, [aim, enabled, authoredLayout]);

  return { canvas, aim, sections, unavailable };
}
