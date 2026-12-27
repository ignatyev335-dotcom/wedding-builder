"use client";

import Image from "next/image";
import type { CoverCrop } from "@/features/constructor/lib/photo-composer";
import type { Invitation, Portrait, StudioPresentation as Presentation } from "../contract";
import { coverPortrait } from "../cover-frame";
import { Names } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import s from "./iris.module.css";

type Cover = Pick<Invitation, "couple" | "portrait" | "mobilePortrait"> & Pick<Presentation, "layout">;

export function PortraitWindow({portrait, mobilePortrait, card, after, layout}: Omit<Cover,"couple"> & {
  card?: boolean; after?: boolean;
}) {
  const {part}=designLayers(layout);
  if (!portrait) return after
    ? <Image unoptimized alt="" width={629} height={595} src="/invitations/orangerie/pavilion.webp" className={s.glasshouse}/>
    : <span className={s.empty}>
      <Image unoptimized alt="" width={629} height={595} src="/invitations/orangerie/pavilion.webp" className={s.greenhouse}/>
      <Image unoptimized alt="" width={492} height={314} src="/invitations/orangerie/brooch.webp" className={s.brooch}/>
    </span>;

  function picture(frame:Portrait) {
    return <Image alt={card?"":"Фото пары"} unoptimized width={1000} height={1100} loading={card?"lazy":"eager"}
      src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
  }
  const different=mobilePortrait && (mobilePortrait.url!==portrait.url || mobilePortrait.position!==portrait.position ||
    mobilePortrait.zoom!==portrait.zoom || mobilePortrait.fit!==portrait.fit);
  return <span className={s.portrait}>
    <span className={s.couple} {...(after?part("POST_WEDDING","picture"):part("HERO","strip"))}>
      {picture(portrait)}{different && picture(mobilePortrait)}
    </span>
    <Image unoptimized loading={card?"lazy":"eager"} alt="" width={1536} height={1536} className={s.lip} src="/invitations/iris/lip.webp"/>
  </span>;
}

export function CoverArt({couple, portrait, mobilePortrait, layout, card}: Cover & {card?:boolean}) {
  const {part,words,extras}=designLayers(layout,portrait?1:0);
  const Title=card?"span":"h1";
  return <>
    <PortraitWindow portrait={portrait} mobilePortrait={mobilePortrait} layout={layout} card={card}/>
    <span className={s.mast}>
      <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</span>
      <Title className={s.headline} {...part("HERO","names")}><Names s={s} couple={couple}/></Title>
    </span>
    {extras("HERO")}
  </>;
}

export function IrisCard({first,second,layout,photo,crop}: Pick<Presentation,"layout"> & {
  first:string;second:string;photo?:string|null;crop?:CoverCrop;
}) {
  const {root,sheet}=designLayers(layout,photo?1:0);
  const portrait=photo?coverPortrait("IRIS",photo,crop,true,!crop,false):undefined;
  return <span className={s.page+" "+s.card+" "+root} data-invitation-cover="iris">
    <span className={s.hero} {...sheet("HERO")}>
      <CoverArt card couple={[first,second]} portrait={portrait} layout={layout}/>
    </span>
  </span>;
}
