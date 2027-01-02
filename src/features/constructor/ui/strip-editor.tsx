"use client";

import { useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ImagePlus, Minus, Move, Plus, RotateCcw, Trash2 } from "lucide-react";
import { coverFrame, type CoverDevice } from "@/invitations/cover-frame";
import { designPreset } from "@/invitations/presets";
import { useWeddingStore } from "../model/wedding-store";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "../lib/image-to-data-url";
import { centeredCrop, cropFit, cropPosition, cropZoom, moveCoverCrop, vowLineLimit, type CoverCrop, type Point } from "../lib/photo-composer";
import { isCoverPhoto } from "../lib/cover-photo";
import s from "./strip-editor.module.css";

type Frame = { src: string; crop: CoverCrop };
type Change = (prepare: () => Promise<Frame[]>, apply: (result: Frame[]) => void, message: string) => Promise<void>;

function preview({ src, crop }: Frame) {
  const position = cropPosition(crop);
  return <Image alt="" src={src} fill unoptimized draggable={false} style={{
    objectFit: cropFit(crop), objectPosition: position, transformOrigin: position, transform: "scale(" + cropZoom(crop) + ")",
  }}/>;
}

function measure(frame: HTMLButtonElement | null) {
  const image = frame?.querySelector("img");
  if (!frame || !image?.naturalWidth || !image.naturalHeight) return null;
  const { left, top, width, height } = frame.getBoundingClientRect();
  return { left, top, width, height, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight };
}

