"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import s from "./chronology-rail.module.css";

const finePointer = "(any-hover: hover) and (any-pointer: fine)";
const narrowViewport = "(max-width: 879px)";
type Grip = { id: number; x: number; y: number; left: number; moving: boolean };

type RailProps<Code extends string> = {
  field: "calendarStyle" | "timerStyle";
  title: string;
  previous: string;
  next: string;
  choices: readonly Code[];
  labels: Record<Code, string>;
  value: Code;
  render: (style: Code) => ReactNode;
  choose: (style: Code) => void;
  controls?: ReactNode;
};

export function ChronologyRail<Code extends string>({
  field, title, previous, next, choices, labels, value, render, choose, controls,
}: RailProps<Code>) {
  const id = useId();
  const columns = Math.ceil(choices.length / 2);
  const rail = useRef<HTMLDivElement>(null);
  const initiallyAligned = useRef(false);
  const grip = useRef<Grip | null>(null);
  const suppressClick = useRef(false);
  const [edges, setEdges] = useState({start:true,end:false});

  // Keep the entire native radio group and its two-row geometry from the first
  // frame. Only the decorative SVGs are deferred; render the initial spread
  // synchronously, including the saved choice even at the far end of a rail.
  const [illustrated, setIllustrated] = useState(() => {
    const first = Math.max(0, Math.min(columns - 3, choices.indexOf(value) % columns));
    return new Set<string>(choices.filter((_, i) => i % columns >= first && i % columns < first + 3));
  });
  useEffect(() => {
    const root = rail.current;
    if (!root) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setIllustrated(new Set(choices)));
      return () => cancelAnimationFrame(frame);
    }
    // Buffer the next column, then retain it for the return swipe. No work
    // on every scroll tick, and no removal of focused or checked controls.
    const observer = new IntersectionObserver(entries => {
      const arrived: string[] = [];
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const code = target.getAttribute("data-option");
        if (code) arrived.push(code);
      }
      if (arrived.length) setIllustrated(prev => arrived.every(code => prev.has(code))
        ? prev : new Set([...prev, ...arrived]));
    }, { root, rootMargin: "0px 150px" });
    root.querySelectorAll("[data-option]").forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, [choices]);

  useLayoutEffect(() => {
    const row = rail.current;
    if (!row) return;
    if (!initiallyAligned.current) {
      initiallyAligned.current = true;
      const item = row.querySelector<HTMLElement>("label:has(input:checked)");
      if (item) row.scrollLeft += item.getBoundingClientRect().left - row.getBoundingClientRect().left - 6;
    }
    const desktop = window.matchMedia(finePointer);
    const narrow = window.matchMedia(narrowViewport);
    let max = 0;

    function syncButtons() {
      if (!row || !narrow.matches || desktop.matches) return;
      const start = row.scrollLeft < 3;
      const end = row.scrollLeft >= max - 3;
      setEdges(prev => prev.start === start && prev.end === end ? prev : {start,end});
    }
    function measure() {
      if (!row) return;
      max = Math.max(0, row.scrollWidth - row.clientWidth);
      syncButtons();
    }
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(row);
    // Wheel events stay native: vertical input belongs to the editor;
    // a horizontal trackpad gesture or dragging moves the specimens.
    row.addEventListener("scroll", syncButtons, { passive: true });
    narrow.addEventListener("change", syncButtons);
    desktop.addEventListener("change", syncButtons);
    return () => {
      resize.disconnect();
      row.removeEventListener("scroll", syncButtons);
      narrow.removeEventListener("change", syncButtons);
      desktop.removeEventListener("change", syncButtons);
    };
  }, []);

  function grab(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    if (event.pointerType !== "mouse" || event.button !== 0 ||
        !window.matchMedia(finePointer).matches ||
        !(event.target instanceof Element) || !event.target.closest("[data-option]")) return;
    grip.current = { id:event.pointerId,x:event.clientX,y:event.clientY,left:event.currentTarget.scrollLeft,moving:false };
  }

  function pull(event: PointerEvent<HTMLDivElement>) {
    const start = grip.current;
    if (!start || start.id !== event.pointerId) return;
    if (!(event.buttons & 1)) { release(event); return; }
    const distance = event.clientX - start.x;
    const rise = event.clientY - start.y;
    if (!start.moving) {
      if (Math.abs(distance) < 7 || Math.abs(distance) < Math.abs(rise)) return;
      start.moving = true;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.railDragging = "true";
    }
    event.preventDefault();
    event.currentTarget.scrollLeft = start.left - distance;
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (grip.current?.id !== event.pointerId) return;
    grip.current = null;
    delete event.currentTarget.dataset.railDragging;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function page(direction: number) {
    const row = rail.current;
    if (!row) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [first, second] = row.querySelectorAll<HTMLElement>("[data-option]");
    if (!second) return;
    // Page by complete columns, even on a narrow phone or after rotation.
    const pitch = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    if (pitch <= 0) return;
    const visible = Math.max(1, Math.floor((row.clientWidth + 1) / pitch));
    row.scrollBy({ left: pitch * visible * direction, behavior: reduced ? "instant" : "smooth" });
  }

  return <section className={s.group} data-mixer={field} aria-labelledby={id + "-title"}>
    <header className={s.header}>
      <div>
        <h2 id={id + "-title"}>{title}</h2>
        <p>{choices.includes(value) ? labels[value] : "Сохранённый вариант"} · {choices.length} вариантов</p>
      </div>
      <div className={s.buttons}>
        <button type="button" aria-label={previous} aria-controls={id + "-list"} disabled={edges.start} onClick={() => page(-1)}>
          <ChevronLeft size={18} aria-hidden="true"/>
        </button>
        <button type="button" aria-label={next} aria-controls={id + "-list"} disabled={edges.end} onClick={() => page(1)}>
          <ChevronRight size={18} aria-hidden="true"/>
        </button>
      </div>
    </header>
    <div ref={rail} className={s.rail} id={id + "-list"} role="radiogroup" aria-labelledby={id + "-title"}
      style={{ gridTemplateColumns: `repeat(${columns}, var(--tile-width))` }}
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
            (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
        // Radios retain native Tab and horizontal navigation. Vertical arrows
        // move within the column, including the unpaired last calendar.
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>("input"));
        const index = items.findIndex(item => item === event.target);
        if (index < 0) return;
        event.preventDefault();
        const target = items[index < columns ? index + columns : index - columns];
        if (!target) return;
        target.focus();
        target.click();
      }}
      onPointerDown={grab} onPointerMove={pull} onPointerUp={release} onPointerCancel={release}
      onLostPointerCapture={release} onPointerLeave={(event)=>{ if (!grip.current?.moving) release(event); }}
      onClickCapture={event=>{
        if (!suppressClick.current || event.detail===0) return;
        suppressClick.current=false;
        event.preventDefault();
        event.stopPropagation();
      }}>
      {choices.map(code => <label key={code} className={s.option} data-option={code}>
        <input type="radio" name={id} value={code} checked={value === code} onChange={() => choose(code)}/>
        <span className={s.card}>
          <span className={s.sample} aria-hidden="true">{(illustrated.has(code) || value === code) && render(code)}</span>
          <span className={s.label}>{labels[code]}</span>
          <Check className={s.selected} size={14} strokeWidth={2.5} aria-hidden="true"/>
        </span>
      </label>)}
    </div>
    {controls}
  </section>;
}
