import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./card.module.css";

export function FlashCard({layout,first,second,photo,colorPhotos}:{layout?:Layout;first:string;second:string;photo?:string|null;colorPhotos?:boolean}) {
  const {root,part,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  const strip=part("HERO","strip");
  const names=part("HERO","names");
  const size=Math.min(1,8/Math.max(1,first.length,second.length));
  return <span data-invitation-cover="flash" className={s.card+" "+root} {...sheet("HERO")}>
    <span className={s.photo} {...strip} style={{...strip.style,filter:colorPhotos?"none":undefined,backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}/>
    <span className={s.lip}/>
    <span className={s.names} {...names}><span style={{fontSize:size+"em"}}>
      {first && <span>{first}</span>}{first && second && <i>и</i>}{second && <span>{second}</span>}
    </span></span>
    {extras("HERO")}
  </span>;
}