function sample(pointers: Map<number, Point>) {
  const [a, b] = pointers.values();
  if (!b) return { center: a, distance: 0 };
  return {
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

type FramePointer = PointerEvent<HTMLButtonElement>;
type Gesture = {
  bounds: NonNullable<ReturnType<typeof measure>>;
  pointers: Map<number, Point>;
  touch: boolean;
  start: ReturnType<typeof sample>;
  origin: CoverCrop;
  latest: CoverCrop;
};

function StripCrop({ frame: { src, crop }, aspectRatio, busy, update }: {
  frame: Frame; aspectRatio: string; busy: boolean; update: (crop: CoverCrop) => void;
}) {
  const hint = useId();
  const surface = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [draft, setDraft] = useState<CoverCrop | null>(null);
  const [failed, setFailed] = useState(false);
  const locked = busy || failed;
  const current = draft ?? crop;
  const percent = Math.round(cropZoom(current) * 100);
  const centered = crop.x === .5 && crop.y === .5 && cropZoom(crop) === 1 && cropFit(crop) === "cover";

  function apply(next: CoverCrop) {
    if (!locked && (next.x !== crop.x || next.y !== crop.y || cropZoom(next) !== cropZoom(crop))) update(next);
  }

  function adjust(dx: number, dy: number, zoomStep = 0) {
    const bounds = measure(surface.current);
    if (!bounds || gesture.current) return;
    const center = { x: bounds.width / 2, y: bounds.height / 2 };
    const scale = zoomStep ? (percent + zoomStep) / 100 / cropZoom(crop) : 1;
    apply(moveCoverCrop(crop, bounds, center, { x: center.x + dx, y: center.y + dy }, scale));
  }

  function begin(event: FramePointer) {
    const active = gesture.current;
    const touch = event.pointerType === "touch";
    if (locked || event.button !== 0 || (active ? !touch || !active.touch || active.pointers.size >= 2 : !event.isPrimary)) return;
    const bounds = active?.bounds ?? measure(event.currentTarget);
    if (!bounds) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const pointers = active?.pointers ?? new Map<number, Point>();
    pointers.set(event.pointerId, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    const origin = active?.latest ?? crop;
    gesture.current = { bounds, pointers, touch, start: sample(pointers), origin, latest: origin };
    setDraft(origin);
  }

  function cancel(event?: FramePointer) {
    if (event && !gesture.current?.pointers.has(event.pointerId)) return;
    gesture.current = null;
    setDraft(null);
  }

  function drag(event: FramePointer, release = false) {
    const active = gesture.current;
    if (!active?.pointers.has(event.pointerId)) return;
    if (locked) return cancel();
    const { bounds, pointers, start, origin } = active;
    pointers.set(event.pointerId, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    const { center, distance } = sample(pointers);
    const next = moveCoverCrop(origin, bounds, start.center, center, start.distance ? distance / start.distance : 1);
    if (release) {
      pointers.delete(event.pointerId);
      if (!pointers.size) {
        cancel();
        return apply(next);
      }
      // Continue from the pinch result without saving until the last finger lifts.
      active.start = sample(pointers);
      active.origin = next;
    }
    active.latest = next;
    setDraft(next);
  }

  return <>
    <button ref={surface} type="button" className={s.frame} style={{ "--frame-ratio": aspectRatio } as CSSProperties}
      disabled={locked} data-cover-crop-frame="strip" aria-label="Переместить и масштабировать фото в рамке" aria-describedby={hint}
      onErrorCapture={() => { cancel(); setFailed(true); }}
      onPointerDown={begin} onPointerMove={event => drag(event)} onPointerUp={event => drag(event, true)}
      onPointerCancel={cancel} onLostPointerCapture={cancel}
      onKeyDown={event => {
        if (event.key === "Escape") return cancel();
        if (event.ctrlKey || event.metaKey || event.altKey || gesture.current) return;
        const step = event.shiftKey ? 24 : 6;
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        const zoom = event.key === "+" ? 10 : event.key === "-" ? -10 : 0;
        if (!dx && !dy && !zoom) return;
        event.preventDefault();
        adjust(dx, dy, zoom);
      }}>
      {preview({ src, crop: current })}
      {!locked && !draft && <span className={s.grip} aria-hidden="true"><Move size={17}/></span>}
    </button>
    <div className={s.zoom} role="group" aria-label="Масштаб фото">
      <button type="button" data-crop-zoom-step="-1" aria-label="Уменьшить фото"
        disabled={locked || !!draft || percent <= 100} onClick={() => adjust(0, 0, -10)}><Minus size={20} aria-hidden/></button>
      <output aria-live="off">{percent}%</output>
      <button type="button" data-crop-zoom-step="1" aria-label="Увеличить фото"
        disabled={locked || !!draft || percent >= 300} onClick={() => adjust(0, 0, 10)}><Plus size={20} aria-hidden/></button>
      <button type="button" className={s.reset} data-crop-reset="" aria-label="Сбросить кадр" disabled={locked || !!draft || centered}
        onClick={() => update(centeredCrop)}><RotateCcw size={15} aria-hidden/><span>Сбросить</span></button>
    </div>
    <p id={hint} className={s.hint}>{failed ? "Фото не открылось. Замените снимок."
      : "Двигайте фото пальцем, мышью или стрелками. Масштаб меняйте двумя пальцами или кнопками + и −."}</p>
    <span className={s.status} role="status">Масштаб {Math.round(cropZoom(crop) * 100)}%.
      Положение по горизонтали {Math.round(crop.x * 100)}%, по вертикали {Math.round(crop.y * 100)}%.</span>
  </>;
}

export function StripEditor({ busy, change, device, setDevice, showCrop, renderEmpty }: {
  busy: boolean; change: Change; device: CoverDevice; setDevice: (device: CoverDevice) => void;
  showCrop: () => void;
  renderEmpty: (onPick: (files: File[]) => void) => ReactNode;
}) {
  const v = useWeddingStore();
  const [selected, setSelected] = useState(0);
  const vow = v.photoComposer?.edition === "VOW";
  const limit = designPreset(v.photoComposer?.edition).coverLimit;
  const primary = [v.heroImageDesktop, v.coverPhoto, v.heroImageMobile].find(isCoverPhoto);
  const sources = [primary, ...(v.stripPhotos ?? [])];
  const crops = sources.map((_, i) => v.photoComposer?.stripCrops?.[i] ?? centeredCrop);
  const frames = sources.flatMap((src, slot) => src ? [{ src, slot, crop: crops[slot] }] : []);
  const index = Math.max(0, Math.min(selected, frames.length - 1));
  const active = frames[index];

  function select(index: number) {
    setSelected(index);
    showCrop();
  }

  function commit(next: Frame[], focus: number) {
    useWeddingStore.setState(state => {
      if (state.siteId !== v.siteId || !state.photoComposer || state.photoComposer.edition !== v.photoComposer?.edition || limit <= 1) return state;
      const first = next[0]?.src ?? null;
      return {
        ...(first !== primary && {
          heroImageDesktop: first, coverPhoto: null, heroImageMobile: null,
          coverFocusDesktop: null, coverFocusMobile: null, casketCrop: undefined, casketMobileCrop: undefined,
        }),
        stripPhotos: next.slice(1).map(item => item.src),
        photoComposer: { ...state.photoComposer, stripCrops: next.map(item => item.crop),
          ...(first !== primary && { cropDesktop: centeredCrop, cropMobile: centeredCrop }) },
      };
    });
    select(Math.max(0, focus));
  }

  function upload(files: File[], replace = false) {
    if (!files.length) return;
    const start = replace ? index : frames.length;
    void change(async () => {
      if (start + files.length > limit) throw Error("На обложке помещается до трёх фото. Сейчас можно добавить ещё " + (limit-start) + ".");
      files.forEach(checkPhotoFile);
      const next: Frame[] = [...frames];
      for (const [i,file] of files.entries()) {
        next[start+i] = { src: await imageToDataUrl(file, 1600, 1_150_000), crop: centeredCrop };
      }
      return next;
    }, next => commit(next, start), "Обложка сохранена.");
  }

  function pick(replace: boolean) {
    return <label className={s.pick}><ImagePlus size={18}/>{replace ? "Заменить" : "Добавить фото"}
      <input type="file" multiple={!replace} accept={photoMimeTypes} disabled={busy}
        data-testid={replace ? "replace-frame" : "cover-photo-input"}
        onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          upload(files, replace);
        }}/>
    </label>;
  }
  function move(to: number) {
    const next = [...frames];
    next.splice(index, 1);
    next.splice(to, 0, active);
    void change(async () => next, result => commit(result, to), "Порядок сохранён.");
  }
  const aspectRatio = vow ? coverFrame("VOW", device).aspectRatio : frames.length === 3 ? ".86" : "1";
  return <section className={s.editor} data-vow={vow ? device : undefined} data-multiple={frames.length > 1 || undefined} aria-label="Обложка приглашения">
    {!active ? renderEmpty(upload) : <>
      <strong>{vow ? "История в кадрах" : "Фотополоска"} · {frames.length} из {limit}</strong>
      {vow && <p className={s.hint}>Для истории с репликами: сначала невеста, затем жених и в конце вы вдвоём.</p>}
      <div className={s.row}>
        {frames.map((frame,i) => <button key={i} type="button" className={s.thumb} disabled={busy}
          aria-pressed={i===index} aria-label={"Кадр "+(i+1)} onClick={() => select(i)}>{preview(frame)}</button>)}
        {frames.length < limit && pick(false)}
      </div>
      {vow && <>
        <div className={s.row} role="group" aria-label="Предпросмотр кадра">
          <button type="button" aria-pressed={device==="mobile"} onClick={()=>setDevice("mobile")}>Телефон</button>
          <button type="button" aria-pressed={device==="desktop"} onClick={()=>setDevice("desktop")}>Компьютер</button>
        </div>
        <p className={s.hint}>Масштаб и положение общие. На телефоне границы снимка зависят от высоты экрана.</p>
      </>}
      <StripCrop key={device + ":" + index + ":" + active.src} frame={active} aspectRatio={aspectRatio} busy={busy}
        update={crop => {
          if (!v.photoComposer) return;
          const stripCrops = crops.map((value, i) => i === active.slot ? crop : value);
          v.setPhotoComposer({ ...v.photoComposer, stripCrops });
        }}/>
      <div className={s.row}>
        {frames.length>1 && <>
          <button type="button" disabled={busy || !index} aria-label="Кадр раньше" onClick={()=>move(index-1)}><ArrowLeft size={18}/></button>
          <button type="button" disabled={busy || index===frames.length-1} aria-label="Кадр позже" onClick={()=>move(index+1)}><ArrowRight size={18}/></button>
        </>}
        {pick(true)}
        <button type="button" disabled={busy} aria-label="Удалить кадр" onClick={()=>void change(
          async () => frames.filter((_,i)=>i!==index), next => commit(next,Math.min(index,next.length-1)), "Кадр удалён."
        )}><Trash2 size={18}/></button>
      </div>
    </>}
    {vow && frames.length === 3 && <>
      {["Слова невесты", "Слова жениха"].map((label, i) =>
        <label key={label} className={s.line}>{label}
          <input type="text" maxLength={vowLineLimit} disabled={busy} placeholder="Необязательно"
            value={v.photoComposer?.vowLines?.[i] ?? ""} onChange={event => {
              if (!v.photoComposer) return;
              const vowLines: [string, string] = v.photoComposer.vowLines ? [...v.photoComposer.vowLines] : ["", ""];
              vowLines[i] = event.currentTarget.value;
              v.setPhotoComposer({ ...v.photoComposer, vowLines });
            }}/>
        </label>)}
      <p className={s.hint}>По одной фразе к первым двум портретам, до {vowLineLimit} знаков без кавычек.</p>
    </>}
  </section>;
}
