"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { blockTitles, type StudioBlock } from "./sections";
import { capturePreviewOffset, previewScrollTop, restorePreviewOffset, type PreviewOffset } from "./preview-scroll";

export type PreviewChapter = StudioBlock | "HERO" | "POST_WEDDING";
export const chapterTitles: Record<PreviewChapter, string> = {
  HERO: "Обложка", ...blockTitles, POST_WEDDING: "После свадьбы",
};

function chaptersIn(area: HTMLElement) {
  return Array.from(area.querySelectorAll<HTMLElement>("[data-vowly-block]"))
    .map((node) => ({ node, code: node.dataset.vowlyBlock as PreviewChapter }))
    .filter(({ code }) => Object.hasOwn(chapterTitles, code));
}

function chapterBounds(area: HTMLElement, node: HTMLElement, code: PreviewChapter) {
  const rect = node.getBoundingClientRect();
  return { top: code === "HERO" ? 0 : rect.top - area.getBoundingClientRect().top + area.scrollTop, height: rect.height };
}

// Use the invitation's actual order and visibility, not a second copy of its
// publication rules. Empty galleries, disabled modules and past weddings differ.
export function usePreviewChapters(enabled: boolean) {
  const canvas = useRef<HTMLDivElement>(null);
  const target = useRef<PreviewChapter>("HERO");
  const offset = useRef<PreviewOffset | null>(null);
  const pending = useRef<number | null>(null);
  const directedTop = useRef<number | null>(null);
  const [chapter, setChapter] = useState<PreviewChapter>("HERO");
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
      setChapter(code);
      const {top, height} = chapterBounds(area, section.node, code);
      area.scrollTo({
        top: previewScrollTop(restorePreviewOffset(offset.current, top, height), area.scrollHeight, area.clientHeight),
        behavior: "instant",
      });
      // Two short final sections can share the same clamped scroll position.
      // Keep the explicit selection until the reader actually scrolls away.
      directedTop.current = area.scrollTop;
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
      if (directedTop.current === area.scrollTop && rows.some(({ code }) => code === target.current)) return;
      directedTop.current = null;
      const line = area.getBoundingClientRect().top + Math.min(area.clientHeight * .25, 100);
      const atEnd = area.scrollTop > 0 && area.scrollHeight - area.clientHeight - area.scrollTop < 2;
      const active = atEnd ? rows[rows.length - 1]
        : rows.reduce((last, item) => item.node.getBoundingClientRect().top <= line ? item : last);
      const {top, height} = chapterBounds(area, active.node, active.code);
      target.current = active.code;
      offset.current = capturePreviewOffset(area.scrollTop, top, height);
      setChapter(active.code);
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
    for (const host of area.querySelectorAll(".wedding-site-preview, .wedding-sortable-blocks")) {
      structure.observe(host, { childList: true });
    }
    const resize = new ResizeObserver(() => {
      const next = area.clientWidth + ":" + area.clientHeight;
      if (size === next) return;
      size = next;
      if (area.clientWidth && area.clientHeight) aim();
    });
    resize.observe(area);
    area.addEventListener("scroll", scheduleTrack, { passive: true });
    refresh();
    return () => {
      structure.disconnect();
      resize.disconnect();
      area.removeEventListener("scroll", scheduleTrack);
      if (reading !== null) cancelAnimationFrame(reading);
      if (pending.current !== null) cancelAnimationFrame(pending.current);
      pending.current = null;
    };
  }, [aim, enabled]);

  return { canvas, aim, chapter, sections, unavailable };
}
