import { Fragment, type ReactNode } from "react";
import { AnchoredDecal } from "./kadr/anchored-decal";
import { isTimelineRow, rowValue, backgroundProps, layerProps, variant, textSlots, stickerSlots, type Block, type Layout, type Layer } from "./kadr/layout";
import "./kadr/kadr-fonts.module.css";
import s from "./layout-layers.module.css";

// Use the original elements, including the calendar, rather than replacing the design with a generic poster.
export function designLayers(layout?:Layout, count=1) {
  const part = (block:Block, id:Layer, index=0) => {
    const p = layerProps(layout,count,id,block,index);
    for(const device of ["phone","desktop"] as const) {
      const entry=layout?.[variant(device==="desktop",count,block)]?.[id];
      const t=isTimelineRow(block,id) ? rowValue(entry,index) : entry;
      if(!t) continue;
      const scale=(t.size??100)/100;
      Object.assign(p.style,{["--"+device+"-scale"]:scale*(t.stretchX??100)/(t.flipX?-100:100)+" "+scale*(t.stretchY??100)/(t.flipY?-100:100)});
    }
    return p;
  };
  function words(block:Block, id:Layer, fallback:ReactNode, keep=false) {
    if (keep || !layout) return fallback;
    const value=(wide:boolean)=>layout[variant(wide,count,block)]?.[id]?.text?.trim() || fallback;
    const a=value(false), b=value(true);
    return a===b ? a : <><span className={s.narrow}>{a}</span><span className={s.wide}>{b}</span></>;
  }
  function extras(block:Block) {
    if (!layout) return null;
    const phone=layout[variant(false,count,block)], desktop=layout[variant(true,count,block)];
    if (!phone && !desktop) return null;
    return <Fragment key={"extras-"+block}>
      {textSlots.map(id=>(phone?.[id]?.text?.trim() || desktop?.[id]?.text?.trim()) &&
        <span key={id} className={s.free} {...part(block,id)}>{words(block,id,"")}</span>)}
      {stickerSlots.map(id=>{
        const a=phone?.[id], b=desktop?.[id];
        if (!a?.art && !b?.art) return null;
        const props = {className:s.decal,...part(block,id)};
        return a?.anchor || b?.anchor
          ? <AnchoredDecal key={id} phone={a?.anchor} desktop={b?.anchor} {...props}/>
          : <span key={id} aria-hidden="true" {...props}/>;
      })}
    </Fragment>;
  }
  const sheet=(block:Block)=>backgroundProps(layout,block,count);
  return {part,words,extras,sheet,root:layout ? s.root : ""};
}
