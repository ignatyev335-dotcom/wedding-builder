"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import type { ContentBlockCode } from "@/entities/wedding/model";
import c from "./studio-content.module.css";
import { studioScrollPort } from "./studio-scroll-port";

type Session = {
  code: ContentBlockCode;
  order: ContentBlockCode[];
  handle: HTMLButtonElement;
  list: HTMLElement;
  panel: HTMLElement;
  card: HTMLElement;
  studio: HTMLElement;
  pointerId: number;
  touch: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  frame: number;
  edgeSince?: number;
  direction?: number;
  floating?: HTMLElement;
  over?: ContentBlockCode;
};

function slot(d: Session) {
  const panel = d.panel.getBoundingClientRect();
  const list = d.list.getBoundingClientRect();
  const viewport = studioScrollPort(d.panel);
  const slop = d.touch ? 28 : 0;
  if (d.x < list.left - slop || d.x > list.right + slop ||
      d.y < Math.max(panel.top, list.top, viewport.top) - slop ||
      d.y > Math.min(panel.bottom, list.bottom, viewport.bottom) + slop) return;
  const from = d.order.indexOf(d.code);
  const rows = [...d.list.querySelectorAll<HTMLElement>("[data-movable]")];
  const first = rows[0]?.getBoundingClientRect();
  if (from < 0 || !first || d.y < first.top - 8 - slop) return;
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
  const moved = useRef(false);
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
    const slop = d.touch ? 28 : 0;
    const inside = d.x >= bounds.left - slop && d.x <= bounds.right + slop &&
      d.y >= viewport.top - slop && d.y <= viewport.bottom + slop;
    const edge = d.touch ? 60 : 52;
    const top = Math.max(0, edge - (d.y - viewport.top));
    const bottom = Math.max(0, edge - (viewport.bottom - d.y));
    const direction = inside ? Math.sign(bottom - top) : 0;
    const now = performance.now();
    // A quick drop near the toolbar must not slide the next row under the finger.
    if (direction !== d.direction) {
      d.direction = direction;
      d.edgeSince = now;
    }
    if (direction && (!d.touch || now - (d.edgeSince ?? now) >= 260)) {
      const list = d.list.getBoundingClientRect();
      const room = direction > 0 ? list.bottom - viewport.bottom : viewport.top - list.top;
      if (room > 0) {
        const speed = Math.min(10, Math.ceil(Math.abs(bottom - top) * .19));
        viewport.move(viewport.position + direction * Math.min(speed, room));
        if (viewport.position !== studioScrollPort(d.panel).position) updateSlot(d);
      }
    }
    d.frame = requestAnimationFrame(() => scroll(d));
  }

  function begin(event: PointerEvent<HTMLButtonElement>, code: ContentBlockCode) {
    if (event.button !== 0 || !event.isPrimary || current.current) return;
    const handle = event.currentTarget;
    const card = handle.parentElement;
    const list = card?.closest<HTMLElement>("[data-studio-block]")?.parentElement;
    const panel = list?.closest<HTMLElement>('[data-studio-page="content"]');
    const studio = panel?.closest<HTMLElement>("[data-vowly-studio]");
    if (!card || !list || !panel || !studio) return;
    moved.current = false;
    handle.setPointerCapture(event.pointerId);
    current.current = {
      code, order, handle, card, list, panel, studio, touch: event.pointerType === "touch", pointerId: event.pointerId, frame: 0,
      startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY,
    };
  }

  function track(event: PointerEvent<HTMLButtonElement>) {
    const d = current.current;
    if (!d || d.pointerId !== event.pointerId) return;
    if (!d.touch && !(event.buttons & 1)) { stop(); return; }
    d.x = event.clientX;
    d.y = event.clientY;
    if (!d.floating) {
      if (Math.hypot(d.x - d.startX, d.y - d.startY) < (d.touch ? 7 : 5)) return;
      moved.current = true;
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
    const dx = d.touch ? 0 : d.x - d.startX;
    const dy = d.y - d.startY - (d.touch ? 32 : 0);
    d.floating.style.transform = "translate3d(" + dx + "px," + dy + "px,0)";
    updateSlot(d);
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    const d = current.current;
    if (!d || d.pointerId !== event.pointerId) return;
    d.x = event.clientX;
    d.y = event.clientY;
    const destination = d.floating ? slot(d) : undefined;
    stop();
    if (destination) move(d.code, destination);
  }

  return { dragged, over, begin, track, finish, stop, didDrag: () => moved.current };
}
