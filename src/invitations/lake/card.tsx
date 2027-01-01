"use client";

import Image from "next/image";
import { useState, type MouseEvent } from "react";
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

// The reflection travels with its bird. The rippled alpha textures are precomputed
// so even an older phone only has to composite the two moving layers.
function Swan({side}:{side:"left"|"right"}) {
  return <span className={s.bird} data-swan={side}>
    <span className={s.body}/><span className={s.reflection}/>
    <span className={s.wake}><i/><i/></span>
  </span>;
}

type Top = {couple:[string,string];photo?:Portrait;mobile?:Portrait;layout?:Layout;sample?:boolean;editing?:boolean};
type Ripple = { x:number; y:number; id:number };

export function Setting({couple,photo,mobile,layout,sample,editing}:Top) {
  const {part,words}=designLayers(layout,photo ? 1 : 0);
  const print=photo && <><Print photo={photo}/>{mobile && <Print photo={mobile} mobile/>}</>;
  const Title=sample ? "span" : "h1";
  const [ripple,place]=useState<Ripple>();
  const live=!sample&&!editing;
  function touch(event:MouseEvent<HTMLButtonElement>){
    const area=event.currentTarget.getBoundingClientRect();
    const x=event.detail ? (event.clientX-area.left)/area.width : .5;
    const y=event.detail ? (event.clientY-area.top)/area.height : .55;
    place(prev=>({x:100*x,y:100*y,id:(prev?.id??0)+1}));
  }
  return <span className={s.scene} data-picture={!!photo} data-still={!live || undefined} data-together={!!ripple || !live}>
    <span className={s.world}>
      <span className={s.pool} aria-hidden="true"/>
      {!photo ? <span className={s.sky} aria-hidden="true"/> : <span className={s.portrait}>
        <span {...part("HERO","strip")}>
          <span className={s.image}>{print}</span>
          <span className={s.echo} aria-hidden="true">{print}</span>
        </span>
      </span>}
      <span className={s.stars} aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/><i/></span>
      {!photo && <span className={s.duet} aria-hidden="true">
        <Swan side="left"/><Swan side="right"/>
        <span className={s.glint}><i/><i/><i/><i/><i/><i/><i/></span>
      </span>}
      {live && <button className={s.surface} type="button" onClick={touch}
        aria-label={ripple ? "Пустить ещё один круг по воде" : "Коснитесь воды"}>
        {ripple && <span className={s.wave} aria-hidden="true" key={ripple.id} style={{left:ripple.x+"%",top:ripple.y+"%"}}>
          <i/><i/><i/><i/>
        </span>}
        <span className={s.hint} aria-hidden="true">
          <svg width="66" height="32" fill="none" stroke="currentColor" viewBox="0 0 66 32">
            <path d="M33 1Q25 12 33 12Q41 12 33 1Z" fill="currentColor" stroke="none"/>
            <ellipse cx="33" cy="21" rx="12" ry="3"/>
            <ellipse cx="33" cy="21" rx="24" ry="6" opacity=".65"/>
            <ellipse cx="33" cy="21" rx="32" ry="9" opacity=".33"/>
          </svg>
          Коснитесь воды
        </span>
      </button>}
    </span>
    <span className={s.caption}>
      <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</span>
      <Title className={s.title}><Names s={s} couple={couple} layer={part("HERO","names")}/></Title>
    </span>
  </span>;
}

type Props = {first:string;second:string;photos?:(string|null|undefined)[];crops?:CoverCrop[];layout?:Layout};
export function LakeCard({first,second,photos=[],crops,layout}:Props) {
  const i=photos.findIndex(Boolean);
  const photo=photos[i] ? coverPortrait("LAKE",photos[i],crops?.[i],true,false,false) : undefined;
  const {root,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="lake" className={s.theme+" "+s.card+" "+root}>
    <span className={s.canvas} {...sheet("HERO")}>
      <Setting couple={[first,second]} photo={photo} layout={layout} sample/>
      {extras("HERO")}
    </span>
  </span>;
}
