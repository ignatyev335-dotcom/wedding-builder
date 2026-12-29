"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { CoverCrop } from "@/features/constructor/lib/photo-composer";
import { coverPortrait } from "../cover-frame";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import { confetti, end, poseAt } from "./celebration";
import "./fonts.css";
import s from "./card.module.css";

function Print({ photo, mobile }: {photo:Portrait; mobile?:boolean}) {
  return <span className={s.photo} data-mobile={mobile}>
    <Image unoptimized loading="eager" width={600} height={750} src={photo.url} alt="Фотография пары"
      style={{objectPosition:photo.position,objectFit:photo.fit,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>
  </span>;
}

type Top = {couple:[string,string]; photo?:Portrait; mobile?:Portrait; layout?:Layout; sample?:boolean; editing?:boolean};

export function Setting({couple,photo,mobile,layout,sample,editing}:Top) {
  const {part,words}=designLayers(layout,photo ? 1 : 0);
  const Title=sample ? "span" : "h1";
  const poster=useRef<HTMLSpanElement>(null);
  const playing=useRef(false);
  const stop=useRef<()=>void>(()=>{});
  useEffect(()=>()=>stop.current(),[]);
  // Load the other cels only in a live invitation. The catalogue needs a single still.
  async function cheer(){
    const node=poster.current;
    const canvas=node?.querySelector("canvas");
    if (!node || !canvas || playing.current) return;
    playing.current=true;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frames=[...node.querySelectorAll<HTMLImageElement>("[data-cel]")];
    let raf=0,timeout=0;
    stop.current=()=>{
      cancelAnimationFrame(raf);
      clearTimeout(timeout);
      node.dataset.pose="still";
      canvas.width=0;
      playing.current=false;
    };
    await Promise.allSettled(frames.map(img=>img.decode()));
    if(!node.isConnected || !playing.current)return;
    const available=frames.filter(img=>img.naturalWidth).map(img=>img.dataset.cel);
    const last=available.includes("kiss")?"kiss":"still";
    if(reduced||last==="still"){
      node.dataset.pose=last;
      timeout=window.setTimeout(stop.current,2200);
      return;
    }
    const draw=confetti(canvas);
    const start=performance.now();
    function frame(current:number){
      if(!node || current-start>=end){stop.current();return}
      const ms=Math.max(0,current-start);
      const pose=poseAt(ms);
      const next=available.includes(pose)?pose:last;
      if(node.dataset.pose!==next)node.dataset.pose=next;
      draw(ms);
      raf=requestAnimationFrame(frame);
    }
    frame(start);
  }

  return <span className={s.poster} data-sample={sample} data-picture={!!photo} data-pose="still" ref={poster}>
    <span className={s.headline}>
      <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Мы женимся")}</span>
      <Title className={s.title}><Names s={s} couple={couple} layer={part("HERO","names")}/></Title>
    </span>
    <span className={s.floor}>
      <svg className={s.heart} viewBox="0 0 400 400" aria-hidden="true">
        <path fill="currentColor" d="M209 378C163 320 3 204 15 104C23 20 122-6 198 88C268-41 382 35 384 127C385 215 255 305 209 378Z"/>
      </svg>
      {photo && <span className={s.print}><span {...part("HERO","strip")}>
        <Print photo={photo}/>{mobile && <Print photo={mobile} mobile/>}
      </span></span>}
      {(!sample || !photo) && <span className={s.dancers} aria-hidden="true">
        {(sample ? ["dance"] : ["dance","turn","swing","kiss"]).map(cel=>
          <Image unoptimized key={cel} data-cel={cel} loading="eager" width={1000} height={1000} alt=""
            fetchPriority={cel==="dance" && !photo?"high":"low"} src={"/invitations/kiss/"+cel+".webp"}/>)}
      </span>}
      <svg className={s.sparks} viewBox="0 0 400 400" aria-hidden="true">
        <path fill="currentColor" d="M24 111q4 27 19 29q-17 1-19 29q-4-27-19-28q17-4 19-30ZM49 103q2 15 11 15q-9 2-11 17q-2-15-12-17q9 0 12-15ZM352 290q2 34 24 35q-22 2-25 34q-3-31-23-33q20-4 24-36ZM377 276q2 14 12 16q-11 1-12 15q-1-14-11-15q9-2 11-16Z"/>
      </svg>
    </span>
    {!sample && <button className={s.shout} type="button" onClick={cheer} disabled={editing} aria-label="Горько!">
      <svg viewBox="0 0 244 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M3 53C6 22 44 10 101 7L139 0L131 9C202 9 242 27 241 51C238 75 202 94 130 96C55 98 0 83 3 53Z"/>
        <path d="M7 12L27 28L24 31L1 18ZM-9 39L16 43L16 47L-10 45ZM236 10L219 29L215 26L231 4ZM254 28L230 40L228 36L250 22Z"/>
      </svg>
      <span>Горько!</span>
    </button>}
    {!sample && <canvas className={s.fall} aria-hidden="true"/>}
  </span>;
}

type Props = {
  first:string;second:string;
  photos?:(string|null|undefined)[];
  crops?:CoverCrop[];
  layout?:Layout;
};
export function KissCard({first,second,photos=[],crops,layout}:Props) {
  const i=photos.findIndex(Boolean);
  const src=photos[i];
  const photo=src ? coverPortrait("KISS",src,crops?.[i],true,false,false) : undefined;
  const {root,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="kiss" className={s.theme+" "+s.card+" "+root}>
    <span className={s.canvas} {...sheet("HERO")}>
      <Setting couple={[first,second]} photo={photo} layout={layout} sample/>
      {extras("HERO")}
    </span>
  </span>;
}
