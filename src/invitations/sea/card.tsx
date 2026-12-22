import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./card.module.css";

export function SeaCard({layout,first,second,photo,wide=false}:{
  layout?:Layout;first:string;second:string;photo?:string|null;wide?:boolean;
}) {
  const {root,part,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  const strip=part("HERO","strip");
  const names=part("HERO","names");
  const size=Math.min(15,122/Math.max(1,first.length+second.length+2));
  return <span data-invitation-cover="sea" className={s.card+" "+root} {...sheet("HERO")} data-wide={wide||undefined}>
    <span className={s.portrait} {...strip} style={{...strip.style,backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}/>
    <span className={s.sail}/>
    <span className={s.names} {...names} style={{...names.style,fontSize:size+"cqi"}}>{first} и {second}</span>
    {extras("HERO")}
  </span>;
}
