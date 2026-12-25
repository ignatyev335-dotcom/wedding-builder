"use client";

import Image from "next/image";
import { cropFit, cropPosition, cropZoom, centeredCrop, type CoverCrop } from "@/features/constructor/lib/photo-composer";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./lilac.module.css";

function Photo({frame,card}:{frame:Portrait;card:boolean}) {
  return <Image alt={card?"":"Фото пары"} unoptimized width={1024} height={1536} loading="eager"
    src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
}

export function LilacCover({couple,photo,phone=photo,layout,card=false}:{
  couple:[string,string];photo?:Portrait;phone?:Portrait;layout?:Layout;card?:boolean;
}) {
  const {part,words,extras}=designLayers(layout,photo ? 1 : 0);
  const label=words("HERO","label","");
  const Title=card?"span":"h1";
  return <>
    <span className={s.scene} data-portrait={!!photo}>
      {photo && <span className={s.frame} {...part("HERO","strip")}>
        <Photo frame={photo} card={card}/>
        {phone && phone!==photo && <Photo frame={phone} card={card}/>}
      </span>}
      <span data-lilac-veil="" className={s.veil} aria-hidden="true"/>
      <span className={s.intro}>
        <Title className={s.headline} {...part("HERO","names")}><Names s={s} couple={couple} fluid/></Title>
        {label && <span className={s.label} {...part("HERO","label")}>{label}</span>}
      </span>
    </span>
    {extras("HERO")}
  </>;
}

export function LilacCard({layout,first,second,photo,crop=centeredCrop}:{
  layout?:Layout;first:string;second:string;photo?:string|null;crop?:CoverCrop;
}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="lilac" className={s.card+" "+root}>
    <span className={s.hero} {...sheet("HERO")}>
      <LilacCover card layout={layout} couple={[first,second]}
        photo={photo ? {url:photo,fit:cropFit(crop),position:cropPosition(crop),zoom:cropZoom(crop)} : undefined}/>
    </span>
  </span>;
}
