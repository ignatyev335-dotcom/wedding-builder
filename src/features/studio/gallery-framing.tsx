"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, MoveHorizontal, MoveVertical, RotateCcw, Trash2 } from "lucide-react";
import { useContext, useEffect, useRef, useState, type PointerEvent } from "react";
import { centeredGalleryFocus, type GalleryFocus } from "@/entities/wedding/model";
import { GalleryEditor, positionOf } from "@/invitations/gallery-frame";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import s from "./gallery-framing.module.css";

// On a phone the proof is collapsed. Use the template's phone frame until
// the rendered image is measurable (notably for the responsive Opera triptych).
const ratios: Record<string, number> = {
  LUNA: .8, BLOOM: .8, LAKE: .8, KISS: .8, WINDOWS: .8, TABLE: .8, VOW: .8, IRIS: 1, RECORD: 1, VOLGA: 658/474,
  TEREM: 1, SCARF: 1, EMBOSS: 1, PARTY: 1, LILAC: .79, HYDRANGEA: 1.1, BLUE: 1.4, RIVIERA: 1, SWEET: .82, VINYL: 1, KADR: 1, SVET: 1.05, WIND: 1, PAPER: 1, ZEMLYANIKA: 1, FLASH: 1, ORANGERIE: 559/591, MEADOW: 1.32, LIMONAIA: 1.23, SEA: 1, GARDEN: 1.5, OPERA: .82, UZOR7: 1,
  UZOR: 1, DUET: .8, AMALFI: 1, FIELDS: 1.5,
};
const clamp = (n: number) => Math.round(Math.max(0, Math.min(100, n)) * 100) / 100;

