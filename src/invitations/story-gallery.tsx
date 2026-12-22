"use client";

import Image from "next/image";
import { useRef, useState, type ReactNode, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Invitation } from "./contract";
import { useGalleryFrame } from "./gallery-frame";
import type { GalleryStyle, Layout } from "./kadr/layout";
import { designLayers } from "./layout-layers";
import s from "./story-gallery.module.css";

const frames = { panorama:1, arch:1, pair:2, trio:3, mosaic:3, film:3, stack:2, grid:4 } satisfies Record<GalleryStyle,number>;

export function StoryPhotos({photos, mode, start=0, frame, open}:{
  photos:string[]; mode:GalleryStyle; start?:number;
  frame?:(i:number)=>{objectPosition:string}; open?:(i:number)=>void;
}) {
  const count=Math.min(frames[mode],photos.length);
  return <span className={s.photos} data-composition={mode} data-count={count}>
    {Array.from({length:count},(_,slot)=>{
      const i=(start+slot)%photos.length;
      const image=<Image unoptimized width={960} height={1080} src={photos[i]} alt=""
        data-story-frame={open && !slot ? "" : undefined} style={frame?.(i)}/>;
      return open ? <button className={s.frame} type="button" onClick={()=>open(i)} key={slot}
        aria-haspopup="dialog" aria-label={"Открыть кадр "+(i+1)+" из "+photos.length}>{image}</button>
        : <span className={s.frame} key={slot}>{image}</span>;
    })}
  </span>;
}

export function StoryGallery({invitation,layout,demo,children,defaultMode}:{
  invitation:Invitation;layout?:Layout;demo?:boolean;children:ReactNode;defaultMode?:GalleryStyle;
}) {
  const mode=layout?.["phone-GALLERY"]?.background?.gallery ?? defaultMode;
  if (!mode || !invitation.gallery.length) return children;
  const {part,words}=designLayers(layout);
  const title=invitation.headings?.GALLERY;
  return <div className={s.story}>
    <h2 {...part("GALLERY","title")}>{words("GALLERY","title",title || "Наша история",!demo && !!title)}</h2>
    <div {...part("GALLERY","picture")}>
      <Slideshow mode={mode} photos={invitation.gallery}/>
    </div>
    {invitation.storyText && <p {...part("GALLERY","copy")} data-story="">{invitation.storyText}</p>}
  </div>;
}

function Slideshow({photos,mode}:{photos:string[];mode:GalleryStyle}) {
  const {index,frame,select}=useGalleryFrame(photos.length);
  const viewer=useRef<HTMLDialogElement>(null);
  const touch=useRef<[number,number] | null>(null);
  const [zoom,setZoom]=useState<number | null>(null);
  const active=Math.min(zoom ?? index,photos.length-1);
  function step(delta:number) {
    const next=(active+photos.length+delta)%photos.length;
    if (zoom===null) select(next);
    else setZoom(next);
  }
  const swipe={
    onTouchStart(e:TouchEvent) {
      touch.current=e.touches.length===1 ? [e.touches[0].clientX,e.touches[0].clientY] : null;
    },
    onTouchEnd(e:TouchEvent) {
      if (!touch.current) return;
      const dx=touch.current[0]-e.changedTouches[0].clientX;
      if (Math.abs(dx)>Math.max(38,Math.abs(touch.current[1]-e.changedTouches[0].clientY))) step(Math.sign(dx));
      touch.current=null;
    },
    onTouchCancel(){touch.current=null;},
  };
  const nav=photos.length>1 && <div className={s.nav}>
    <button type="button" aria-label="Предыдущий кадр" onClick={()=>step(-1)}><ChevronLeft/></button>
    <span aria-live="polite">{active+1} / {photos.length}</span>
    <button type="button" aria-label="Следующий кадр" onClick={()=>step(1)}><ChevronRight/></button>
  </div>;
  return <>
    <div {...swipe}>
      <StoryPhotos photos={photos} mode={mode} start={index} frame={frame} open={i=>{setZoom(i);viewer.current?.showModal();}}/>
      {zoom===null && nav}
    </div>
    <dialog className={s.viewer} ref={viewer} aria-label="Фотографии пары" onClose={()=>setZoom(null)}
      onKeyDown={e=>{if (e.key==="ArrowLeft") step(-1); if (e.key==="ArrowRight") step(1);}} {...swipe}>
      <button type="button" aria-label="Закрыть галерею" onClick={()=>viewer.current?.close()}><X/></button>
      {zoom!==null && <Image unoptimized loading="eager" width={1440} height={1080} src={photos[active]} alt={"Кадр "+(active+1)}/>}
      {nav}
    </dialog>
  </>;
}
