"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import s from "./chronology-rail.module.css";

const desktopWheel = "(any-hover: hover) and (any-pointer: fine)";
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
  const rail = useRef<HTMLDivElement>(null);
  const initiallyAligned = useRef(false);
  const grip = useRef<Grip | null>(null);
  const suppressClick = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [edges, setEdges] = useState({start:true,end:false});

  function measure(row: HTMLElement) {
    const start = row.scrollLeft < 3;
    const end = row.scrollLeft >= row.scrollWidth - row.clientWidth - 3;
    setEdges(prev => prev.start === start && prev.end === end ? prev : {start,end});
  }

  useLayoutEffect(() => {
    const row = rail.current;
    if (!row) return;
    if (!initiallyAligned.current) {
      initiallyAligned.current = true;
      const item = row.querySelector<HTMLElement>("label:has(input:checked)");
      if (item) row.scrollLeft += item.getBoundingClientRect().left - row.getBoundingClientRect().left - 6;
    }
    const resize = new ResizeObserver(() => measure(row));
    resize.observe(row);
    const desktop = window.matchMedia(desktopWheel);
    function wheel(event: WheelEvent) {
      // A Windows mouse normally emits only deltaY. A trackpad or Shift+wheel
      // already scrolls horizontally; do not capture those or browser zoom.
      if (!row || !desktop.matches || grip.current?.moving || event.ctrlKey || event.metaKey ||
          event.shiftKey || !event.cancelable) return;
      const mode = event.deltaMode;
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const unit = mode === 1 ? 18 : mode === 2 ? row.clientWidth : 1;
      const max = row.scrollWidth - row.clientWidth;
      const left = Math.max(0, Math.min(max, row.scrollLeft + event.deltaY * unit));
      if (Math.abs(left - row.scrollLeft) >= 1) {
        event.preventDefault();
        row.scrollLeft = left;
        return;
      }
      // Some browsers keep a wheel burst latched onto a horizontal rail even
      // when it has reached an edge. Hand the vertical delta back to the editor.
      const editor = row.closest<HTMLElement>('[data-studio-page="design"]');
      if (!editor) return;
      const top = Math.max(0, Math.min(editor.scrollHeight - editor.clientHeight,
        editor.scrollTop + event.deltaY * (mode === 2 ? editor.clientHeight : unit)));
      if (Math.abs(top - editor.scrollTop) < 1) return;
      event.preventDefault();
      editor.scrollTop = top;
    }
    row.addEventListener("wheel", wheel,{passive:false});
    return () => {
      resize.disconnect();
      row.removeEventListener("wheel",wheel);
    };
  }, []);

  function grab(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    if (event.pointerType !== "mouse" || event.button !== 0 ||
        !window.matchMedia(desktopWheel).matches ||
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
      setDragging(true);
    }
    event.preventDefault();
    event.currentTarget.scrollLeft = start.left - distance;
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (grip.current?.id !== event.pointerId) return;
    grip.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function page(direction: number) {
    const row = rail.current;
    if (!row) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: Math.max(105, row.clientWidth - 80) * direction, behavior: reduced ? "instant" : "smooth" });
  }

  return <section className={s.group} data-mixer={field} aria-labelledby={id + "-title"}>
    <header className={s.header}>
      <div>
        <h2 id={id + "-title"}>{title}</h2>
        <p>{choices.includes(value) ? labels[value] : "Сохранённый вариант"}</p>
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
      data-rail-dragging={dragging || undefined}
      onScroll={(event)=>measure(event.currentTarget)}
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
          <span className={s.sample} aria-hidden="true">{render(code)}</span>
          <span className={s.label}>{labels[code]}</span>
          <Check className={s.selected} size={14} strokeWidth={2.5} aria-hidden="true"/>
        </span>
      </label>)}
    </div>
    {controls}
  </section>;
}
