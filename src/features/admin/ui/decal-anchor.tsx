import type { RefObject } from "react";
import { canPin, points, type Anchor, type Point } from "@/invitations/kadr/anchors";
import type { Layer, Tuning, Block } from "@/invitations/kadr/layout";
import { layerTitle } from "./cover-layers";
import s from "./cover-workshop.module.css";

// Convert the pinned origin into the normal block-relative offset when releasing a pin.
function release(host:HTMLElement|null,value:Tuning) {
  const page=host?.querySelector<HTMLElement>("[data-active=true] article[data-edition]");
  const node=page?.querySelector<HTMLElement>("[data-focused][data-pin=ready]");
  if (!node || !page?.offsetWidth) return {x:0,y:0};
  const {offsetLeft,offsetTop}=node;
  const inset=node.style.inset;
  node.style.removeProperty("inset");
  const x=(value.x ?? 0)+(offsetLeft-node.offsetLeft)*100/page.offsetWidth;
  const y=(value.y ?? 0)+(offsetTop-node.offsetTop)*100/page.offsetWidth;
  node.style.inset=inset;
  return {x,y};
}

export function DecalAnchor({host,value,list,block,count,update}:{
  host:RefObject<HTMLElement|null>; value:Tuning; list:Layer[]; block:Block; count:number; update:(patch:Tuning)=>void;
}) {
  const anchor=value.anchor;
  const targets:Anchor["target"][]=["background",...list.filter(id=>canPin(block,count,id))];
  return <div className={s.pin}>
    <label>Привязать к
      <select aria-label="Привязать к" value={anchor?.target ?? ""} onChange={event=>{
        const target=event.target.value as Anchor["target"] | "";
        if (!target) update({anchor:undefined,...release(host.current,value)});
        else update({anchor:{target,point:anchor?.point ?? "ne"},x:0,y:0});
      }}>
        <option value="">Без привязки</option>
        {anchor && !targets.includes(anchor.target) && <option value={anchor.target}>{layerTitle(block,anchor.target)} · скрыт</option>}
        {targets.map(id=><option key={id} value={id}>{id==="background"?"Границы блока":layerTitle(block,id)}</option>)}
      </select>
    </label>
    {anchor && <div className={s.pinBody}>
      <div className={s.points} role="group" aria-label="Точка привязки">
        {(Object.keys(points) as Point[]).map(point=>
          <button key={point} type="button" aria-pressed={point===anchor.point} aria-label={points[point]} title={points[point]}
            onClick={()=>update({anchor:{...anchor,point},x:0,y:0})}><i/></button>)}
      </div>
      <p>{points[anchor.point]}. Перетащите рисунок, чтобы настроить отступ. Без этого слоя рисунок скроется.</p>
    </div>}
  </div>;
}
