"use client";

import { Minus, Monitor, Move, Plus, RotateCcw, Smartphone } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState, type PointerEvent } from "react";
import {
  centeredCrop, coverFrameRatio, cropFit, cropOverflow, cropPosition, cropZoom,
  photoPalettes, wholePhotoCrop, type CoverCrop, type Point,
} from "@/features/constructor/lib/photo-composer";
import s from "./cover-crop-editor.module.css";

type Device = keyof typeof coverFrameRatio;
type Palette = keyof typeof photoPalettes;
type Gesture = { id: number; left: number; top: number; point: CoverCrop; overflow: Point };
const clamp = (n: number) => Math.min(1, Math.max(0, n));

function Frame({ photo, device, value, palette, disabled, update }: {
  photo: string; device: Device; value?: CoverCrop; palette: Palette;
  disabled: boolean; update: (p: CoverCrop) => void;
}) {
  const img = useRef<HTMLImageElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const zooming = useRef(false);
  const pendingZoom = useRef<CoverCrop | null>(null);
  const [draft, setDraft] = useState<CoverCrop | null>(null);
  const [failed, setFailed] = useState(false);
  const hint = useId();
  const current = value ?? centeredCrop;
  const preview = draft ?? current;
  const position = cropPosition(preview);
  const percent = Math.round(cropZoom(preview) * 100);
  const contained = cropFit(preview) === "contain";
  const whole = contained && percent === 100;
  const colors = photoPalettes[palette];
  const locked = disabled || failed;

  function overflow(crop: CoverCrop) {
    const source = img.current;
    const frame = source?.parentElement?.getBoundingClientRect();
    return frame && source
      ? cropOverflow(frame.width, frame.height, source.naturalWidth, source.naturalHeight, crop)
      : { x: 0, y: 0 };
  }

  function zoomTo(amount: number) {
    const zoom = Math.min(300, Math.max(100, amount)) / 100;
    const next = { ...current, zoom };
    // A zoomed-out picture must return to the middle of any letterboxed axis.
    const extra = overflow(next);
    if (!extra.x) next.x = .5;
    if (!extra.y) next.y = .5;
    if (!zooming.current) return update(next);
    // Keep motion local to this frame. Commit one edit, not one per pixel.
    pendingZoom.current = next;
    setDraft(next);
  }

  function finishZoom() {
    if (!zooming.current) return;
    zooming.current = false;
    const next = pendingZoom.current;
    pendingZoom.current = null;
    setDraft(null);
    if (next && !locked && next.zoom !== cropZoom(current)) update(next);
  }

  function cancel(event: PointerEvent<HTMLButtonElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    setDraft(null);
  }

  function move(event: PointerEvent<HTMLButtonElement>, commit: boolean) {
    const start = gesture.current;
    if (start?.id !== event.pointerId) return;
    const delta = { x: event.clientX - start.left, y: event.clientY - start.top };
    const axis = (key: keyof Point) => start.overflow[key] > 1
      ? clamp(start.point[key] - delta[key] / start.overflow[key]) : start.point[key];
    const next = { ...start.point, x: axis("x"), y: axis("y") };
    if (!commit) return setDraft(next);
    cancel(event);
    if (!locked && (next.x !== current.x || next.y !== current.y)) update(next);
  }

  return <>
    <div className={s.modes} role="group" aria-label="Как разместить фото">
      <button type="button" disabled={locked} aria-pressed={contained} data-crop-fit="CONTAIN"
        onClick={() => update(wholePhotoCrop)}>Целиком</button>
      <button type="button" disabled={locked} aria-pressed={!contained} data-crop-fit="COVER"
        onClick={() => update({ ...centeredCrop, fit: "COVER", zoom: 1 })}>Заполнить экран</button>
    </div>
    <div className={s.zoom} role="group" aria-label="Масштаб фото">
      <button type="button" data-crop-zoom-step="-1" aria-label="Уменьшить фото"
        disabled={locked || percent <= 100} onClick={() => zoomTo(percent - 10)}>
        <Minus size={20} aria-hidden="true" />
      </button>
      <input type="range" min={100} max={300} step={5} value={percent}
        disabled={locked} data-crop-zoom="" aria-label="Масштаб фото" aria-valuetext={percent + "%"}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          zooming.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onKeyDown={() => { zooming.current = true; }}
        onChange={event => zoomTo(event.currentTarget.valueAsNumber)}
        onPointerUp={finishZoom} onPointerCancel={finishZoom} onLostPointerCapture={finishZoom}
        onKeyUp={finishZoom} onBlur={finishZoom} />
      <button type="button" data-crop-zoom-step="1" aria-label="Увеличить фото"
        disabled={locked || percent >= 300} onClick={() => zoomTo(percent + 10)}>
        <Plus size={20} aria-hidden="true" />
      </button>
      <output>{percent}%</output>
    </div>
    <button className={s.frame} type="button" disabled={locked}
      data-cover-crop-frame={device} data-whole={whole}
      aria-label="Подвинуть фото внутри рамки" aria-describedby={hint}
      style={{
        aspectRatio: coverFrameRatio[device],
        background: `radial-gradient(ellipse at 68% 0, color-mix(in srgb, ${colors.surface} 38%, transparent), transparent 78%), ${colors.gradient}`,
      }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || gesture.current || zooming.current || whole) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = { id: event.pointerId, left: event.clientX, top: event.clientY,
          point: current, overflow: overflow(current) };
      }}
      onPointerMove={event => move(event, false)} onPointerUp={event => move(event, true)}
      onPointerCancel={cancel} onLostPointerCapture={cancel}
      onKeyDown={(event) => {
        const shift = event.shiftKey ? .2 : .05;
        const axis = event.key === "ArrowLeft" || event.key === "ArrowRight" ? "x"
          : event.key === "ArrowUp" || event.key === "ArrowDown" ? "y" : null;
        if (!axis || gesture.current) return;
        event.preventDefault();
        if (overflow(current)[axis] < 1) return;
        const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? 1 : -1;
        const next = clamp(current[axis] + shift * direction);
        if (next !== current[axis]) update({ ...current, [axis]: next });
      }}>
      <Image ref={img} src={photo} alt="Ваше фото внутри рамки первого экрана" fill unoptimized draggable={false}
        onError={() => setFailed(true)} style={{
          objectFit: cropFit(preview), objectPosition: position,
          transformOrigin: position, transform: `scale(${cropZoom(preview)})`,
        }} />
      {!whole && !failed && <span className={s.grip} aria-hidden="true"><Move size={17} /></span>}
    </button>
    <div className={s.note}>
      <p id={hint}>{failed ? "Фото не открылось. Загрузите его ещё раз."
        : whole ? "Виден весь снимок. Приблизьте его, чтобы выбрать фрагмент."
        : "Подвиньте фото пальцем, мышью или стрелками. Края могут обрезаться."}</p>
      {!failed && <button type="button" className={s.command} data-crop-reset=""
        disabled={disabled || (value?.x === .5 && value.y === .5 && percent === 100)}
        onClick={() => update(value ? { ...value, ...centeredCrop, zoom: 1 } : centeredCrop)}>
        <RotateCcw size={15} aria-hidden="true" />{value ? "Сбросить" : "Применить кадр"}
      </button>}
    </div>
  </>;
}

