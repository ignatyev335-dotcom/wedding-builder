import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./svet.module.css";

export function SvetCard({layout,first,second,photo}:{layout?:Layout;first:string;second:string;photo?:string|null}) {
  const {root,part,sheet,extras,words}=designLayers(layout,photo ? 1 : 0);
  const strip=part("HERO","strip");
  const names=part("HERO","names");
  const scale = Math.min(1, 8 / Math.max(1, first.length, second.length));
  return <span className={s.card+" "+root} {...sheet("HERO")} data-invitation-cover="svet" data-photo={photo ? true : undefined}>
    {photo && <span className={s.thumb} {...strip} style={{...strip.style,backgroundImage:"url("+JSON.stringify(photo)+")"}}/>}
    <span className={s.cardCopy}>
      <span {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</span>
      <span {...names} style={{...names.style,fontSize:scale+"em"}}>{first}{first && second && <i>и</i>}{second}</span>
    </span>
    {extras("HERO")}
  </span>;
}
