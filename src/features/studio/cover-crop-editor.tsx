"use client";

import { LemonEdge } from "@/invitations/limonaia/card";
import { MeadowEdge } from "@/invitations/meadow/card";
import { isCanvas, fixedSlug } from "@/invitations/registry";
import { Minus, Monitor, Move, Plus, RotateCcw, Smartphone } from "lucide-react";
import { book } from "@/invitations/russian-book/settings";
import { useStudioCoverDevice } from "./studio-cover-device";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { PhotoComposerCover } from "@/features/constructor/ui/theme/photo-composer-cover";
import { tieredDesignPolicy } from "@/entities/wedding/model";
import Image from "next/image";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import {
  centeredCrop, coverFrameRatio, cropFit, cropOverflow, cropPosition, cropZoom,
  moveCoverCrop, photoPalettes, wholePhotoCrop, type CoverCrop, type Point,
} from "@/features/constructor/lib/photo-composer";
import s from "./cover-crop-editor.module.css";

type Device = keyof typeof coverFrameRatio;
type Palette = keyof typeof photoPalettes;
type FramePointer = PointerEvent<HTMLButtonElement>;
type Gesture = {
  bounds: { left: number; top: number; width: number; height: number; naturalWidth: number; naturalHeight: number };
  pointers: Map<number, Point>;
  touch: boolean;
  start: { center: Point; distance: number };
  origin: CoverCrop;
  latest: CoverCrop;
};

