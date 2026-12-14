"use client";

import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { CoverFocus } from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import s from "./cover-focus-editor.module.css";

type Point = Pick<CoverFocus, "x" | "y">;
type Gesture = {
  id: number;
  start: Point;
  original: CoverFocus | null;
  mode: string;
};

const clamp = (n: number, max = 1) => Math.max(0, Math.min(n, max));
const percent = (n: number) => Math.round(n * 100) + "%";
const initial = { x: .22, y: .25, width: .56, height: .3 };

function point(event: PointerEvent<HTMLButtonElement>): Point {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  return { x: clamp((event.clientX - left) / width), y: clamp((event.clientY - top) / height) };
}

function move(box: CoverFocus, x: number, y: number): CoverFocus {
  return { ...box, x: clamp(x, 1 - box.width), y: clamp(y, 1 - box.height) };
}

function adjust({ start, original, mode }: Gesture, end: Point): CoverFocus | null {
  let { x, y } = start;
  if (original && mode !== "draw") {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (!dx && !dy) return original;
    if (mode === "move") return move(original, original.x + dx, original.y + dy);
    // Measure drag distance from the finger, not the corner's larger hit area.
    const west = mode.endsWith("w");
    const north = mode.startsWith("n");
    x = original.x + (west ? original.width : 0);
    y = original.y + (north ? original.height : 0);
    end = {
      x: clamp(original.x + (west ? 0 : original.width) + dx),
      y: clamp(original.y + (north ? 0 : original.height) + dy),
    };
  }
  const width = Math.abs(end.x - x);
  const height = Math.abs(end.y - y);
  if (width < .03 || height < .03) {
    // A tap creates or repositions a useful starting box, never a zero-area mark.
    if (mode !== "draw" || width >= .03 || height >= .03) return original;
    const box = original ?? initial;
    return move(box, x - box.width / 2, y - box.height / 2);
  }
  return { x: Math.min(x, end.x), y: Math.min(y, end.y), width, height };
}

