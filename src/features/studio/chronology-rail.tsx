"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import s from "./chronology-rail.module.css";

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
    return () => resize.disconnect();
  }, []);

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
      onScroll={(event)=>measure(event.currentTarget)}>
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
