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
    <Image unoptimized loading="eager" width={600} height={750} src={photo.url} alt="Фотография пары"
      style={{objectPosition:photo.position,objectFit:photo.fit,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>
  </span>;
}

export function Branch() {
  return <svg viewBox="0 0 124 48" aria-hidden="true" fill="currentColor">
    <g stroke="currentColor" fill="none" strokeWidth="1.25" strokeLinecap="round">
      <path d="M7 39Q27 29 44 31T99 17M37 31Q56 25 61 14M65 30Q92 34 106 26M30 31Q29 23 22 17"/>
    </g>
    <path d="M41 30Q42 7 67 5Q57 11 54 18T41 30M29 27Q11 25 5 9Q22 12 29 27M76 25Q77 12 95 4Q93 16 76 25M93 20Q105 6 120 13Q106 22 93 20M96 30Q106 21 121 26Q108 34 96 30M68 31Q85 31 94 43Q77 43 68 31M44 32Q39 42 17 43Q29 33 44 32"/>
    <ellipse cx="57" cy="37" rx="8" ry="5.6" transform="rotate(24 57 37)"/>
    <ellipse cx="69" cy="18" rx="5.5" ry="8" transform="rotate(21 69 18)"/>
  </svg>;
}

type Top = {couple:[string,string]; photo?:Portrait; mobile?:Portrait; layout?:Layout; sample?:boolean};

// The collection, editor and guest all use the same setting. The live names sit on the
// unprinted well of the porcelain. The print moves independently of its crop.
export function Setting({couple,photo,mobile,layout,sample}:Top) {
  const {part,words} = designLayers(layout,photo ? 1 : 0);
  const Title = sample ? "span" : "h1";
  return <span className={s.scene} data-picture={!!photo}>
    <span className={s.plate}>
      {photo && <span className={s.print}>
        <span {...part("HERO","strip")}>
          <Print photo={photo}/>
          {mobile && <Print photo={mobile} mobile/>}
        </span>
      </span>}
      <span className={s.china}>
        {!photo && <span className={s.branch}><Branch/></span>}
        <span {...part("HERO","label")} className={s.label}>{words("HERO","label","Мы женимся")}</span>
        <Title className={s.title}><Names s={s} couple={couple} layer={part("HERO","names")}/></Title>
      </span>
    </span>
    <span className={s.light} aria-hidden="true"/>
  </span>;
}

type Props = {
  first:string;second:string;
  photos?:(string|null|undefined)[];
  crops?:CoverCrop[];
  layout?:Layout;
};
export function TableCard({first,second,photos=[],crops,layout}:Props) {
  const i=photos.findIndex(Boolean);
  const src=photos[i];
  const photo=src ? coverPortrait("TABLE",src,crops?.[i],true,false,false) : undefined;
  const {root,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="table" className={s.card+" "+root}>
    <span className={s.canvas} {...sheet("HERO")}>
      <Setting couple={[first,second]} photo={photo} layout={layout} sample/>
      {extras("HERO")}
    </span>
  </span>;
}
