"use client";

import Image from "next/image";
import { cropFit, cropPosition, cropZoom, centeredCrop, type CoverCrop } from "@/features/constructor/lib/photo-composer";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./party.module.css";

function Picture({frame,card}:{frame:Portrait;card:boolean}) {
  return <Image alt={card?"":"Фото пары"} unoptimized width={512} height={512} loading="eager"
    src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
}

export function PartyCover({couple,photo,phone,layout,card=false}:{
  couple:[string,string];photo?:Portrait;phone?:Portrait;layout?:Layout;card?:boolean;
}) {
  const {part,words,extras}=designLayers(layout,photo ? 1 : 0);
  const label=words("HERO","label","");
  const Title=card?"span":"h1";
  return <>
    <span className={s.art} data-photo={!!photo}>
      {photo && <span className={s.frame} {...part("HERO","strip")}>
        <Picture frame={photo} card={card}/>
        {phone && phone!==photo && <Picture frame={phone} card={card}/>}
      </span>}
    </span>
    <Title className={s.headline} {...part("HERO","names")}><Names fluid s={s} couple={couple}/></Title>
    {label && <span className={s.label} {...part("HERO","label")}>{label}</span>}
    {extras("HERO")}
  </>;
}

export function PartyCard({layout,first,second,photo,crop=centeredCrop,colorPhotos}:{
  layout?:Layout;first:string;second:string;photo?:string|null;crop?:CoverCrop;colorPhotos?:boolean;
}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="party" data-color={colorPhotos || undefined} className={s.card+" "+root}>
    <span className={s.hero} {...sheet("HERO")}>
      <PartyCover card layout={layout} couple={[first,second]}
        photo={photo ? {url:photo,fit:cropFit(crop),position:cropPosition(crop),zoom:cropZoom(crop)} : undefined}/>
    </span>
  </span>;
}