export function GalleryFraming({busy, move, remove, cover}: {
  busy: boolean;
  move: (from: number, to: number) => void;
  remove: (index: number) => void;
  cover?: (index: number) => void;
}) {
  const {selection, select} = useContext(GalleryEditor)!;
  const photos = useWeddingStore(v => v.galleryPhotos);
  const index = Math.min(selection.index, photos.length - 1);
  const edition = useWeddingStore(v => v.photoComposer?.edition ?? "DUET");
  const positions = useWeddingStore(v => v.galleryFocus);
  const saved = positions?.[index] ?? centeredGalleryFocus;
  const commit = useWeddingStore(v => v.setGalleryFocus);
  const position = selection.focus ?? saved;
  const composer = useWeddingStore(v => v.photoComposer);
  const mono = (edition === "OPERA" || edition === "FLASH") && !composer?.colorPhotos;
  const [aspect, setAspect] = useState(edition === "SEA" && composer?.seaEdition === "PIER" ? 1.04 :
    edition === "FLASH" && composer?.flashEdition === "LAB" ? .8 : ratios[edition] ?? 1);
  const [loaded, setLoaded] = useState<{src:string;ratio:number}>();
  const natural = loaded?.src === photos[index] ? loaded.ratio : 0;
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{id:number; x:number; y:number; excess:number; initial:GalleryFocus} | null>(null);
  const horizontal = natural > aspect;
  const axis = horizontal ? "x" : "y";
  const canMove = !!natural && Math.abs(natural / aspect - 1) > .003;
  const Direction = horizontal ? MoveHorizontal : MoveVertical;

  useEffect(() => {
    const rail = strip.current;
    const thumb = rail?.children.item(index) as HTMLElement | null;
    if (thumb && rail) rail.scrollLeft = thumb.offsetLeft - (rail.clientWidth - thumb.clientWidth) / 2;
    const image = document.querySelector<HTMLElement>(
      '#studio-preview [data-vowly-block="GALLERY"] [data-story-frame]'
    );
    if (!image) return;
    const observer = new ResizeObserver(([entry]) => {
      const {width,height} = entry.contentRect;
      if (width && height) setAspect(width/height);
    });
    observer.observe(image);
    return () => observer.disconnect();
  }, [index, photos, edition]);

  function finish(next: GalleryFocus) {
    drag.current = null;
    select({index});
    if (next.x !== saved.x || next.y !== saved.y) commit(index, next);
  }
  function pan(e: PointerEvent<HTMLButtonElement>, done: boolean) {
    const start = drag.current;
    if (!start || e.pointerId !== start.id) return;
    const delta = horizontal ? e.clientX - start.x : e.clientY - start.y;
    const next = {...start.initial, [axis]:clamp(start.initial[axis] - delta * 100 / start.excess)};
    if (done) finish(next);
    else select({index, focus:next});
  }
  function shift(to: number) {
    select({index: to});
    move(index, to);
  }

  return <div className={s.edit} data-mono={mono || undefined}>
    <div className={s.info}>
      <strong>Кадр {index+1} из {photos.length}</strong>
      <button type="button" disabled={busy || (position.x === 50 && position.y === 50)}
        onClick={()=>finish(centeredGalleryFocus)}><RotateCcw size={15}/> По центру</button>
    </div>
    <button className={s.stage} data-gallery-pan={canMove ? axis : "none"} type="button"
      style={{aspectRatio:aspect, maxWidth:"min(100%, "+(aspect*45)+"svh)", touchAction:canMove ? (horizontal?"pan-y":"none") : "pan-y"}}
      aria-label={"Положение фото "+(index+1)+". Для сдвига используйте клавиши со стрелками."}
      disabled={busy || !canMove}
      onPointerDown={e=>{
        if (!e.isPrimary || e.button !== 0 || !canMove || busy) return;
        const {width,height} = e.currentTarget.getBoundingClientRect();
        const excess = horizontal ? height*natural-width : width/natural-height;
        if (excess < 1) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {id:e.pointerId,x:e.clientX,y:e.clientY,excess,initial:saved};
      }}
      onPointerMove={e=>pan(e,false)} onPointerUp={e=>pan(e,true)}
      onLostPointerCapture={e=>{if (drag.current?.id===e.pointerId) {drag.current=null; select({index});}}}
      onKeyDown={e=>{
        const arrows = horizontal ? ["ArrowLeft","ArrowRight"] : ["ArrowUp","ArrowDown"];
        if (!arrows.includes(e.key)) return;
        e.preventDefault();
        finish({...saved,[axis]:clamp(saved[axis]+(e.key===arrows[0]?5:-5))});
      }}>
      <Image key={index} fill unoptimized draggable={false} src={photos[index]} alt=""
        style={{objectPosition:positionOf(position)}}
        onLoad={e=>setLoaded({src:photos[index],ratio:e.currentTarget.naturalWidth/e.currentTarget.naturalHeight})}/>
    </button>
    <div className={s.hint}>{canMove ? <><Direction size={18}/>{horizontal ? "Двигайте фото влево или вправо" : "Двигайте фото вверх или вниз"}</> :
      natural ? "Фото целиком помещается в рамке" : "Загружаем фото…"}</div>
    <div className={s.strip} ref={strip}>
      {photos.map((src,i)=><button type="button" key={i} aria-label={"Выбрать фото "+(i+1)}
        disabled={busy} aria-pressed={i===index} draggable={!busy}
        onClick={()=>select({index:i})}
        onDragStart={e=>{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("application/x-gallery-index", String(i));}}
        onDragOver={e=>{if (e.dataTransfer.types.includes("application/x-gallery-index")) e.preventDefault();}}
        onDrop={e=>{
          e.preventDefault();
          const from=e.dataTransfer.getData("application/x-gallery-index");
          if (busy || !from || !photos[Number(from)]) return;
          select({index:i});move(Number(from),i);
        }}>
        <Image fill unoptimized draggable={false} alt="" src={src} style={{objectPosition:positionOf(i===index?position:positions?.[i])}}/>
      </button>)}
    </div>
    <div className={s.actions}>
      <span>Порядок</span>
      <button type="button" disabled={busy||!index} aria-label="Переместить фото назад" data-gallery-move="prev" onClick={()=>shift(index-1)}><ArrowLeft size={18}/></button>
      <button type="button" disabled={busy||index===photos.length-1} aria-label="Переместить фото вперёд" data-gallery-move="next" onClick={()=>shift(index+1)}><ArrowRight size={18}/></button>
      <button type="button" disabled={busy} aria-label={"Удалить фото "+(index+1)} onClick={()=>{
        select({index:Math.max(0, Math.min(index,photos.length-2))}); remove(index);
      }}><Trash2 size={17}/></button>
    </div>
    {cover && <button className={s.cover} type="button" disabled={busy} onClick={()=>cover(index)}>На обложку</button>}
  </div>;
}
