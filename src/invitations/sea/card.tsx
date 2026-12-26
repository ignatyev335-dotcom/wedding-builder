import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./card.module.css";

export function SeaCard({layout,first,second,photo,wide=false,pier=true}:{
  layout?:Layout;first:string;second:string;photo?:string|null;wide?:boolean;pier?:boolean;
}) {
  const {root,part,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  const strip=part("HERO","strip");
  const names=part("HERO","names");
  if(pier){
    const scale=Math.min(14,123/Math.max(1,first.length,second.length));
    return <span data-invitation-cover="sea" data-pier="" className={s.card+" "+s.pier+" "+root} {...sheet("HERO")} data-wide={wide||undefined}>
      <span className={s.portrait} {...strip} style={{...strip.style,backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}/>
      <span className={s.sail}/>
      <span className={s.names} {...names} style={{...names.style,fontSize:scale+"cqi"}}>
        {first&&<span>{first}</span>}{first&&second&&<i>и</i>}{second&&<span>{second}</span>}
      </span>
      {extras("HERO")}
    </span>;
  }
  const size=Math.min(15,122/Math.max(1,first.length+second.length+2));
  return <span data-invitation-cover="sea" className={s.card+" "+root} {...sheet("HERO")} data-wide={wide||undefined}>
    <span className={s.portrait} {...strip} style={{...strip.style,backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}/>
    <span className={s.sail}/>
    <span className={s.names} {...names} style={{...names.style,fontSize:size+"cqi"}}>{first} и {second}</span>
    {extras("HERO")}
  </span>;
}
