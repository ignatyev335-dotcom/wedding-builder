import { useState } from "react";
import { Plus, X } from "lucide-react";
import { quantity } from "./math";
import type { Values } from "./plan";
import { Copy } from "./copy";
import s from "./planning.module.css";
import k from "./planner-kit.module.css";

export type Form = { values: Values; update: (patch: Values) => void };

export function Amount({ label, value, onChange, max = 99999999 }: {
  label: string; value: string; onChange: (value: string) => void; max?: number;
}) {
  const [warn, setWarn] = useState(false);
  return <label className={s.amount}>{label}
    <input type="text" inputMode="numeric" aria-invalid={warn} value={value} placeholder="0" onChange={event => {
      const input = event.target.value.replace(/\s/g, "");
      const valid = quantity(input, max) !== null;
      setWarn(!valid);
      if (valid) onChange(input.replace(/^0+(?=\d)/, ""));
    }} onBlur={() => setWarn(false)}/>
    {warn && <small role="alert">Введите целое число от 0 до {max}</small>}
  </label>;
}

export function NumberField({ form, field, label, initial = "", max }: {
  form: Form; field: string; label: string; initial?: number | string; max?: number;
}) {
  return <Amount label={label} max={max} value={form.values[field] ?? String(initial)}
    onChange={value => form.update({ [field]: value })}/>;
}

export function GuestCount({ form, label = "Всего гостей" }: { form: Form; label?: string }) {
  return <NumberField form={form} field="guests" label={label} max={10000}/>;
}

export function TextField({ form, field, label, initial = "", placeholder, max = 60 }: {
  form: Form; field: string; label: string; initial?: string; placeholder?: string; max?: number;
}) {
  return <label className={s.amount}>{label}
    <input type="text" maxLength={max} placeholder={placeholder} value={form.values[field] ?? initial}
      onChange={e => form.update({ [field]: e.target.value })}/>
  </label>;
}

export function Result({ title, value, hint, lines = [], copy, children }: {
  title: string; value: string; hint: string; lines?: string[]; copy?: string; children?: React.ReactNode;
}) {
  return <aside id="plan-result" className={s.summary} aria-label={title}>
    <div aria-live="polite">
      <h2>{title}</h2>
      {value ? <><strong>{value}</strong>{children}
        {lines.map((text, i) => <span key={i}>{text}</span>)}</> : <span>{hint}</span>}
    </div>
    {value && copy && <Copy label={copy} text={[title + ": " + value, ...lines].join("\n")}/>}
  </aside>;
}

// Compact row indexes keep add/remove cycles inside the plan's field limit.
export function rowActions(form: Form, rows: Values[]) {
  function write(next: Values[]) {
    const patch: Values = { rows: String(next.length) };
    next.forEach((row, id) => {
      for (const [field, value] of Object.entries(row)) patch[field + ":" + id] = value;
    });
    if (next.length < rows.length) {
      for (const field of Object.keys(rows[0])) patch[field + ":" + next.length] = "";
    }
    form.update(patch);
  }
  return {
    add: (label: string, row: Values) => rows.length < 30 ?
      <button className={k.control} type="button" onClick={() => write([...rows, row])}><Plus size={18}/>{label}</button> :
      <p>В одном плане можно сохранить до 30 строк.</p>,
    remove: (id: number, label: string) => <button type="button" className={k.icon} aria-label={"Удалить: " + label}
      onClick={() => write(rows.filter((_, i) => i !== id))}><X size={18}/></button>,
  };
}
