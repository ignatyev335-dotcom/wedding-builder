"use client";

import Image from "next/image";
import type { CoverCrop } from "@/features/constructor/lib/photo-composer";
import { coverPortrait } from "../cover-frame";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import "./fonts.css";
import s from "./card.module.css";

function Print({ photo, mobile }: {photo:Portrait; mobile?:boolean}) {
  return <span className={s.photo} data-mobile={mobile}>
    <Image unoptimized loading="eager" width={800} height={1000} src={photo.url} alt="Фотография пары"
      style={{objectPosition:photo.position,objectFit:photo.fit,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>
  </span>;
}

type Top = {couple:[string,string];photo?:Portrait;mobile?:Portrait;layout?:Layout;sample?:boolean;editing?:boolean};

export function Summer({couple,photo,mobile,layout,sample,editing}:Top) {
  const {part,words}=designLayers(layout,photo ? 1 : 0);
  const Title=sample ? "span" : "h1";
  // Bound long names before fonts and the exact client-side measurement are ready.
  const length=Math.max(1,...couple.map(name=>Array.from(name).length));
  return <span className={s.scene} data-picture={!!photo} data-still={sample || editing || undefined}>
    <span className={s.caption}>
      <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Мы женимся!")}</span>
      <Title className={s.title} style={{"--letters":length} as React.CSSProperties}><Names s={s} couple={couple} layer={part("HERO","names")}/></Title>
    </span>
    {photo ? <span className={s.frame}>
      <span className={s.paper} {...part("HERO","strip")}>
        <Print photo={photo}/>{mobile && <Print photo={mobile} mobile/>}
        <span className={s.flower} aria-hidden="true"/>
      </span>
    </span> : <span className={s.posy} aria-hidden="true"/>}
    <svg className={s.heart} viewBox="0 0 94 98" fill="none" stroke="currentColor"
      strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" aria-hidden="true">
      <path d="M56 83C38 57-3 28 11 15c12-12 30 14 35 25C55 8 77 2 82 18c6 19-28 72-31 70"/>
    </svg>
    <svg className={s.sparks} viewBox="0 0 77 80" stroke="currentColor" fill="none" strokeLinecap="round"
      strokeWidth="4" aria-hidden="true"><path d="m35 7 11 25M8 28l29 14M8 61l24-2"/></svg>
  </span>;
}

type Props = {first:string;second:string;photos?:(string|null|undefined)[];crops?:CoverCrop[];layout?:Layout};
export function BloomCard({first,second,photos=[],crops,layout}:Props) {
  const i=photos.findIndex(Boolean);
  const photo=photos[i] ? coverPortrait("BLOOM",photos[i],crops?.[i],true,false,false) : undefined;
  const {root,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="bloom" className={s.theme+" "+s.card+" "+root}>
    <span className={s.canvas} {...sheet("HERO")}>
      <Summer couple={[first,second]} photo={photo} layout={layout} sample/>
      {extras("HERO")}
    </span>
  </span>;
}
