import { useLayoutEffect, useRef, type PointerEvent } from "react";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { DesignThumbnail } from "./design-thumbnail";
import d from "./studio-design.module.css";

type Props = {
  designs: EditorialTheme[];
  selected?: EditorialTheme;
  apply: (item: EditorialTheme) => boolean;
  openSample: (item: EditorialTheme) => void;
};

export function DesignCarousel({ designs, selected, apply, openSample }: Props) {
  const index = Math.max(0, designs.findIndex(item => item.slug === selected?.slug));
  const count = designs.length;
  const gesture = useRef<{ id: number; x: number; y: number; time: number; width: number; carry: number } | null>(null);
  const dragged = useRef(false);
  const track = useRef<HTMLDivElement>(null);

  function settle(rail: HTMLDivElement) {
    delete rail.dataset.dragging;
    rail.style.removeProperty("--drag");
  }

  // Reset the drag in the same frame as the new card positions, not before
  // applying the template (which can force a synchronous layout).
  useLayoutEffect(() => {
    if (track.current) settle(track.current);
  }, [index]);

  function choose(i: number) {
    const item = designs[(i + count) % count];
    return item && item.slug !== selected?.slug && apply(item);
  }

  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    dragged.current = false;
    const card = e.currentTarget.querySelector<HTMLElement>('[data-offset="0"]');
    if (!card) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp, width: card.offsetWidth, carry: 0 };
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    const from = gesture.current;
    if (!from || e.pointerId !== from.id) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (!dragged.current) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      if (Math.abs(dx) <= Math.abs(dy)) {
        gesture.current = null;
        dragged.current = true;
        return;
      }
      dragged.current = true;
      // Pick up a still-moving card where it is, including during a fast reverse swipe.
      const rail = e.currentTarget.getBoundingClientRect();
      const card = e.currentTarget.querySelector<HTMLElement>('[data-offset="0"]')!.getBoundingClientRect();
      from.carry = (card.left + card.right - rail.left - rail.right) / 2;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.dragging = "true";
    }
    const progress = (from.carry + dx) / Math.max(1, from.width);
    e.currentTarget.style.setProperty("--drag", String(Math.min(1, Math.max(-1, progress))));
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    const from = gesture.current;
    if (!from || from.id !== e.pointerId) return;
    gesture.current = null;
    const rail = e.currentTarget;
    if (!dragged.current || e.type !== "pointerup") return settle(rail);
    const dx = e.clientX - from.x;
    const distance = Math.abs(dx);
    const flick = distance > 25 && distance / Math.max(1, e.timeStamp - from.time) > .42;
    const advance = distance > Math.abs(e.clientY - from.y) && (distance > Math.min(84, from.width * .23) || flick);
    if (!advance || !choose(index + (dx < 0 ? 1 : -1))) settle(rail);
  }

  return <div ref={track} className={d.carousel} role="group" aria-roledescription="Карусель" aria-label="Выберите дизайн"
    onPointerDown={start} onPointerMove={drag} onPointerUp={release} onPointerCancel={release}
    onLostPointerCapture={e => { if (e.target === e.currentTarget) release(e); }} onDragStart={event => event.preventDefault()}
    onKeyDown={event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const next = (index + (event.key === "ArrowLeft" ? -1 : 1) + count) % count;
      choose(next);
      event.currentTarget.querySelectorAll("button")[next]?.focus({ preventScroll: true });
    }}>
    {designs.map((item, i) => {
      // Only mount the neighbourhood. Keep the same keyed cards through the wrap.
      let offset = i - index;
      if (offset > count / 2) offset -= count;
      if (offset < -count / 2) offset += count;
      const chosen = item.slug === selected?.slug;
      return <button key={item.slug} type="button" className={d.slide}
        data-editor-theme={item.slug} data-offset={offset} hidden={Math.abs(offset) > 3} aria-hidden={Math.abs(offset) > 2 || undefined}
        tabIndex={offset === 0 ? 0 : -1}
        aria-pressed={chosen}
        aria-label={(chosen ? "Открыть пример: " : "Выбрать: ") + item.name}
        onClick={event => {
          if (dragged.current && event.detail) return;
          if (chosen) openSample(item);
          else choose(i);
        }}>
        {Math.abs(offset) <= 3 && <DesignThumbnail slug={item.slug}/>}
      </button>;
    })}
  </div>;
}
