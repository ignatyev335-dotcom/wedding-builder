"use client";

import Image from "next/image";
import type {CSSProperties} from "react";
import type {CoverCrop} from "@/features/constructor/lib/photo-composer";
import {coverPortrait} from "../cover-frame";
import type {Portrait} from "../contract";
import {Names} from "../interactive-scenes";
import type {Layout} from "../kadr/layout";
import {designLayers} from "../layout-layers";
import "./fonts.css";
import s from "./card.module.css";

function Disc({photo,mobile}:{photo:Portrait;mobile?:boolean}){
  return <span className={s.disc} data-mobile={mobile}>
    <Image unoptimized loading="eager" width={880} height={880} src={photo.url} alt="Фотография пары"
      style={{objectPosition:photo.position,objectFit:photo.fit,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>
  </span>;
}

type SkyProps={couple:[string,string];photo?:Portrait;mobile?:Portrait;layout?:Layout;sample?:boolean;editing?:boolean;next?:string};
export function Moonrise({couple,photo,mobile,layout,sample,editing,next}:SkyProps){
  const {part,words}=designLayers(layout,photo?1:0);
  const Title=sample?"span":"h1";
  const length=Math.max(1,...couple.map(n=>Array.from(n).length));
  return <span className={s.scene} data-picture={!!photo} data-still={sample||editing||undefined}>
    {!sample&&!editing&&<span className={s.stars} aria-hidden="true">
      {Array.from({length:42},(_,i)=><i key={i} style={{
        left:(i*37+17)%99+"%",top:(i*61+8)%98+"%",animationDelay:-(i%11)*.72+"s",
        animationDuration:2.1+(i%6)*.62+"s"
      }}/>)}
      <b/>
    </span>}
    {photo&&<span className={s.portrait}>
      <span className={s.frame} {...part("HERO","strip")}>
        <Disc photo={photo}/>{mobile&&<Disc photo={mobile} mobile/>}
      </span>
    </span>}
    <span className={s.caption}>
      <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Свадебное приглашение")}</span>
      <Title className={s.title} style={{"--letters":length} as CSSProperties}>
        <Names s={s} couple={couple} layer={part("HERO","names")}/>
      </Title>
    </span>
    {!sample&&next&&<a href={"#"+next} className={s.open} onClick={event=>{
      event.preventDefault();
      if(!editing)document.getElementById(next)?.scrollIntoView({
        block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"
      });
    }}>Открыть приглашение<span aria-hidden="true"><svg width="20" height="20" stroke="currentColor" fill="none" strokeWidth="1.2" viewBox="0 0 24 24"><path d="M12 3v17m-7-7 7 7 7-7"/></svg></span></a>}
  </span>;
}

type CardProps={first:string;second:string;photos?:(string|null|undefined)[];crops?:CoverCrop[];layout?:Layout};
export function LunaCard({first,second,photos=[],crops,layout}:CardProps){
  const i=photos.findIndex(Boolean);
  const photo=photos[i]?coverPortrait("LUNA",photos[i],crops?.[i],true,false,false):undefined;
  const {root,sheet,extras}=designLayers(layout,photo?1:0);
  return <span data-invitation-cover="luna" className={s.theme+" "+s.card+" "+root}>
    <span className={s.canvas} {...sheet("HERO")}>
      <Moonrise couple={[first,second]} photo={photo} layout={layout} sample/>
      {extras("HERO")}
    </span>
  </span>;
}
