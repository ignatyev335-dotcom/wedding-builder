import { useRef, type PointerEvent } from "react";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { DesignThumbnail } from "./design-thumbnail";
import { galleryProof } from "./design-proof";
import d from "./studio-design.module.css";

type Props = {
  designs: EditorialTheme[];
  selected?: EditorialTheme;
  apply: (item: EditorialTheme) => boolean;
  compare: (item: EditorialTheme) => void;
};

export function DesignCarousel({ designs, selected, apply, compare }: Props) {
  const draft = useWeddingStore();
  const index = Math.max(0, designs.findIndex(item => item.slug === selected?.slug));
  const count = designs.length;
  const gesture = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
  const dragged = useRef(false);

  function choose(i: number) {
    const item = designs[(i + count) % count];
    if (item && item.slug !== selected?.slug) apply(item);
  }

  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    dragged.current = false;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp };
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
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.dragging = "true";
    }
    const limit = e.currentTarget.clientWidth * .72;
    e.currentTarget.style.setProperty("--drag", Math.min(limit, Math.max(-limit, dx)) + "px");
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    const from = gesture.current;
    if (!from || from.id !== e.pointerId) return;
    gesture.current = null;
    const rail = e.currentTarget;
    rail.style.removeProperty("--drag");
    delete rail.dataset.dragging;
    if (!dragged.current || e.type !== "pointerup") return;
    const dx = e.clientX - from.x;
    const distance = Math.abs(dx);
    const flick = distance > 25 && distance / Math.max(1, e.timeStamp - from.time) > .42;
    if (distance > Math.abs(e.clientY - from.y) && (distance > Math.min(84, rail.clientWidth * .16) || flick)) choose(index + (dx < 0 ? 1 : -1));
  }

  return <div className={d.carousel} role="group" aria-roledescription="Карусель" aria-label="Выберите дизайн"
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
        data-editor-theme={item.slug} data-offset={offset} hidden={Math.abs(offset) > 2} tabIndex={offset === 0 ? 0 : -1}
        aria-pressed={chosen}
        aria-label={(chosen ? "Сравнить: " : "Выбрать: ") + item.name}
        onClick={event => {
          if (dragged.current && event.detail) return;
          if (chosen) compare(item);
          else choose(i);
        }}>
        {Math.abs(offset) <= 2 && <DesignThumbnail proof={galleryProof(draft, item)} print/>}
      </button>;
    })}
  </div>;
}
