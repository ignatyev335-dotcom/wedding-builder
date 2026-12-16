"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import type { ContentBlockCode } from "@/entities/wedding/model";
import c from "./studio-content.module.css";
import { studioScrollPort } from "./studio-scroll-port";

type Session = {
  code: ContentBlockCode;
  order: ContentBlockCode[];
  handle: HTMLSpanElement;
  list: HTMLElement;
  panel: HTMLElement;
  card: HTMLElement;
  studio: HTMLElement;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  frame: number;
  floating?: HTMLElement;
  over?: ContentBlockCode;
};

function slot(d: Session) {
  const panel = d.panel.getBoundingClientRect();
  const list = d.list.getBoundingClientRect();
  const viewport = studioScrollPort(d.panel);
  if (d.x < list.left || d.x > list.right || d.y < Math.max(panel.top, list.top, viewport.top) ||
      d.y > Math.min(panel.bottom, list.bottom, viewport.bottom)) return;
  const from = d.order.indexOf(d.code);
  const rows = [...d.list.querySelectorAll<HTMLElement>("[data-movable]")];
  const first = rows[0]?.getBoundingClientRect();
  if (from < 0 || !first || d.y < first.top - 8) return;
  let to = from;
  for (let i = 0; i < rows.length; i++) {
    if (i === from) continue;
    const rect = rows[i].firstElementChild?.getBoundingClientRect();
    if (!rect) continue;
    if (i < from && d.y <= rect.top + rect.height * .55) return d.order[i];
    if (i > from && d.y >= rect.top + rect.height * .45) to = i;
  }
  return to === from ? undefined : d.order[to];
}

function release(d: Session) {
  cancelAnimationFrame(d.frame);
  d.floating?.remove();
  if (d.handle.hasPointerCapture(d.pointerId)) d.handle.releasePointerCapture(d.pointerId);
}

// A noninteractive copy of the header tracks the pointer, while the actual
// accordion and its draft inputs stay mounted until the drop is accepted.
export function useSectionDrag(order: ContentBlockCode[], move: (from: ContentBlockCode, to: ContentBlockCode) => void) {
  const current = useRef<Session | null>(null);
  const [dragged, setDragged] = useState<ContentBlockCode>();
  const [over, setOver] = useState<ContentBlockCode>();
  const stop = useCallback(() => {
    const d = current.current;
    if (!d) return;
    current.current = null;
    release(d);
    setDragged(undefined);
    setOver(undefined);
  }, []);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !current.current) return;
      event.preventDefault();
      stop();
    }
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", stop);
      if (current.current) {
        const d = current.current;
        current.current = null;
        release(d);
      }
    };
  }, [stop]);

  function updateSlot(d: Session) {
    const next = slot(d);
    if (next === d.over) return;
    d.over = next;
    setOver(next);
  }

  function scroll(d: Session) {
    if (current.current !== d) return;
    const bounds = d.panel.getBoundingClientRect();
    const viewport = studioScrollPort(d.panel);
    if (d.x >= bounds.left && d.x <= bounds.right && d.y >= viewport.top && d.y <= viewport.bottom) {
      const nearTop = Math.max(0, 52 - (d.y - viewport.top));
      const nearBottom = Math.max(0, 52 - (viewport.bottom - d.y));
      const delta = Math.round((nearBottom - nearTop) * .28);
      if (delta) {
        viewport.move(viewport.position + delta);
        if (viewport.position !== studioScrollPort(d.panel).position) updateSlot(d);
      }
    }
    d.frame = requestAnimationFrame(() => scroll(d));
  }

  function begin(event: PointerEvent<HTMLSpanElement>, code: ContentBlockCode) {
    if (event.button !== 0 || !event.isPrimary || event.pointerType === "touch" || current.current) return;
    const handle = event.currentTarget;
    const card = handle.parentElement;
    const list = card?.closest<HTMLElement>("[data-studio-block]")?.parentElement;
    const panel = list?.closest<HTMLElement>('[data-studio-page="content"]');
    const studio = panel?.closest<HTMLElement>("[data-vowly-studio]");
    if (!card || !list || !panel || !studio) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    current.current = {
      code, order, handle, card, list, panel, studio, pointerId: event.pointerId, frame: 0,
      startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY,
    };
  }

  function track(event: PointerEvent<HTMLSpanElement>) {
    const d = current.current;
    if (!d || d.pointerId !== event.pointerId) return;
    if (!(event.buttons & 1)) { stop(); return; }
    d.x = event.clientX;
    d.y = event.clientY;
    if (!d.floating) {
      if (Math.hypot(d.x - d.startX, d.y - d.startY) < 5) return;
      const bounds = d.card.getBoundingClientRect();
      const visual = d.card.cloneNode(true) as HTMLElement;
      visual.classList.add(c.floating);
      visual.setAttribute("data-section-drag-card", d.code);
      visual.setAttribute("aria-hidden", "true");
      visual.inert = true;
      visual.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
      Object.assign(visual.style, { top: bounds.top + "px", left: bounds.left + "px", width: bounds.width + "px" });
      d.studio.append(visual);
      d.floating = visual;
      setDragged(d.code);
      d.frame = requestAnimationFrame(() => scroll(d));
    }
    d.floating.style.transform = "translate3d(" + (d.x - d.startX) + "px," + (d.y - d.startY) + "px,0)";
    updateSlot(d);
  }

  function finish(event: PointerEvent<HTMLSpanElement>) {
    const d = current.current;
    if (!d || d.pointerId !== event.pointerId) return;
    d.x = event.clientX;
    d.y = event.clientY;
    const destination = d.floating ? slot(d) : undefined;
    stop();
    if (destination) move(d.code, destination);
  }

  return { dragged, over, begin, track, finish, stop };
}
