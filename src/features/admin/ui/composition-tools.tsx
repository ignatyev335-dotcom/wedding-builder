import { ArrowDownToLine, ArrowUpToLine, FlipHorizontal, FlipVertical, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { limits, type Layer, type Tuning } from "@/invitations/kadr/layout";
import s from "./cover-workshop.module.css";

type SetOfLayers = Partial<Record<Layer,Tuning>>;

export function moveGroup(next:SetOfLayers, id:Layer, previous:Tuning, current:Tuning) {
  if (!previous.group) return;
  const dx=(current.x??0)-(previous.x??0), dy=(current.y??0)-(previous.y??0);
  for(const [key,peer] of Object.entries(next)) {
    if(key===id || peer?.locked || peer?.group!==previous.group) continue;
    const item={...peer};
    for (const axis of ["x","y"] as const) {
      const [min,max]=limits[axis];
      const n=(item[axis]??0)+(axis==="x"?dx:dy);
      item[axis]=Math.min(max,Math.max(min,Math.round(n*100)/100));
    }
    next[key as Layer]=item;
  }
}

export function CompositionTools({value,extra,update}:{value:Tuning;extra:boolean;update:(patch:Tuning,merge?:boolean)=>void}) {
  const lock=value.locked?"Разблокировать":"Заблокировать";
  return <>
    <div className={s.actions}>
      <button type="button" aria-label={lock} title={lock} aria-pressed={!!value.locked} onClick={()=>update({locked:!value.locked})}>
        {value.locked?<LockKeyhole/>:<LockKeyholeOpen/>}{value.locked?"Разблокировать":!extra?"Закрепить слой":null}
      </button>
      {extra && !value.locked && <>
        <button title="На задний план" aria-label="На задний план" onClick={()=>update({depth:0})}><ArrowDownToLine/></button>
        <button title="На передний план" aria-label="На передний план" onClick={()=>update({depth:100})}><ArrowUpToLine/></button>
        <button title="Отразить по горизонтали" aria-label="Отразить по горизонтали" aria-pressed={!!value.flipX} onClick={()=>update({flipX:!value.flipX})}><FlipHorizontal/></button>
        <button title="Отразить по вертикали" aria-label="Отразить по вертикали" aria-pressed={!!value.flipY} onClick={()=>update({flipY:!value.flipY})}><FlipVertical/></button>
      </>}
    </div>
    {extra && !value.locked && <details className={s.toolsBox}>
      <summary>Группа, порядок и тень{value.group?" · №"+value.group:""}</summary>
      <label>Двигать вместе<select aria-label="Группа" value={value.group??0} onChange={e=>update({group:+e.target.value||undefined})}>
        <option value="0">Отдельно</option>
        {Array.from({length:16},(_,i)=><option key={i} value={i+1}>Группа {i+1}</option>)}
      </select></label>
      <label>Порядок · {value.depth??"авто"}<input type="range" min={0} max={100} value={value.depth??5} onChange={e=>update({depth:+e.target.value},true)}/></label>
      <label>Тень · {value.shadow??0} px<input type="range" min={0} max={40} value={value.shadow??0} onChange={e=>update({shadow:+e.target.value},true)}/></label>
      <p>Одна группа движется вместе на этом экране. Alt отключает привязку к направляющим.</p>
    </details>}
  </>;
}
