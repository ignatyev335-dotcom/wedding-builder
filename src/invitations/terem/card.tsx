"use client";

import Image from "next/image";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./terem.module.css";

function PortraitPhoto({photo,card}:{photo:Portrait;card:boolean}) {
  const demo = photo.url === "/invitations/terem/couple.webp";
  const position = demo ? "50% 0%" : photo.position;
  return <Image alt={card?"":"Портрет пары"} unoptimized width={860} height={1120} loading={card?"lazy":"eager"}
    src={photo.url} style={{objectFit:photo.fit,objectPosition:position,transformOrigin:position,
      transform:"scale("+(demo?1.24:photo.zoom)+")"}}/>;
}

export function CarvedWindow({couple,photo,phone,layout,card=false}:{
  couple:[string,string];photo?:Portrait;phone?:Portrait;layout?:Layout;card?:boolean;
}) {
  const {part,extras}=designLayers(layout,photo ? 1 : 0);
  const Title=card?"span":"h1";
  const variant=photo && phone && (phone.url!==photo.url || phone.position!==photo.position || phone.zoom!==photo.zoom || phone.fit!==photo.fit);
  return <>
    <span className={s.stage} data-empty={!photo || undefined}>
      <span className={s.window} {...part("HERO","strip")}>
        {photo && <span className={s.picture}>
          <PortraitPhoto photo={photo} card={card}/>
          {variant && <PortraitPhoto photo={phone} card={card}/>}
        </span>}
      </span>
      <Title className={s.sign} {...part("HERO","names")}><Names fluid s={s} couple={couple}/></Title>
    </span>
    <span className={s.rail} aria-hidden="true"/>
    {extras("HERO")}
  </>;
}

export function TeremCard({layout,first,second,photo}:{layout?:Layout;first:string;second:string;photo?:string|null}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="terem" className={s.card+" "+root}>
    <span className={s.cover} {...sheet("HERO")}>
      <CarvedWindow card layout={layout} couple={[first,second]} photo={photo ? {url:photo,fit:"cover",position:"center",zoom:1} : undefined}/>
    </span>
  </span>;
}