function sample(pointers: Map<number, Point>) {
  const [a, b] = pointers.values();
  if (!b) return { center: a, distance: 0 };
  return {
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

function Frame({ photo, device, value, palette, disabled, update, casket }: {
  casket?: boolean;
  photo: string; device: Device; value?: CoverCrop; palette: Palette;
  disabled: boolean; update: (p: CoverCrop) => void;
}) {
  const { feed } = useStudioCoverDevice();
  useEffect(() => () => feed?.set(null), [feed]);
  const frameRef = useRef<HTMLButtonElement>(null);
  const state = useWeddingStore();
  const composer = state.designPolicy === tieredDesignPolicy && state.currentTheme === "EDITORIAL" ? state.photoComposer : null;
  const gardenMobile = composer?.edition === "GARDEN" && device === "mobile";
  const lemon = composer?.edition === "LIMONAIA";
  const meadow = composer?.edition === "MEADOW";
  const summer = composer?.edition === "ZEMLYANIKA";
  const flash = composer?.edition === "FLASH";
  const glass = composer?.edition === "ORANGERIE";
  const hydrangea = composer?.edition === "HYDRANGEA";
  const blue = composer?.edition === "BLUE";
  const riviera = composer?.edition === "RIVIERA";
  const sea = composer?.edition === "SEA";
  const gesture = useRef<Gesture | null>(null);
  const zooming = useRef(false);
  const pendingZoom = useRef<CoverCrop | null>(null);
  const [draft, setDraft] = useState<CoverCrop | null>(null);
  const [failed, setFailed] = useState(false);
  const hint = useId();
  const current = value ?? centeredCrop;
  const preview = draft ?? current;
  const nameMode = blue ? { onPhoto: current.onPhoto } : {};
  const blueRatio = preview.onPhoto ? (device==="mobile" ? "316 / 464" : "1216 / 463") : (device==="mobile" ? "5 / 4" : "1.6");
  const position = cropPosition(preview);
  const percent = Math.round(cropZoom(preview) * 100);
  const contained = cropFit(preview) === "contain";
  const whole = contained && cropZoom(preview) === 1;
  const colors = photoPalettes[palette];
  const locked = disabled || failed;

  function previewCrop(next: CoverCrop | null) {
    setDraft(next);
    feed?.set(next ? { device, patch: { [device === "mobile" ? "cropMobile" : "cropDesktop"]: next } } : null);
  }

  function overflow(crop: CoverCrop) {
    const source = frameRef.current?.querySelector("img");
    const frame = frameRef.current?.getBoundingClientRect();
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
    // Mirror motion without committing a draft edit on each pointer event.
    pendingZoom.current = next;
    previewCrop(next);
  }

  function clearZoom() {
    zooming.current = false;
    pendingZoom.current = null;
    previewCrop(null);
  }

  function finishZoom() {
    if (!zooming.current) return;
    const next = pendingZoom.current;
    if (next && !locked && next.zoom !== cropZoom(current)) update(next);
    clearZoom();
  }

  function cancelZoom() {
    if (zooming.current) clearZoom();
  }

  function begin(event: FramePointer) {
    const source = frameRef.current?.querySelector("img");
    const active = gesture.current;
    const touch = event.pointerType === "touch";
    if (locked || zooming.current || !source?.naturalWidth || !source.naturalHeight || event.button !== 0) return;
    if (active ? !touch || !active.touch || active.pointers.size >= 2 : !event.isPrimary) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const bounds = active?.bounds ?? { left, top, width, height,
      naturalWidth: source.naturalWidth, naturalHeight: source.naturalHeight };
    const pointers = active?.pointers ?? new Map<number, Point>();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    const origin = active?.latest ?? current;
    gesture.current = { bounds, pointers, touch, start: sample(pointers), origin, latest: origin };
  }

  function cancel(event: FramePointer) {
    if (!gesture.current?.pointers.has(event.pointerId)) return;
    gesture.current = null;
    previewCrop(null);
  }

  function move(event: FramePointer, release: boolean) {
    const active = gesture.current;
    if (!active?.pointers.has(event.pointerId)) return;
    const { pointers, bounds, origin, start } = active;
    pointers.set(event.pointerId, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    const { center, distance } = sample(pointers);
    const next = moveCoverCrop(origin, bounds, start.center, center, start.distance ? distance / start.distance : 1);
    active.latest = next;
    if (release) {
      pointers.delete(event.pointerId);
      if (!pointers.size) {
        gesture.current = null;
        previewCrop(null);
        if (!locked && (next.x !== current.x || next.y !== current.y || cropZoom(next) !== cropZoom(current))) {
          update(next);
        }
        return;
      }
      // Continue panning with the remaining finger without jumping or saving twice.
      active.start = sample(pointers);
      active.origin = next;
    }
    previewCrop(next);
  }

  return <>
    {blue && <div className={s.modes} role="group" aria-label="Расположение имён">
      <button type="button" disabled={locked} aria-pressed={!current.onPhoto} onClick={()=>update({...current,onPhoto:false})}>Имена отдельно</button>
      <button type="button" disabled={locked} aria-pressed={!!current.onPhoto} onClick={()=>update({...current,onPhoto:true})}>Имена на фото</button>
    </div>}
    <div className={s.modes} role="group" aria-label="Как разместить фото">
      <button type="button" disabled={locked} aria-pressed={contained} data-crop-fit="CONTAIN"
        onClick={() => update({ ...wholePhotoCrop, ...nameMode })}>Целиком</button>
      <button type="button" disabled={locked} aria-pressed={!contained} data-crop-fit="COVER"
        onClick={() => update({ ...centeredCrop, ...nameMode, fit: "COVER", zoom: 1 })}>{casket ? "По рамке" : "Заполнить экран"}</button>
    </div>
    <div className={s.zoom} role="group" aria-label="Масштаб фото">
      <button type="button" data-crop-zoom-step="-1" aria-label="Уменьшить фото"
        disabled={locked || percent <= 100} onClick={() => zoomTo(percent - 10)}>
        <Minus size={20} aria-hidden="true" />
      </button>
      <input type="range" min={100} max={300} step={1} value={percent}
        disabled={locked} data-crop-zoom="" aria-label="Масштаб фото" aria-valuetext={percent + "%"}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || gesture.current) return;
          zooming.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onKeyDown={event => {
          if (gesture.current) return;
          zooming.current = true;
          if (!["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown"].includes(event.key)) return;
          event.preventDefault();
          zoomTo(percent + (event.key === "ArrowRight" || event.key === "ArrowUp" ? 5 : -5));
        }}
        onChange={event => { if (!gesture.current) zoomTo(event.currentTarget.valueAsNumber); }}
        onPointerUp={finishZoom} onPointerCancel={cancelZoom} onLostPointerCapture={cancelZoom}
        onKeyUp={finishZoom} onBlur={finishZoom} />
      <button type="button" data-crop-zoom-step="1" aria-label="Увеличить фото"
        disabled={locked || percent >= 300} onClick={() => zoomTo(percent + 10)}>
        <Plus size={20} aria-hidden="true" />
      </button>
      <output>{percent}%</output>
    </div>
    <button className={s.frame} ref={frameRef} type="button" disabled={locked}
      onErrorCapture={() => setFailed(true)}
      data-cover-crop-frame={device} data-whole={whole}
      aria-label="Переместить и масштабировать фото в рамке" aria-describedby={hint}
      style={{
        borderRadius: riviera ? (device==="mobile" ? "50% 50% 0 0 / 35% 35% 0 0" : "50% 50% 0 0 / 36% 36% 0 0") : summer ? "49%" : undefined,
        aspectRatio: hydrangea ? (device==="mobile" ? "510 / 530" : "866 / 575") : blue ? blueRatio : riviera ? (device==="mobile" ? "388 / 568" : "384 / 357") : composer?.edition==="SWEET" || composer?.edition==="VINYL" ? "1" : composer?.edition==="SVET" ? (device==="mobile" ? "100 / 124" : "52 / 51") : composer?.edition==="WIND" ? (device==="mobile" ? "1" : "79 / 59.6") : (composer?.edition==="MINIMAL" || isCanvas(composer?.edition)) ? "4 / 5" : composer?.edition==="PAPER" ? "1.26" : summer ? "4 / 5" : casket ? book.portraitRatio : lemon ? (device==="mobile" ? "5 / 6" : "6 / 5") : meadow ? (device==="mobile" ? "1 / 1.16" : "1.2 / 1") : flash ? (device==="mobile" ? "1 / 1.12" : "1.64 / 1") : glass ? (device==="mobile" ? "1 / 1.16" : "1.8582 / 1") : sea ? (device === "mobile" ? "100 / 124" : "1.728 / 1") : gardenMobile ? "100 / 135" : coverFrameRatio[device],
        background: casket ? "#27120c" : `radial-gradient(ellipse at 68% 0, color-mix(in srgb, ${colors.surface} 38%, transparent), transparent 78%), ${colors.gradient}`,
      }}
      onPointerDown={begin}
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
      {composer && !fixedSlug(composer.edition) && value ? <PhotoComposerCover compact framing plainCaption mobileComposition
        slug="in-frame" first={state.partnerOneName.trim()} second={state.partnerTwoName.trim()}
        weddingDate={state.weddingDate} language={state.language} coverFont={state.coverFont}
        venueName={state.moduleVisibility.MAP && state.platformContent.mapEnabled && state.venueName !== "Место проведения" ? state.venueName : undefined}
        device={device} photo={photo}
        settings={{ ...composer, [device === "mobile" ? "cropMobile" : "cropDesktop"]: preview }}/> : <>
      {contained && !failed && <span className={s.wash} style={{ backgroundImage: `url(${JSON.stringify(photo)})` }}/>}
      <Image src={photo} alt="Ваше фото внутри рамки первого экрана" fill unoptimized draggable={false}
        style={{
          objectFit: cropFit(preview), objectPosition: position, filter:flash?"grayscale(1)":undefined,
          transformOrigin: position, transform: `scale(${cropZoom(preview)})`,
        }} />
      </>}
      {hydrangea && <span aria-hidden="true" data-lace-window="" style={{
        position:"absolute",inset:0,pointerEvents:"none",
        background:device==="mobile" ? "url(/invitations/hydrangea/lace.webp) center top / 100% auto no-repeat"
          : "url(/invitations/hydrangea/wide.webp) right top / 177.37% auto no-repeat",
      }}/>}
      {riviera && <span aria-hidden="true" data-arch-window="" style={{
        position:"absolute",inset:0,pointerEvents:"none",borderRadius:"inherit",boxShadow:"inset 0 0 0 3px #bb843d",
      }}/>}
      {composer?.edition==="SWEET" && <span data-cake-window="" aria-hidden="true" style={{
        position:"absolute",left:"-33.333%",top:"-27%",width:"166.667%",height:"166.667%",
        pointerEvents:"none",background:"url(/invitations/sweet/cake.webp) center/100% no-repeat",
      }}/>}
      {composer?.edition==="PAPER" && <Image alt="" src="/invitations/paper/arch.webp" fill unoptimized draggable={false} style={{pointerEvents:"none"}}/>}
      {lemon && <LemonEdge desktop={device==="desktop"}/>}
      {meadow && <>
        <MeadowEdge desktop={device==="desktop"}/>
        {device==="mobile" ? <Image alt="" src="/invitations/meadow/poppy.webp" width={587} height={624}
          unoptimized draggable={false} style={{position:"absolute",top:"85.345%",left:"-5%",width:"33%",height:"auto",transform:"rotate(-20deg)"}}/>
          : <Image alt="" src="/invitations/meadow/grass.webp" width={1747} height={230}
            unoptimized draggable={false} style={{position:"absolute",bottom:"-2%",right:"-3.45%",width:"179.31%",maxWidth:"none",height:"24%"}}/>}
      </>}
      {glass && device === "mobile" && <Image alt="" src="/invitations/orangerie/rim.webp" width={1531} height={668}
        unoptimized draggable={false} style={{position:"absolute",top:"53.448%",left:"-5%",width:"110%",height:"50.862%",maxWidth:"none",pointerEvents:"none"}}/>}
      {sea && device === "mobile" && <Image data-sea-edge="" alt="" src="/invitations/sea/sail.webp" width={1254} height={1254}
        unoptimized loading="eager" draggable={false} style={{position:"absolute",top:"67.742%",left:"-2%",width:"104%",maxWidth:"none",height:"auto",pointerEvents:"none"}}/>}
      {gardenMobile && <Image data-garden-edge="" alt="" src="/invitations/garden/edge.webp" width={1774} height={887}
        unoptimized loading="eager" draggable={false} style={{position:"absolute",bottom:0,left:0,width:"100%",height:"auto"}}/>}
      {!whole && !failed && <span className={s.grip} aria-hidden="true"><Move size={17} /></span>}
    </button>
    <div className={s.note}>
      <p id={hint}>{failed ? "Фото не открылось. Загрузите его ещё раз."
        : casket ? "Двигайте снимок в рамке. Масштаб меняется двумя пальцами или кнопками." : whole ? <>
          <span className={s.touchHint}>Разведите пальцы на фото или нажмите «+». Чтобы убрать поля, выберите «Заполнить экран».</span>
          <span className={s.mouseHint}>Виден весь снимок. Чтобы убрать поля, выберите «Заполнить экран».</span>
        </> : <>
        <span className={s.touchHint}>Меняйте масштаб двумя пальцами, двигайте фото одним.</span>
        <span className={s.mouseHint}>Подвиньте фото мышью или стрелками. Края могут обрезаться.</span>
      </>}</p>
      {!failed && <button type="button" className={s.command} data-crop-reset=""
        disabled={disabled || (value?.x === .5 && value.y === .5 && percent === 100)}
        onClick={() => update(value ? { ...value, ...centeredCrop, zoom: 1 } : centeredCrop)}>
        <RotateCcw size={15} aria-hidden="true" />{value ? "Сбросить" : "Применить кадр"}
      </button>}
    </div>
  </>;
}

export function CasketCropEditor({ desktop, mobile, disabled, device, setDevice }: {
  desktop: string | null; mobile: string | null; disabled: boolean;
  device: Device; setDevice: (device: Device) => void;
}) {
  const useAlternate = !!mobile && (!desktop || device === "mobile");
  const photo = useAlternate ? mobile : desktop;
  const key = useAlternate ? "casketMobileCrop" : "casketCrop";
  const crop = useWeddingStore(state => state[key]);
  if (!photo) return null;
  return <div className={s.editor} data-casket-editor="" role="group" aria-label="Портрет пары">
    {desktop && mobile && <div className={s.devices}>
      <button type="button" aria-pressed={!useAlternate} onClick={() => setDevice("desktop")}>Основной снимок</button>
      <button type="button" aria-pressed={useAlternate} onClick={() => setDevice("mobile")}>Для телефона</button>
    </div>}
    <Frame key={key + photo} casket device={device} palette="IVORY" photo={photo}
      disabled={disabled} value={crop ?? centeredCrop}
      update={value => useWeddingStore.setState({ [key]: value })}/>
  </div>;
}

export function CoverCropEditor({ desktop, mobile, values, disabled, onChange }: {
  desktop: string | null; mobile: string | null;
  values: { cropMobile?: CoverCrop; cropDesktop?: CoverCrop; palette?: Palette };
  disabled: boolean; onChange: (device: Device, p: CoverCrop) => void;
}) {
  const { device, setDevice } = useStudioCoverDevice();
  const photo = device === "mobile" ? mobile || desktop : desktop || mobile;
  if (!photo) return null;
  return <div className={s.editor} role="group" aria-label="Кадр первого экрана">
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
    <p className={s.caption}>{desktop && mobile && desktop !== mobile
      ? "Для телефона и компьютера выбраны разные фото."
      : "Кадр для телефона и компьютера настраивается отдельно."}</p>
  </div>;
}
