"use client";

import Image from "next/image";
import { cropFit, cropPosition, cropZoom, centeredCrop, type CoverCrop } from "@/features/constructor/lib/photo-composer";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./blue.module.css";

const sample="/invitations/blue/couple.webp";

function Photo({frame,card}:{frame:Portrait;card:boolean}) {
  return <Image alt={card?"":"Фото пары"} unoptimized width={1536} height={1024} loading={card?"lazy":"eager"}
    src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
}

export function BlueCover({couple,photo,phone=photo,layout,card=false,onPhoto,onPhone}:{
  couple:[string,string];photo?:Portrait;phone?:Portrait;layout?:Layout;card?:boolean;onPhoto?:boolean;onPhone?:boolean;
}) {
  const {part,words,extras}=designLayers(layout,photo ? 1 : 0);
  const label=words("HERO","label","");
  const Title=card?"span":"h1";
  // Only the catalogue portrait has a separate, art-directed vertical shot.
  const mobile=phone?.url===sample ? {...phone,url:"/invitations/blue/phone.webp"} : phone;
  return <>
    <span className={s.scene} data-wide={photo ? photo.url===sample || onPhoto ? "over":"apart":"river"}
      data-narrow={phone ? phone.url===sample || onPhone ? "over":"apart":"river"}>
      {photo && <span className={s.frame} {...part("HERO","strip")}>
        <Photo frame={photo} card={card}/>
        {mobile && <Photo frame={mobile} card={card}/>}
      </span>}
      <span className={s.intro}>
        <Title className={s.headline} {...part("HERO","names")}><Names s={s} couple={couple}/></Title>
        {label && <span className={s.label} {...part("HERO","label")}>{label}</span>}
      </span>
    </span>
    {extras("HERO")}
  </>;
}

export function BlueCard({layout,first,second,photo,crop=centeredCrop}:{
  layout?:Layout;first:string;second:string;photo?:string|null;crop?:CoverCrop;
}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="blue" className={s.card+" "+root}>
    <span className={s.hero} {...sheet("HERO")}>
      <BlueCover card layout={layout} couple={[first,second]} onPhone={crop.onPhoto} onPhoto={crop.onPhoto}
        photo={photo ? {url:photo,fit:cropFit(crop),position:cropPosition(crop),zoom:cropZoom(crop)} : undefined}/>
    </span>
  </span>;
}
