"use client";

import Image from "next/image";
import { cropFit, cropPosition, cropZoom, centeredCrop, type CoverCrop } from "@/features/constructor/lib/photo-composer";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./hydrangea.module.css";

function Photo({frame,card}:{frame:Portrait;card:boolean}) {
  return <Image alt={card?"":"Фото пары"} unoptimized width={1536} height={1024} loading="eager"
    src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
}

export function HydrangeaCover({couple,photo,phone=photo,layout,card=false}:{
  couple:[string,string];photo?:Portrait;phone?:Portrait;layout?:Layout;card?:boolean;
}) {
  const {part,words,extras}=designLayers(layout,photo ? 1 : 0);
  const label=words("HERO","label","");
  const Title=card?"span":"h1";
  const initial=(name:string)=>Array.from(name.trim())[0]?.toLocaleUpperCase("ru");
  return <>
    <span className={s.scene} data-portrait={!!photo}>
      {photo && <span className={s.frame} {...part("HERO","strip")}>
        <Photo frame={photo} card={card}/>
        {phone && phone!==photo && <Photo frame={phone} card={card}/>}
      </span>}
      <span className={s.seal} aria-hidden="true"><span>{initial(couple[1])}</span><span>{initial(couple[0])}</span></span>
      <span className={s.intro}>
        <Title className={s.headline} {...part("HERO","names")}><Names s={s} couple={couple}/></Title>
        {label && <span className={s.label} {...part("HERO","label")}>{label}</span>}
      </span>
    </span>
    {extras("HERO")}
  </>;
}

export function HydrangeaCard({layout,first,second,photo,crop=centeredCrop}:{
  layout?:Layout;first:string;second:string;photo?:string|null;crop?:CoverCrop;
}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="hydrangea" className={s.card+" "+root}>
    <span className={s.hero} {...sheet("HERO")}>
      <HydrangeaCover card layout={layout} couple={[first,second]}
        photo={photo ? {url:photo,fit:cropFit(crop),position:cropPosition(crop),zoom:cropZoom(crop)} : undefined}/>
    </span>
  </span>;
}
