import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { fonts, limits, type Layer, type Property, type Tuning } from "@/invitations/kadr/layout";
import s from "./cover-workshop.module.css";

export const titles: Record<Layer,string> = {
  names: "Имена", date: "Дата", strip: "Фотоплёнка", tape: "Скотч",
  label: "Мы женимся", clip: "Скрепка", arrow: "Стрелка", underline: "Росчерк",
};
const labels = { x: "Сдвиг X", y: "Сдвиг Y", size: "Размер", angle: "Поворот", opacity: "Видимость" };
const typefaces = { Kadr: "Oswald", Pen: "Caveat", Georgia: "Georgia", Arial: "Arial" };
export function normal(key: Property) {
  return key === "size" || key === "opacity" ? 100 : 0;
}

type ControlsProps = {
  layer: Layer; value: Tuning; width: number;
  update: (values: Tuning, continuous?: boolean) => void; reset: () => void;
};

function NumberField({ name, value, unit, apply }: {
  name: string; value: number; unit: string; apply: (v: number) => void;
}) {
  const [buffer, set] = useState<string>();
  return <label className={s.number}>
    <input type="number" step={1} aria-label={name} value={buffer ?? Math.round(value)}
      onChange={event => set(event.target.value)} onBlur={() => {
        if (buffer && Number.isFinite(+buffer)) apply(+buffer);
        set(undefined);
      }} onKeyDown={event => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") set(undefined);
      }}/>
    <span>{unit}</span>
  </label>;
}

export function Controls({ layer, value, width, update, reset }: ControlsProps) {
  const text = ["names","date","label"].includes(layer);
  return <div className={s.controls}>
    <div className={s.row}>
      <strong>{titles[layer]}</strong>
      <button type="button" className={s.clear} onClick={reset} disabled={!Object.keys(value).length}>
        <RotateCcw size={14}/>Сбросить
      </button>
    </div>
    {text && <div className={s.type}>
      <select aria-label="Шрифт" value={value.font ?? (layer === "names" ? "Kadr" : "Pen")}
        onChange={event => update({font:event.target.value as keyof typeof fonts})}>
        {Object.entries(typefaces).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
      </select>
      <input type="color" aria-label="Цвет текста" value={value.color ?? "#0a1389"} onChange={event => update({color:event.target.value})}/>
    </div>}
    <div className={s.positions}>{(["x","y"] as const).map(key =>
      <div key={key}><span>{labels[key]}</span>
        <NumberField name={labels[key]} value={(value[key] ?? 0)*width/100} unit="px"
          apply={n => update({[key]:n*100/width})}/>
      </div>
    )}</div>
    {(["size","angle","opacity"] as const).map(key => {
      const current = value[key] ?? normal(key);
      const [min,max] = limits[key];
      return <div className={s.slider} key={key}>
        <div className={s.row}><span>{labels[key]}</span>
          <NumberField name={labels[key]} value={current} unit={key === "angle" ? "°" : "%"} apply={n => update({[key]:n})}/>
        </div>
        <input type="range" min={min} max={max} value={current} aria-label={labels[key]+" слоя"}
          onChange={event => update({[key]:+event.target.value},true)}/>
      </div>;
    })}
  </div>;
}