function PhotoSurface({ photo, value, onChange }: {
  photo: string;
  value: CoverFocus | null;
  onChange: (focus: CoverFocus | null) => void;
}) {
  const hint = useId();
  const gesture = useRef<Gesture | null>(null);
  const [ratio, setRatio] = useState<number>();
  const [draft, setDraft] = useState<CoverFocus | null>(null);
  // Keep the hint in place on blur: collapsing between pointerdown and click
  // would move the photo actions out from under the pointer.
  const [showKeys, setShowKeys] = useState(false);
  const box = draft ?? value;

  function cancel() {
    gesture.current = null;
    setDraft(null);
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    const handle = (event.target as HTMLElement).closest<HTMLElement>("[data-handle]");
    gesture.current = {
      id: event.pointerId, start: point(event), original: value,
      mode: handle?.dataset.handle ?? "draw",
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function update(event: PointerEvent<HTMLButtonElement>, commit = false) {
    if (gesture.current?.id !== event.pointerId) return;
    const next = adjust(gesture.current, point(event));
    if (!commit) return setDraft(next);
    cancel();
    if (next !== value) onChange(next);
  }

  function onKey(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (key === "Escape") return cancel();
    if (gesture.current) return;
    if (key !== "Tab") setShowKeys(true);
    if (key === "Delete" || key === "Backspace") {
      event.preventDefault();
      if (value) onChange(null);
      return;
    }
    const dx = key === "ArrowLeft" ? -.01 : key === "ArrowRight" ? .01 : 0;
    const dy = key === "ArrowUp" ? -.01 : key === "ArrowDown" ? .01 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    const b = value ?? initial;
    onChange(event.shiftKey ? {
      ...b,
      width: Math.min(1 - b.x, Math.max(.03, b.width + dx)),
      height: Math.min(1 - b.y, Math.max(.03, b.height + dy)),
    } : move(b, b.x + dx, b.y + dy));
  }

  return (
    <>
      {ratio === 0 ? <p role="alert">Фото не открылось. Загрузите его ещё раз.</p> : (
        <div className={s.mat}>
          <button type="button" className={s.surface} data-testid="cover-focus-surface"
            style={{ aspectRatio: ratio || 1.5, maxWidth: "calc(var(--cap) * " + (ratio || 1.5) + ")" }}
            disabled={!ratio} aria-label="Отметить лица на фото" aria-describedby={hint}
            onPointerDown={start} onPointerMove={(event) => update(event)}
            onPointerUp={(event) => update(event, true)}
            onLostPointerCapture={(event) => { if (gesture.current?.id === event.pointerId) cancel(); }}
            onPointerCancel={cancel} onKeyDown={onKey}
            onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setShowKeys(true); }}
            onClick={(event) => { if (!event.detail && !value) onChange(initial); }}>
            <Image src={photo} alt="Ваше фото на обложке" fill unoptimized draggable={false}
              onLoad={({ currentTarget: img }) => setRatio(img.naturalWidth / img.naturalHeight)}
              onError={() => setRatio(0)} />
            {box && ratio && (
              <span className={s.rectangle} data-testid="cover-focus-rect" data-handle="move" aria-hidden
                style={{ left: box.x * 100 + "%", top: box.y * 100 + "%",
                  width: box.width * 100 + "%", height: box.height * 100 + "%" }}>
                {["nw", "ne", "sw", "se"].map((corner) => (
                  <span key={corner} className={s.corner} data-handle={corner}/>
                ))}
              </span>
            )}
          </button>
          <span className={s.keyboard} id={hint} data-visible={showKeys}>
            <span role="status" aria-atomic="true">{value
              ? "Отступ слева " + percent(value.x) + ", сверху " + percent(value.y) +
                ". Ширина " + percent(value.width) + ", высота " + percent(value.height) + "."
              : "Рамка не задана."}</span>{" "}
            {value ? "Стрелки перемещают рамку, Shift со стрелками меняет размер. Delete убирает рамку."
              : "Нажмите Enter, чтобы добавить рамку."}
          </span>
        </div>
      )}
      <div className={s.caption}>
        <p>{value ? "Двигайте рамку или тяните за угол. Гости её не увидят." :
          "Обведите оба лица одной рамкой, чтобы текст их не перекрывал."}</p>
        {value && <button type="button" data-testid="cover-focus-reset" onClick={() => onChange(null)}>
          Убрать рамку
        </button>}
      </div>
    </>
  );
}

export function CoverFocusEditor({ desktop, mobile, useMobile, onSelect }: {
  desktop: string | null;
  mobile: string | null;
  useMobile: boolean;
  onSelect: (phone: boolean) => void;
}) {
  const v = useWeddingStore();
  const photo = useMobile ? mobile : desktop;
  if (!photo) return null;

  return (
    <div className={s.editor} data-testid={desktop && mobile ? undefined : useMobile ? "mobile-photo-preview" : "cover-photo-preview"}>
      {desktop && mobile && (
        <div className={s.sources} role="group" aria-label="Какой снимок редактировать">
          <button type="button" data-testid="cover-focus-desktop" aria-pressed={!useMobile}
            onClick={() => onSelect(false)}>
            <span data-testid="cover-photo-preview"><Image src={desktop} width={30} height={36} unoptimized alt="" /></span>
            Основное фото
          </button>
          <button type="button" data-testid="cover-focus-mobile" aria-pressed={useMobile}
            onClick={() => onSelect(true)}>
            <span data-testid="mobile-photo-preview"><Image src={mobile} width={30} height={36} unoptimized alt="" /></span>
            Для телефона
          </button>
        </div>
      )}
      <PhotoSurface key={photo} photo={photo}
        value={(useMobile ? v.coverFocusMobile : v.coverFocusDesktop) ?? null}
        onChange={(focus) => {
          if (focus && v.coverLayout === undefined) v.setCoverLayout("AUTO");
          if (useMobile) v.setCoverFocusMobile(focus);
          else v.setCoverFocusDesktop(focus);
        }} />
    </div>
  );
}