export function CoverCropEditor({ desktop, mobile, values, disabled, onChange }: {
  desktop: string | null; mobile: string | null;
  values: { cropMobile?: CoverCrop; cropDesktop?: CoverCrop; palette?: Palette };
  disabled: boolean; onChange: (device: Device, p: CoverCrop) => void;
}) {
  const [device, setDevice] = useState<Device>("mobile");
  const photo = device === "mobile" ? mobile || desktop : desktop || mobile;
  if (!photo) return null;
  return <div className={s.editor} role="group" aria-label="Кадр первого экрана">
    <p className={s.caption}>{desktop && mobile && desktop !== mobile
      ? "Для телефона и компьютера выбраны разные фото."
      : "Одно фото для обоих экранов. Кадр для каждого настраивается отдельно."}</p>
    <div className={s.devices} role="group" aria-label="Размер кадра">
      <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>
        <Smartphone size={16} aria-hidden="true" /> Телефон
      </button>
      <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>
        <Monitor size={16} aria-hidden="true" /> Компьютер
      </button>
    </div>
    <Frame key={device + ":" + photo} photo={photo} device={device} palette={values.palette ?? "IVORY"}
      value={values[device === "mobile" ? "cropMobile" : "cropDesktop"]}
      update={p => onChange(device, p)} disabled={disabled} />
  </div>;
}
