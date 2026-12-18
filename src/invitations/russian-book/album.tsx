"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import s from "./album.module.css";

export function Album({photos}:{photos:string[]}) {
  const [page,setPage] = useState({index:0,back:false,prev:-1});
  const modal = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const index = Math.min(page.index, photos.length-1);
  function turn(step:number) {
    if (photos.length<2) return;
    setPage({index:(index+step+photos.length)%photos.length, back:step<0, prev:index});
  }
  const controls = photos.length>1 && <div className={s.controls}>
    <button type="button" aria-label="Предыдущий снимок" onClick={()=>turn(-1)}>←</button>
    <span aria-live="polite">{index+1} из {photos.length}</span>
    <button type="button" aria-label="Следующий снимок" onClick={()=>turn(1)}>→</button>
  </div>;
  const adjacent = photos.length>1 && photos[(index+1)%photos.length];
  const photo = photos[index];
  if (!photo) return null;
  return <div className={s.album} onKeyDown={e=>{
    if(e.key==="ArrowLeft") turn(-1);
    if(e.key==="ArrowRight") turn(1);
  }} onTouchStart={e=>{start.current=e.touches.length===1 ? e.touches[0].clientX : null;}}
    onTouchEnd={e=>{
      const dx=start.current===null ? 0 : e.changedTouches[0].clientX-start.current;
      if(Math.abs(dx)>48) turn(dx>0?-1:1);
      start.current=null;
    }}>
    <div className={s.exhibit}>
      <div className={s.caption}>
        <h2>Наша история</h2>
        {adjacent && <button className={s.next} type="button" aria-label="Перелистнуть альбом" onClick={()=>turn(1)}>
          <Image unoptimized width={340} height={400} src={adjacent} alt=""/>
        </button>}
        {controls}
      </div>
      <button type="button" className={s.frame} aria-label="Увеличить фотографию" onClick={()=>modal.current?.showModal()}>
        <span className={s.aperture}>
          <Image unoptimized src={photo} alt={"Снимок "+(index+1)} width={560} height={796}/>
          {photos[page.prev] && <span key={index} data-back={page.back} className={s.turn}>
            <Image unoptimized src={photos[page.prev]} alt="" width={560} height={796}/>
          </span>}
        </span>
      </button>
    </div>
    <dialog ref={modal} className={s.lightbox} aria-label="Семейный альбом">
      <button type="button" onClick={()=>modal.current?.close()}>Закрыть</button>
      <Image unoptimized src={photo} width={1100} height={1200} alt={"Снимок "+(index+1)}/>
      {controls}
    </dialog>
  </div>;
}
