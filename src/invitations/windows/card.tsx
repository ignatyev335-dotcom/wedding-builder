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

type Top = {couple:[string,string]; photo?:Portrait; mobile?:Portrait; layout?:Layout; sample?:boolean};

// The balcony and the portrait have the same aperture in all three views.
export function Setting({couple,photo,mobile,layout,sample}:Top) {
  const {part,words}=designLayers(layout,photo ? 1 : 0);
  const Title=sample ? "span" : "h1";
  return <span className={s.scene} data-picture={!!photo}>
    <span className={s.garden} aria-hidden="true"/>
    <span className={s.sky}>
      <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Мы женимся")}</span>
      <Title className={s.title}><Names s={s} couple={couple} layer={part("HERO","names")}/></Title>
      <span className={s.stars} aria-hidden="true"><i/><i/><i/><i/></span>
    </span>
    {photo && <span className={s.house}>
      <span className={s.arch}>
        <span {...part("HERO","strip")}>
          <Print photo={photo}/>
          {mobile && <Print photo={mobile} mobile/>}
        </span>
      </span>
    </span>}
  </span>;
}

type Props = {
  first:string;second:string;
  photos?:(string|null|undefined)[];
  crops?:CoverCrop[];
  layout?:Layout;
};
export function WindowsCard({first,second,photos=[],crops,layout}:Props) {
  const i=photos.findIndex(Boolean);
  const src=photos[i];
  const photo=src ? coverPortrait("WINDOWS",src,crops?.[i],true,false,false) : undefined;
  const {root,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="windows" className={s.card+" "+root}>
    <span className={s.canvas} {...sheet("HERO")}>
      <Setting couple={[first,second]} photo={photo} layout={layout} sample/>
      {extras("HERO")}
    </span>
  </span>;
}
