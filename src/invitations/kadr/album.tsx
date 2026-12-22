"use client";

import Image from "next/image";
import { useState, useRef } from "react";
import { useGalleryFrame } from "../gallery-frame";
import s from "./kadr.module.css";

export function Prints({photos, album=false, layer}:{photos:string[];album?:boolean;layer?:import("react").HTMLAttributes<HTMLElement>}) {
  const {frame,index,editing} = useGalleryFrame(photos.length);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<[number,number] | null>(null);
  const [current, set] = useState<number | null>(null);
  const active = current === null ? 0 : Math.min(current, photos.length-1);
  const move = (delta:number) => set((active+delta+photos.length)%photos.length);
  function open(i:number) {
    set(i);
    dialog.current?.showModal();
  }
  if (!photos.length) return null;
  return <>
    {album ? <button className={s.action} type="button" onClick={()=>open(0)}>Открыть альбом ↗</button> :
      <span {...layer} className={s.prints} data-single={photos.length===1}>
        {(editing && index>1 ? [0,index] : photos.length>1 ? [0,1] : [0]).map(i=>
          <button type="button" className={s.print} key={i} aria-haspopup="dialog"
            aria-label={"Открыть кадр "+(i+1)+" из "+photos.length} onClick={()=>open(i)}>
            <Image data-story-frame="" unoptimized width={640} height={640} src={photos[i]} style={frame(i)} alt={"Кадр "+(i+1)}/>
            {i===1 && photos.length>2 && <b>+{photos.length-2}</b>}
          </button>)}
      </span>}
    <dialog className={s.viewer} ref={dialog} onClose={()=>set(null)} aria-label="Фотографии пары"
      onKeyDown={e=>{
        if(e.key==="ArrowLeft") move(-1);
        if(e.key==="ArrowRight") move(1);
      }}
      onTouchStart={e=>{start.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}}
      onTouchCancel={()=>{start.current=null}}
      onTouchEnd={e=>{
        if(!start.current) return;
        const dx=start.current[0]-e.changedTouches[0].clientX;
        if(Math.abs(dx)>Math.max(38,Math.abs(start.current[1]-e.changedTouches[0].clientY))) move(Math.sign(dx));
        start.current=null;
      }}>
      <button type="button" aria-label="Закрыть галерею" onClick={()=>dialog.current?.close()}>×</button>
      {current!==null && <Image unoptimized loading="eager" width={1400} height={1120} src={photos[active]} alt={"Кадр "+(active+1)}/>}
      {photos.length>1 && <div>
        <button type="button" aria-label="Предыдущий кадр" onClick={()=>move(-1)}>←</button>
        <span aria-live="polite">{active+1} / {photos.length}</span>
        <button type="button" aria-label="Следующий кадр" onClick={()=>move(1)}>→</button>
      </div>}
    </dialog>
  </>;
}
