import { useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { thumbnail } from "./art-menu";
import { defaultInk, isIcon, isSticker, layerTitle } from "./cover-layers";
import { TextControls, type SampleControls } from "./text-controls";
import { isTextSlot, fonts, fontLabels, drawings, limits, type Block, type Layer, type Property, type Tuning } from "@/invitations/kadr/layout";
import s from "./cover-workshop.module.css";

const labels = { x: "Сдвиг X", y: "Сдвиг Y", size: "Размер", angle: "Поворот", stretchX:"Ширина", stretchY:"Высота", leading:"Интервал", opacity: "Видимость" };
export function normal(key: Property) {
  if (key==="leading") return 112;
  return ["size","opacity","stretchX","stretchY"].includes(key) ? 100 : 0;
}

type ControlsProps = SampleControls & {
  children?:ReactNode;
  block: Block; pick: () => void; layer: Layer; value: Tuning; width: number;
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

export function Controls({ children, block, pick, layer, value, width, update, reset, ...sample }: ControlsProps) {
  const text = isTextSlot(layer) || ["names","date","label","title","copy","caption","action"].includes(layer);
  const graphic = isIcon(layer) || isSticker(layer);
  const recolor = graphic && (!value.art || Object.hasOwn(drawings,value.art));
  return <div className={s.controls}>
    <div className={s.row}>
      <strong>{layerTitle(block,layer)}</strong>
      <button type="button" className={s.clear} onClick={reset} disabled={!Object.keys(value).length}>
        <RotateCcw size={14}/>{isSticker(layer) || isTextSlot(layer)?"Удалить":"Сбросить"}
      </button>
    </div>
    {children}
    {text && <TextControls {...{block,layer,value,update,...sample}}/>}
    {(text || graphic) && <div className={s.type}>
      {text ? <select aria-label="Шрифт" value={value.font ?? ""}
        onChange={event => update({font:(event.target.value || undefined) as Tuning["font"]})}>
        <option value="">Как в шаблоне</option>
        {Object.entries(fontLabels).map(([id,name]) =>
          <option style={{fontFamily:fonts[id as keyof typeof fonts]}} key={id} value={id}>{name}</option>)}
      </select> :
        <button type="button" className={s.replace} onClick={pick}>
          {value.art && <i style={thumbnail(value.art)}/>}Сменить рисунок
        </button>}
      {(text || recolor) && <input type="color" aria-label={text?"Цвет текста":"Цвет рисунка"}
        value={value.color ?? defaultInk(block,layer)} onChange={event => update({color:event.target.value},true)}/>}
    </div>}
    <div className={s.positions}>{(["x","y"] as const).map(key =>
      <div key={key}><span>{labels[key]}</span>
        <NumberField name={labels[key]} value={(value[key] ?? 0)*width/100} unit="px"
          apply={n => update({[key]:n*100/width})}/>
      </div>
    )}</div>
    <div className={s.positions}>{(["stretchX","stretchY"] as const).map(key =>
      <div key={key}><span>{labels[key]}</span>
        <NumberField name={labels[key]} value={value[key] ?? 100} unit="%" apply={n=>update({[key]:n})}/>
      </div>
    )}</div>
    {(["size","angle","opacity","leading"] as const).map(key => {
      if (key==="leading" && (!text || ["names","date"].includes(layer))) return null;
      const current = value[key] ?? normal(key);
      const [min,max] = limits[key];
      return <div className={s.slider} key={key} title={key==="leading" ? "Межстрочный интервал" : labels[key]}>
        <div className={s.row}><span>{labels[key]}</span>
          <NumberField name={labels[key]} value={current} unit={key === "angle" ? "°" : "%"} apply={n => update({[key]:n})}/>
        </div>
        <input type="range" min={min} max={max} value={current} aria-label={labels[key]+" слоя"}
          onChange={event => update({[key]:+event.target.value},true)}/>
      </div>;
    })}
  </div>;
}
