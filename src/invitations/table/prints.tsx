"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useRef, useState, type TouchEvent } from "react";
import { useGalleryFrame } from "../gallery-frame";
import s from "./chapters.module.css";

// Share the same cursor and crop with the workshop. A guest can keep paging
// in the lightbox and land back on the same print when it closes.
export function Prints({ photos }: { photos: string[] }) {
  const { index, select, frame, editing } = useGalleryFrame(photos.length);
  const viewer = useRef<HTMLDialogElement>(null);
  const start = useRef<[number, number] | null>(null);
  const [open, setOpen] = useState(false);
  const multiple = photos.length > 1;
  function flip(by: number) {
    if (multiple) select(i => (i + by + photos.length) % photos.length);
  }
  const swipe = {
    onTouchStart(e: TouchEvent) {
      start.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
    },
    onTouchEnd(e: TouchEvent) {
      const first = start.current;
      start.current = null;
      if (!first || e.touches.length || !e.changedTouches.length) return;
      const end = e.changedTouches[0];
      const dx = first[0] - end.clientX;
      if (Math.abs(dx) > Math.max(38, Math.abs(first[1] - end.clientY))) flip(Math.sign(dx));
    },
    onTouchCancel() { start.current = null; },
  };
  const nav = multiple && <div className={s.arrows}>
    <button type="button" aria-label="Предыдущий кадр" onClick={()=>flip(-1)}><ArrowLeft aria-hidden/></button>
    <span aria-live="polite" aria-atomic="true">{index + 1} / {photos.length}</span>
    <button type="button" aria-label="Следующий кадр" onClick={()=>flip(1)}><ArrowRight aria-hidden/></button>
  </div>;
  return <>
    <div className={s.prints} {...swipe}>
      <button type="button" aria-haspopup="dialog" className={s.print} data-stack={multiple || undefined}
        aria-label={`Открыть кадр ${index + 1} из ${photos.length}`}
        onClick={() => { viewer.current?.showModal(); setOpen(true); }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") flip(-1);
          if (event.key === "ArrowRight") flip(1);
        }}>
        <Image key={index} unoptimized src={photos[index]} width={800} height={1000} alt=""
          data-story-frame="" data-preview={editing || undefined} style={frame(index)}/>
      </button>
      {nav}
    </div>
    <dialog ref={viewer} aria-label="Фотографии пары" className={s.viewer}
      {...swipe} onClose={()=>setOpen(false)} onKeyDown={event=>{
        if (event.key === "ArrowLeft") flip(-1);
        if (event.key === "ArrowRight") flip(1);
      }}>
      <button type="button" aria-label="Закрыть галерею" onClick={()=>viewer.current?.close()}><X aria-hidden/></button>
      {open && <>
        <Image unoptimized loading="eager" src={photos[index]} width={1440} height={1080} alt={"Кадр " + (index + 1)}/>
        {nav}
      </>}
    </dialog>
  </>;
}
