"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useRef, useState, type TouchEvent } from "react";
import { useGalleryFrame } from "../gallery-frame";
import s from "./chapters.module.css";

// Fanlight above the photograph. The editable crop fits the clear pane below it.
function Fanlight() {
  return <svg viewBox="0 0 220 54" aria-hidden="true" fill="none" stroke="currentColor">
    <path d="M1 53V39C59-10 161-10 219 39V53Z" fill="#efb16e" fillOpacity=".15"/>
    <path d="M7 53V41C65-3 155-3 213 41V53M46 20Q78 52 110 52T174 20"/>
    <path d="M105 53C64 26 49 34 31 53M115 53C156 26 171 34 189 53M110 2V53M75 5Q85 38 110 52Q135 38 145 5"/>
    <path d="M110 52C107 39 88 34 110 14C132 34 113 39 110 52Z" fill="currentColor"/>
  </svg>;
}

export function WindowPhotos({ photos }: { photos: string[] }) {
  const { index, select, frame, editing } = useGalleryFrame(photos.length);
  const viewer = useRef<HTMLDialogElement>(null);
  const start = useRef<[number, number] | null>(null);
  const [open, setOpen] = useState(false);
  const count = photos.length;
  const step = (delta: number) => select((index + delta + count) % count);
  const gestures = {
    onTouchStart(event: TouchEvent) {
      const touch = event.touches[0];
      start.current = event.touches.length === 1 ? [touch.clientX, touch.clientY] : null;
    },
    onTouchEnd(event: TouchEvent) {
      const point = start.current;
      start.current = null;
      if (!point || event.touches.length || !event.changedTouches.length) return;
      const end = event.changedTouches[0];
      const dx = point[0] - end.clientX;
      if (Math.abs(dx) > Math.max(38, Math.abs(point[1] - end.clientY))) step(Math.sign(dx));
    },
    onTouchCancel() { start.current = null; },
  };
  function neighbour(delta: number) {
    const i = index + delta;
    if (count < 2 || (count === 2 && (i < 0 || i >= count))) return null;
    const slot = (i + count) % count;
    return <button type="button" className={s.nearby} data-side={delta < 0 ? "left" : "right"}
      onClick={() => step(delta)} aria-label={"Перейти к кадру " + (slot + 1)}>
      <Fanlight/>
      <Image unoptimized src={photos[slot]} width={440} height={550} alt="" style={frame(slot)}/>
    </button>;
  }
  const nav = count > 1 && <div className={s.switcher}>
    <button type="button" aria-label="Предыдущий кадр" onClick={() => step(-1)}><ArrowLeft aria-hidden/></button>
    <span aria-live="polite" aria-atomic="true">{index + 1} / {count}</span>
    <button type="button" aria-label="Следующий кадр" onClick={() => step(1)}><ArrowRight aria-hidden/></button>
  </div>;
  return <div className={s.windows} onKeyDown={event => {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }}>
    <div className={s.facade} {...gestures}>
      {neighbour(-1)}
      <button type="button" className={s.active} aria-haspopup="dialog"
        aria-label={`Открыть кадр ${index + 1} из ${count}`}
        onClick={() => { viewer.current?.showModal(); setOpen(true); }}>
        <Fanlight/>
        <Image unoptimized key={index} data-story-frame="" data-preview={editing || undefined}
          src={photos[index]} width={800} height={1000} alt="" style={frame(index)}/>
      </button>
      {neighbour(1)}
    </div>
    {nav}
    <dialog aria-label="Фотографии пары" className={s.zoom} ref={viewer} {...gestures} onClose={() => setOpen(false)}>
      <button type="button" aria-label="Закрыть галерею" onClick={() => viewer.current?.close()}><X aria-hidden/></button>
      {open && <>
        <Image unoptimized loading="eager" src={photos[index]} width={1280} height={960} alt={"Кадр " + (index + 1)}/>
        {nav}
      </>}
    </dialog>
  </div>;
}
