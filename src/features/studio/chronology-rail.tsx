"use client";

import { Check } from "lucide-react";
import { useId, type ReactNode } from "react";
import s from "./chronology-rail.module.css";

type Props<Code extends string> = {
  field: "calendarStyle" | "timerStyle";
  title: string;
  choices: readonly Code[];
  labels: Record<Code, string>;
  value: Code;
  render: (style: Code) => ReactNode;
  choose: (style: Code) => void;
  controls?: ReactNode;
};

export function ChronologyRail<Code extends string>({ field, title, choices, labels, value, render, choose, controls }: Props<Code>) {
  const name = useId();
  return <section className={s.group} data-mixer={field} aria-labelledby={name}>
    <header>
      <h2 id={name}>{title}</h2>
      <span>{choices.includes(value) ? labels[value] : "Сохранённый вариант"}</span>
    </header>
    <div className={s.grid} role="radiogroup" aria-labelledby={name}>
      {choices.map(code => <label key={code} className={s.option} data-option={code}>
        <input type="radio" name={name} value={code} checked={value === code} onChange={() => choose(code)}/>
        <span className={s.card}>
          <span className={s.sample} aria-hidden="true">{render(code)}</span>
          <span className={s.label}>{labels[code]}{code === value && <Check size={15} aria-hidden/>}</span>
        </span>
      </label>)}
    </div>
    {controls}
  </section>;
}
