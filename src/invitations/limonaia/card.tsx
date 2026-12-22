import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./card.module.css";

export function LemonEdge({desktop=false}:{desktop?:boolean}) {
  return <span data-lemon-edge="" data-wide={desktop||undefined} aria-hidden="true" className={s.edge}/>;
}

export function LemonCard({layout,first,second,photo}:{layout?:Layout;first:string;second:string;photo?:string|null}) {
  const {root,part,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  const strip=part("HERO","strip");
  const names=part("HERO","names");
  const size=Math.min(11,104/Math.max(1,first.length,second.length));
  return <span className={s.card+" "+root} {...sheet("HERO")} data-invitation-cover="limonaia">
    <span className={s.picture} {...strip} style={{...strip.style,backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}><LemonEdge/></span>
    <span className={s.names} {...names} style={{...names.style,fontSize:size+"cqmin"}}>
      <span>{first}</span>{first && second && <i>и</i>}<span>{second}</span>
    </span>
    {extras("HERO")}
  </span>;
}
