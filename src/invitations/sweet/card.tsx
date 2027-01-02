"use client";

import Image from "next/image";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import { sweetLayout } from "@/invitations/sweet/pack";
import s from "./sweet.module.css";

function Picture({frame,card}:{frame:Portrait;card:boolean}) {
  return <Image alt={card?"":"Фото пары"} unoptimized width={760} height={760} loading={card?"lazy":"eager"}
    src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
}

export function SatinCrop({children,device}:{children:React.ReactNode;device?:"mobile"|"desktop"}) {
  return <>
    <span className={s.satinCrop} data-device={device}><span className={s.upright}>{children}</span></span>
    <span className={s.ribbon} aria-hidden="true" data-device={device}/>
  </>;
}

export function CakeDecoration({device}:{device?:"mobile"|"desktop"}) {
  return <span className={s.cake} aria-hidden="true" data-cake-window={device}>
    <span className={s.window}/>
  </span>;
}

export function Cake({couple,photo,phone,layout=sweetLayout,card=false}:{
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
    {photo && <span className={s.portrait} {...part("HERO","strip")}>
      <SatinCrop>
        <Picture frame={photo} card={card}/>
        {variant && <Picture frame={phone} card={card}/>}
      </SatinCrop>
    </span>}
    <CakeDecoration/>
    {extras("HERO")}
  </>;
}

export function SweetCard({layout=sweetLayout,first,second,photo}:{layout?:Layout;first:string;second:string;photo?:string|null}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="sweet" className={s.card+" "+root}>
    <span className={s.hero} {...sheet("HERO")}>
      <Cake card layout={layout} couple={[first,second]} photo={photo ? {url:photo,fit:"cover",position:"center",zoom:1} : undefined}/>
    </span>
  </span>;
}
