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

// The crescent follows the movable portrait, never the crop inside it.
function Moonlight(){
  return <svg className={s.orbit} aria-hidden="true" viewBox="0 0 400 400" fill="none">
    <g stroke="currentColor">
      <circle cx="200" cy="200" r="177" strokeOpacity=".47" strokeWidth=".85"/>
      <path d="M37 121A181 181 0 0 1 284 40M374 247A181 181 0 0 1 161 377" strokeDasharray="1 6" strokeLinecap="round" strokeWidth="2"/>
      <path d="M16 215A185 185 0 0 1 66 73M318 56A186 186 0 0 1 376 260" strokeOpacity=".65"/>
    </g>
    <g fill="currentColor">
      <path d="M346 51Q347 85 372 85Q348 87 346 118Q344 88 320 85Q344 84 346 51ZM45 265Q47 289 66 291Q46 292 45 317Q43 294 24 291Q43 289 45 265Z"/>
      <circle cx="24" cy="151" r="4"/><circle cx="323" cy="61" r="3"/>
      <circle cx="372" cy="113" r="2"/><circle cx="41" cy="248" r="2"/>
      <circle cx="131" cy="364" r="3"/><circle cx="376" cy="260" r="4"/>
    </g>
  </svg>;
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
        <Moonlight/>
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
