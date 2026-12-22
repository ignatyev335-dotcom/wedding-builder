"use client";

import Image from "next/image";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import { vinylLayout } from "@/invitations/vinyl/pack";
import s from "./vinyl.module.css";

function Picture({frame,card}:{frame:Portrait;card:boolean}) {
  return <Image alt={card?"":"Фото пары"} unoptimized width={1080} height={1080} loading={card?"lazy":"eager"}
    src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
}

export function Sleeve({couple,photo,phone,layout=vinylLayout,card=false}:{
  couple:[string,string];photo?:Portrait;phone?:Portrait;layout?:Layout;card?:boolean;
}) {
  const {part,words,extras}=designLayers(layout,photo ? 1 : 0);
  const Title=card?"span":"h1";
  const variant=photo && phone && (phone.url!==photo.url || phone.position!==photo.position || phone.zoom!==photo.zoom || phone.fit!==photo.fit);
  return <>
    <span className={s.intro}>
      <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</span>
      <Title className={s.headline} {...part("HERO","names")}><Names s={s} couple={couple}/></Title>
    </span>
    <span className={s.sleeve} data-picture={!!photo}>
      <span className={s.lp} aria-hidden="true"/>
      {photo && <span className={s.jacket} {...part("HERO","strip")}>
        <Picture frame={photo} card={card}/>
        {variant && <Picture frame={phone} card={card}/>}
      </span>}
    </span>
    {extras("HERO")}
  </>;
}

export function VinylCard({layout=vinylLayout,first,second,photo}:{layout?:Layout;first:string;second:string;photo?:string|null}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="vinyl" className={s.card+" "+root}>
    <span className={s.hero} {...sheet("HERO")}>
      <Sleeve card layout={layout} couple={[first,second]} photo={photo ? {url:photo,fit:"cover",position:"center",zoom:1} : undefined}/>
    </span>
  </span>;
}
