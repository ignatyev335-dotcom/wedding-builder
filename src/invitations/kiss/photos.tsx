"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useRef, useState, type TouchEvent } from "react";
import { useGalleryFrame } from "../gallery-frame";
import s from "./chapters.module.css";

function Arrow() {
  return <svg viewBox="0 0 62 32" fill="currentColor" aria-hidden="true">
    <path d="M1 14 43 12 35 3 39 1Q50 11 61 14L60 17 38 31 35 27 46 18 2 20Z"/>
  </svg>;
}

export function KissPhotos({ photos }: { photos: string[] }) {
  const count = photos.length;
  const { index, select, frame, editing } = useGalleryFrame(count);
  const viewer = useRef<HTMLDialogElement>(null);
  const origin = useRef<[number, number] | null>(null);
  const [open, setOpen] = useState(false);
  const step = (delta: number) => {
    if (count > 1) select((index + delta + count) % count);
  };

  function swipeStart(event: TouchEvent) {
    const touch = event.touches[0];
    origin.current = event.touches.length === 1 ? [touch.clientX, touch.clientY] : null;
  }
  function swipeEnd(event: TouchEvent) {
    const point = origin.current;
    origin.current = null;
    if (!point || event.touches.length || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = point[0] - touch.clientX;
    if (Math.abs(dx) > Math.max(40, Math.abs(point[1] - touch.clientY))) step(Math.sign(dx));
  }

  // The unrotated top print is the same 4:5 crop as in the studio.
  const navigation = count > 1 && <div className={s.nav}>
    <button type="button" onClick={() => step(-1)} aria-label="Предыдущий кадр"><Arrow/></button>
    <span aria-live="polite" aria-atomic="true">{index + 1} / {count}</span>
    <button type="button" onClick={() => step(1)} aria-label="Следующий кадр"><Arrow/></button>
  </div>;
  return <div className={s.reel} onTouchStart={swipeStart} onTouchEnd={swipeEnd}
    onTouchCancel={() => { origin.current = null; }}
    onKeyDown={event => {
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    }}>
    <div className={s.prints}>
      {[1, -1].slice(0, Math.min(2, count - 1)).map(delta => {
        const slot = (index + delta + count) % count;
        return <button type="button" key={delta} className={s.next}
          aria-label={"Перейти к кадру " + (slot + 1)} onClick={() => step(delta)}>
          <Image unoptimized src={photos[slot]} width={480} height={600} alt="" style={frame(slot)}/>
        </button>;
      })}
      <button type="button" className={s.top} aria-haspopup="dialog"
        aria-label={"Открыть кадр " + (index + 1) + " из " + count}
        onClick={() => { viewer.current?.showModal(); setOpen(true); }}>
        <Image unoptimized key={index} data-story-frame="" data-preview={editing || undefined}
          src={photos[index]} width={880} height={1100} alt="" style={frame(index)}/>
      </button>
    </div>
    {navigation}
    <dialog aria-label="Фотографии пары" className={s.viewer} ref={viewer} onClose={() => setOpen(false)}>
      <button type="button" aria-label="Закрыть галерею" onClick={() => viewer.current?.close()}><X aria-hidden/></button>
      {open && <>
        <Image unoptimized loading="eager" src={photos[index]} width={1440} height={1080} alt={"Кадр " + (index + 1)}/>
        {navigation}
      </>}
    </dialog>
  </div>;
}
