"use client";

import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";
import { useGalleryFrame } from "../gallery-frame";
import s from "./chapters.module.css";

function Arrow() {
  return <svg aria-hidden="true" viewBox="0 0 42 32" stroke="currentColor"
    fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.25">
    <path d="M3 19Q20 11 38 16M24 4Q29 11 38 16Q32 17 24 28"/>
  </svg>;
}

export function BloomPhotos({ photos }: { photos: string[] }) {
  const count = photos.length;
  const { index, select, frame, editing } = useGalleryFrame(count);
  const viewer = useRef<HTMLDialogElement>(null);
  const start = useRef<[number, number] | null>(null);
  const [zoom, setZoom] = useState(false);
  const [leaving, setLeaving] = useState<{ index: number; left: boolean }>();
  if (!count) return null;

  function step(delta: number) {
    if (count < 2) return;
    if (!zoom && !editing && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      setLeaving({ index, left: delta > 0 });
    }
    select((index + delta + count) % count);
  }

  function begin(e: TouchEvent) {
    const t = e.touches[0];
    start.current = e.touches.length === 1 ? [t.clientX, t.clientY] : null;
  }

  function end(e: TouchEvent) {
    const from = start.current;
    start.current = null;
    const t = e.changedTouches[0];
    if (!from || !t || e.touches.length) return;
    const dx = from[0] - t.clientX;
    if (Math.abs(dx) > Math.max(38, Math.abs(from[1] - t.clientY))) step(Math.sign(dx));
  }

  function print(i: number, active = false) {
    return <Image unoptimized key={i} width={800} height={1000} src={photos[i]} alt=""
      style={frame(i)} draggable={false} data-story-frame={active ? "" : undefined}/>;
  }

  const nav = count > 1 && <div className={s.nav}>
    <button type="button" onClick={()=>step(-1)} aria-label="Предыдущий кадр"><Arrow/></button>
    <output aria-live="polite" aria-atomic="true">{index + 1} / {count}</output>
    <button type="button" onClick={()=>step(1)} aria-label="Следующий кадр"><Arrow/></button>
  </div>;

  return <div className={s.book} onTouchStart={begin} onTouchEnd={end} onTouchCancel={()=>{start.current = null;}}
    onKeyDown={e=>{
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    }}>
    <div className={s.pile}>
      {count > 2 && <span className={s.print} data-back="left" aria-hidden="true">{print((index + count - 1) % count)}</span>}
      {count > 1 && <span className={s.print} data-back="right" aria-hidden="true">{print((index + 1) % count)}</span>}
      <button type="button" className={s.print} aria-haspopup="dialog"
        aria-label={"Открыть кадр " + (index + 1) + " из " + count}
        onClick={()=>{ viewer.current?.showModal(); setZoom(true); }}>
        {print(index, true)}
      </button>
      {leaving && photos[leaving.index] && <span key={leaving.index} className={s.print} aria-hidden="true"
        data-fly={leaving.left ? "left" : "right"} onAnimationEnd={()=>setLeaving(undefined)}>
        {print(leaving.index)}
      </span>}
    </div>
    {nav}
    <dialog ref={viewer} aria-label="Фотографии пары" className={s.viewer} onClose={()=>setZoom(false)}>
      <button type="button" aria-label="Закрыть галерею" onClick={()=>viewer.current?.close()}>
        <svg viewBox="0 0 32 32" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" aria-hidden="true">
          <path d="M5 5L27 27M5 27L27 5"/>
        </svg>
      </button>
      {zoom && <>
        <Image unoptimized loading="eager" width={1440} height={1080} src={photos[index]} alt={"Кадр " + (index + 1)}/>
        {nav}
      </>}
    </dialog>
  </div>;
}
