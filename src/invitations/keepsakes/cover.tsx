"use client";

import Image from "next/image";
import type { Portrait } from "../contract";
import { coverPortrait } from "../cover-frame";
import type { CoverCrop } from "@/features/constructor/lib/photo-composer";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import { Art, Stars, type Artwork } from "./art";
import s from "./keepsakes.module.css";

type Cover = {
  theme:Artwork;
  couple:[string,string];
  photo?:Portrait;
  phone?:Portrait;
  layout?:Layout;
  card?:boolean;
};

function RiverEdge() {
  return <svg className={s.arc} aria-hidden="true" viewBox="0 0 400 55" preserveAspectRatio="none">
    <path fill="currentColor" d="M0 25 Q110 -6 216 27T400 24V55H0Z"/>
    <path stroke="#eabd78" strokeWidth="1.5" d="M0 21 Q110 -10 216 23T400 20" fill="none"/>
  </svg>;
}

export function KeepsakeEdge({theme,desktop}:{theme:Artwork;desktop:boolean}) {
  if(theme==="record") return <span aria-hidden="true" className={s.heartEdge}/>;
  return desktop?<span aria-hidden="true" className={s.shade}/>:<RiverEdge/>;
}

export function CoverArt({theme,couple,photo,phone,layout,card=false}:Cover) {
  const {part,words,extras}=designLayers(layout,photo ? 1 : 0);
  const Title=card?"span":"h1";
  const label=words("HERO","label","Приглашение на свадьбу");
  const names=<Title className={s.headline} {...part("HERO","names")}><Names s={s} couple={couple}/></Title>;
  function picture(frame:Portrait) {
    return <Image alt={card?"":"Фото пары"} unoptimized width={1080} height={1080} loading={card?"lazy":"eager"}
      src={frame.url} style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>;
  }
  const different=photo && phone && (phone.url!==photo.url || phone.position!==photo.position || phone.zoom!==photo.zoom || phone.fit!==photo.fit);
  const image=photo && <span className={s.couple} {...part("HERO","strip")}>
    {picture(photo)}{different && picture(phone)}
  </span>;
  return <>{theme==="record" ? <>
    <span className={s.intro}><span className={s.lines} {...part("HERO","label")}>{label}</span>{names}</span>
    <span className={s.spin}>
      <span className={s.album}>
        <Art eager={!card} src={photo?"record/portrait":"record/lacquer"} className={s.sheet}/>
        {photo?<span className={s.cutout}>{image}</span>:
          <span className={s.label+" "+s.foil}><Art src="record/bands" eager={!card}/></span>}
      </span>
      <Art src="record/arm" className={s.needle} eager={!card}/>
    </span>
  </> : <>
    {photo && <span className={s.land}>{image}<RiverEdge/><span className={s.shade} aria-hidden="true"/></span>}
    <span className={s.title}><Stars s={s}/><span className={s.mini} {...part("HERO","label")}>{label}</span>{names}</span>
  </>}{extras("HERO")}</>;
}

export function KeepsakeCard({theme,layout,first,second,photo,crop,compact=true}:{
  theme:Artwork;layout?:Layout;first:string;second:string;photo?:string|null;crop?:CoverCrop;compact?:boolean;
}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  const frame=photo?coverPortrait(theme==="record"?"RECORD":"VOLGA",photo,crop,true,!crop,false):undefined;
  return <span data-invitation-cover={theme} className={s.page+" "+s[theme]+" "+(compact?s.card:"")+" "+root}>
    <span className={s.hero+(photo?"":" "+s.empty)} {...sheet("HERO")}>
      <CoverArt card={compact} theme={theme} layout={layout} couple={[first,second]} photo={frame}/>
    </span>
  </span>;
}
