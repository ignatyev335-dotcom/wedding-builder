"use client";

import Image from "next/image";
import type { HTMLAttributes } from "react";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./riviera.module.css";

export function ResortNames({couple,layer}:{couple:[string,string];layer?:HTMLAttributes<HTMLSpanElement>}) {
  // Before the font is measured, keep long names inside the arch even on slow connections.
  const length=Math.max(1,...couple.map(name=>name.length));
  const fontSize=`min(var(--signature),${138/length}cqw)`;
  return <Names fluid s={s} couple={couple} layer={{...layer,style:{...layer?.style,fontSize}}}/>;
}

function Photo({frame,card}:{frame:Portrait;card:boolean}) {
  return <Image alt={card?"":"Фото пары"} unoptimized width={760} height={900} loading={card?"lazy":"eager"}
    src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
}

export function Resort({couple,photo,phone,layout,card=false}:{
  couple:[string,string];photo?:Portrait;phone?:Portrait;layout?:Layout;card?:boolean;
}) {
  const {part,words,extras}=designLayers(layout,photo ? 1 : 0);
  const Title=card?"span":"h1";
  const variant=photo && phone && (phone.url!==photo.url || phone.position!==photo.position || phone.zoom!==photo.zoom || phone.fit!==photo.fit);
  return <>
    <span className={s.intro}>
      <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</span>
      <Title className={s.headline} {...part("HERO","names")}><ResortNames couple={couple}/></Title>
    </span>
    {photo && <span className={s.portico}>
      <span className={s.window} {...part("HERO","strip")}>
        <Photo frame={photo} card={card}/>
        {variant && <Photo frame={phone} card={card}/>}
      </span>
    </span>}
    {extras("HERO")}
  </>;
}

export function RivieraCard({layout,first,second,photo}:{layout?:Layout;first:string;second:string;photo?:string|null}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="riviera" className={s.card+" "+root}>
    <span className={s.hero} {...sheet("HERO")}>
      <Resort card layout={layout} couple={[first,second]} photo={photo ? {url:photo,fit:"cover",position:"center",zoom:1} : undefined}/>
    </span>
  </span>;
}
