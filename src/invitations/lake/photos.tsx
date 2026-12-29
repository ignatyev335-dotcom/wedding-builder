"use client";

import Image from "next/image";
import { useId, useRef, useState, type TouchEvent } from "react";
import { useGalleryFrame } from "../gallery-frame";
import s from "./chapters.module.css";

function Arrow() {
  return <svg viewBox="0 0 56 24" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
    <path d="M1 12H54M43 3Q46 10 54 12Q46 14 43 21"/>
  </svg>;
}

export function LakePhotos({ photos }: { photos: string[] }) {
  const count = photos.length;
  const { index, select, frame, editing } = useGalleryFrame(count);
  const viewer = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(false);
  const origin = useRef<[number, number] | null>(null);
  const ripple = useId();
  if (!count) return null;
  const src = photos[index];
  const crop = frame(index);

  function step(delta: number) {
    if (count > 1) select((index + delta + count) % count);
  }

  function begin(event: TouchEvent) {
    const touch = event.touches[0];
    origin.current = event.touches.length === 1 ? [touch.clientX, touch.clientY] : null;
  }
  function finish(event: TouchEvent) {
    const from = origin.current;
    origin.current = null;
    if (!from || event.touches.length || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = from[0] - touch.clientX, dy = from[1] - touch.clientY;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy))) step(Math.sign(dx));
  }

  const nav = count > 1 && <div className={s.nav}>
    <button type="button" onClick={() => step(-1)} aria-label="Предыдущий кадр"><Arrow/></button>
    <span aria-live="polite" aria-atomic="true">{index + 1} / {count}</span>
    <button type="button" onClick={() => step(1)} aria-label="Следующий кадр"><Arrow/></button>
  </div>;

  return <div onTouchStart={begin} onTouchEnd={finish} onTouchCancel={() => { origin.current = null; }}
    onKeyDown={e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      step(e.key === "ArrowLeft" ? -1 : 1);
    }}>
    <div className={s.surface}>
      <button className={s.photo} type="button" aria-haspopup="dialog"
        aria-label={"Открыть кадр " + (index + 1) + " из " + count}
        onClick={() => { viewer.current?.showModal(); setZoom(true); }}>
        <Image unoptimized key={index} data-story-frame="" data-preview={editing || undefined}
          width={800} height={1000} src={src} style={crop} alt=""/>
      </button>
      {/* Only the shallow reflected strip is displaced. The actual photo stays at its studio crop. */}
      <div className={s.mirror} aria-hidden="true">
        <svg width="0" height="0" focusable="false">
          <defs>
            <filter id={ripple} colorInterpolationFilters="sRGB">
              <feTurbulence baseFrequency=".009 .21" numOctaves="1" seed="12" result="current"/>
              <feDisplacementMap in="SourceGraphic" in2="current" scale="16" xChannelSelector="R" yChannelSelector="G"/>
            </filter>
          </defs>
        </svg>
        <span style={{filter: 'url("#' + ripple + '")'}}>
          <Image unoptimized src={src} alt="" width={800} height={1000} style={crop}/>
        </span>
      </div>
    </div>
    {nav}
    <dialog aria-label="Фотографии пары" className={s.viewer} ref={viewer} onClose={() => setZoom(false)}>
      <button type="button" aria-label="Закрыть галерею" onClick={() => viewer.current?.close()}>
        <svg viewBox="0 0 28 28" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M4 4L24 24M4 24L24 4"/>
        </svg>
      </button>
      {zoom && <>
        <Image unoptimized loading="eager" src={src} width={1440} height={1080} alt={"Кадр " + (index + 1)}/>
        {nav}
      </>}
    </dialog>
  </div>;
}
