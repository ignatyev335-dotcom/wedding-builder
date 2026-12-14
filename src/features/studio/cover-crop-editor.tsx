"use client";

import { Monitor, Move, Smartphone } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState, type PointerEvent } from "react";
import { centeredCrop, coverFrameRatio, cropPosition, type Point } from "@/features/constructor/lib/photo-composer";
import s from "./cover-crop-editor.module.css";

type Device = keyof typeof coverFrameRatio;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
type Gesture = { id: number; left: number; top: number; point: Point; overflow: Point };

function Frame({ photo, device, value, disabled, update }: {
  photo: string; device: Device; value?: Point; disabled: boolean; update: (p: Point) => void;
}) {
  const img = useRef<HTMLImageElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [draft, setDraft] = useState<Point | null>(null);
  const [failed, setFailed] = useState(false);
  const hint = useId();
  const current = value ?? centeredCrop;

  function overflow(frame: HTMLButtonElement): Point {
    const { width, height } = frame.getBoundingClientRect();
    const w = img.current?.naturalWidth || 0, h = img.current?.naturalHeight || 0;
    if (!w || !h) return { x: 0, y: 0 };
    const scale = Math.max(width / w, height / h);
    return { x: Math.max(0, scale * w - width), y: Math.max(0, scale * h - height) };
  }

  function cancel(event: PointerEvent<HTMLButtonElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    setDraft(null);
  }

  function move(event: PointerEvent<HTMLButtonElement>, commit: boolean) {
    const start = gesture.current;
    if (start?.id !== event.pointerId) return;
    // CSS object-position is the fraction of the overflow, not of the image.
    const delta = { x: event.clientX - start.left, y: event.clientY - start.top };
    const axis = (key: keyof Point) => start.overflow[key] > 1
      ? clamp(start.point[key] - delta[key] / start.overflow[key]) : start.point[key];
    const next = { x: axis("x"), y: axis("y") };
    if (!commit) return setDraft(next);
    cancel(event);
    if (next.x !== current.x || next.y !== current.y) update(next);
  }

  return <>
    <button className={s.frame} type="button" disabled={disabled || failed}
      data-cover-crop-frame={device} aria-label="Подвинуть фото внутри рамки" aria-describedby={hint}
      style={{ aspectRatio: coverFrameRatio[device] }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || gesture.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = { id: event.pointerId, left: event.clientX, top: event.clientY,
          point: current, overflow: overflow(event.currentTarget) };
      }}
      onPointerMove={event => move(event, false)} onPointerUp={event => move(event, true)}
      onPointerCancel={cancel} onLostPointerCapture={cancel}
      onKeyDown={(event) => {
        const shift = event.shiftKey ? .2 : .05;
        const axis = event.key === "ArrowLeft" || event.key === "ArrowRight" ? "x"
          : event.key === "ArrowUp" || event.key === "ArrowDown" ? "y" : null;
        if (!axis || gesture.current) return;
        event.preventDefault();
        if (overflow(event.currentTarget)[axis] < 1) return;
        const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? 1 : -1;
        const next = clamp(current[axis] + shift * direction);
        if (next !== current[axis]) update({ ...current, [axis]: next });
      }}>
      <Image ref={img} src={photo} alt="Ваше фото внутри рамки первого экрана" fill unoptimized draggable={false}
        onError={() => setFailed(true)} style={{ objectPosition: cropPosition(draft ?? current) }} />
      <span className={s.grip} aria-hidden="true"><Move size={17} /></span>
    </button>
    <div className={s.note}>
      <p id={hint}>{failed ? "Фото не открылось. Загрузите его ещё раз."
        : "Подвиньте фото пальцем, мышью или стрелками. Размер рамки не меняется."}</p>
      {!failed && <button type="button" className={s.command}
        disabled={disabled || (value?.x === .5 && value.y === .5)} onClick={() => update(centeredCrop)}>
        {value ? "По центру" : "Применить кадр"}
      </button>}
    </div>
  </>;
}

export function CoverCropEditor({ desktop, mobile, values, disabled, onChange }: {
  desktop: string | null; mobile: string | null;
  values: { cropMobile?: Point; cropDesktop?: Point };
  disabled: boolean; onChange: (device: Device, p: Point) => void;
}) {
  const [device, setDevice] = useState<Device>("mobile");
  const photo = (device === "mobile" ? mobile || desktop : desktop || mobile);
  if (!photo) return null;
  return <div className={s.editor} aria-label="Кадр первого экрана">
    <div className={s.devices} role="group" aria-label="Размер кадра">
      <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>
        <Smartphone size={16} aria-hidden="true"/> Телефон
      </button>
      <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>
        <Monitor size={16} aria-hidden="true"/> Компьютер
      </button>
    </div>
    <Frame key={device + ":" + photo} photo={photo} device={device}
      value={values[device === "mobile" ? "cropMobile" : "cropDesktop"]}
      update={p => onChange(device, p)} disabled={disabled} />
  </div>;
}
