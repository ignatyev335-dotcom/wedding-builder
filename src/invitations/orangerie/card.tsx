import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./card.module.css";

export function OrangerieCard({layout,first,second,photo,wide}:{
  layout?:Layout;first:string;second:string;photo?:string|null;wide?:boolean;
}) {
  const {root,part,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  const strip=part("HERO","strip");
  const names=part("HERO","names");
  const size=Math.min(1,9/Math.max(first.length,second.length,1));
  return <span data-invitation-cover="orangerie" className={s.card+" "+root} {...sheet("HERO")} data-wide={wide||undefined}>
    <span className={s.portrait} {...strip} style={{...strip.style,backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}/>
    <span className={s.glass}/>
    <span className={s.names} {...names}><span style={{fontSize:size+"em"}}>
      {first && <span>{first}</span>}{first && second && <i>и</i>}{second && <span>{second}</span>}
    </span></span>
    {extras("HERO")}
  </span>;
}
