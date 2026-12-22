import { useEffect, useState, type RefObject } from "react";
import { AlignCenter, AlignLeft, AlignRight, RotateCcw } from "lucide-react";
import { alignments, isTextSlot, templateText, type Block, type Layer, type Tuning } from "@/invitations/kadr/layout";
import type { Sample } from "./workshop-example";
import s from "./cover-workshop.module.css";

const align = { left:[AlignLeft,"По левому краю"], center:[AlignCenter,"По центру"], right:[AlignRight,"По правому краю"] } as const;
const samples:Partial<Record<Block,Partial<Record<Layer,keyof Sample>>>> = {
  TIMELINE:{copy:"events",caption:"times"}, FAQ:{copy:"answers",caption:"questions"},
  HERO:{date:"date"}, WELCOME:{copy:"message"}, GALLERY:{copy:"story"}, MAP:{caption:"name",copy:"address"},
  TRANSFER:{copy:"from"}, WISHLIST:{copy:"wishes"}, COORDINATOR:{caption:"coordinator"}, POST_WEDDING:{copy:"thanks"},
};

export type SampleControls = {
  line:number; chooseLine:(n:number)=>void; allEvents:boolean;
  board:RefObject<HTMLDivElement|null>;
  sampleValues:Sample; eventCount:number; edition:string;
  sample:Sample; updateSample:(s:Sample)=>void; names:[string,string]; rename:(names:[string,string])=>void;
};
type TextProps = SampleControls & {
  block:Block; layer:Layer; value:Tuning; update:(values:Tuning,merge?:boolean)=>void;
};

export function TextControls({board,sampleValues,eventCount,edition,block,layer,value,update,sample,updateSample,names,rename,line,chooseLine,allEvents}:TextProps) {
  const fallback=templateText(block,layer);
  const [original,remember]=useState("");
  useEffect(()=>{
    if (value.text!==undefined || fallback===undefined) return;
    const frame=requestAnimationFrame(()=>{
      const node=board.current?.querySelector<HTMLElement>('[data-active=true] [data-vowly-block="'+block+'"] [data-layer="'+layer+'"]');
      remember(node?.innerText.trim() ?? "");
    });
    return ()=>cancelAnimationFrame(frame);
  },[board,block,layer,fallback,value.text,edition,sampleValues]);
  const base = original || fallback;
  const input = samples[block]?.[layer];
  const field = input && sample[input];
  const rows = Array.isArray(field) ? (block==="TIMELINE" && !allEvents ? field.slice(0,eventCount) : field) : null;
  const index = rows && rows[line]!==undefined ? line : 0;
  function setText(next:string) {
    if (!input) return;
    updateSample({...sample,[input]:Array.isArray(field) ? field.map((v,i)=>i===index ? next : v) : next});
  }
  const personal = layer==="names" || layer==="caption" && (block==="FOOTER" || block==="POST_WEDDING");
  const free = isTextSlot(layer);
  const note = personal || input;
  return <div className={s.writing}>
    {(free || base || note) && <div className={s.field}>
      <div className={s.row}>
        <span>{note ? "Только для примера" : free ? "Своя надпись" : "Текст шаблона"}</span>
        {!free && !personal && !rows && <button aria-label="Вернуть исходный текст" title="Вернуть исходный текст"
          disabled={input ? sample[input]===sampleValues[input] : value.text===undefined}
          onClick={()=>input ? updateSample({...sample,[input]:sampleValues[input]}) : update({text:undefined})}><RotateCcw/></button>}
      </div>
      {rows && <select aria-label="Строка примера" value={index} onChange={event=>chooseLine(+event.target.value)}>
        {rows.map((_,i)=><option key={i} value={i}>{block==="TIMELINE" ? "Событие " : "Вопрос "}{i+1}{block==="TIMELINE" && " · "+rows[i].slice(0,32)}</option>)}
      </select>}
      {rows && block==="TIMELINE" && <small>Стиль и позиция только для строки №{index+1}.</small>}
      {personal ? <div className={s.fields}>{names.map((n,i)=><input key={i} maxLength={32}
        aria-label={i ? "Имя 2" : "Имя 1"} value={n} onChange={e=>rename(i ? [names[0],e.target.value] : [e.target.value,n])}/>)}</div>
        : input==="date" ? <input type="date" aria-label="Дата в примере" value={sample.date}
          onChange={e=>updateSample({...sample,date:e.target.value})}/>
        : input ? <textarea aria-label="Текст примера" value={typeof field==="string" ? field : rows?.[index] ?? ""} rows={3} maxLength={1600}
          onChange={e=>setText(e.target.value)}/>
        : <textarea aria-label="Текст слоя" rows={free?3:2} value={value.text ?? base ?? ""} maxLength={free ? 400 : 120}
          onChange={e=>update({text:e.target.value},true)}/>}
    </div>}
    <div className={s.align} role="group" aria-label="Выравнивание">
      {alignments.map(key=>{
        const [Icon,label]=align[key];
        return <button key={key} type="button" aria-label={label} title={label} aria-pressed={value.align===key}
          onClick={()=>update({align:value.align===key ? undefined : key})}><Icon/></button>;
      })}
    </div>
  </div>;
}
