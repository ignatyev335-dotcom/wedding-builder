"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";
import { designPreset } from "@/invitations/presets";
import { useWeddingStore } from "../model/wedding-store";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "../lib/image-to-data-url";
import { centeredCrop, cropPosition, type CoverCrop } from "../lib/photo-composer";
import { isCoverPhoto } from "../lib/cover-photo";
import s from "./strip-editor.module.css";

type Frame = { src: string; crop: CoverCrop };
type Change = (prepare: () => Promise<Frame[]>, apply: (result: Frame[]) => void, message: string) => Promise<void>;

export function StripEditor({ busy, change }: { busy: boolean; change: Change }) {
  const v = useWeddingStore();
  const [selected, select] = useState(0);
  const limit = designPreset(v.photoComposer?.edition).coverLimit;
  const primary = [v.heroImageDesktop, v.coverPhoto, v.heroImageMobile].find(isCoverPhoto);
  const frames = [primary, ...(v.stripPhotos ?? [])].flatMap((src, i) =>
    src ? [{ src, crop: v.photoComposer?.stripCrops?.[i] ?? centeredCrop }] : []);
  const index = Math.max(0, Math.min(selected, frames.length - 1));
  const active = frames[index];

  function commit(next: Frame[], focus: number) {
    useWeddingStore.setState(state => {
      if (state.siteId !== v.siteId || state.photoComposer?.edition !== "KADR") return state;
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

  function pick(replace: boolean) {
    return <label className={s.pick}><ImagePlus size={18}/>{replace ? "Заменить" : frames.length ? "Добавить фото" : "Выбрать фото"}
      <input type="file" multiple={!replace} accept={photoMimeTypes} disabled={busy}
        data-testid={replace ? "replace-frame" : "cover-photo-input"}
        onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (!files.length) return;
          const start = replace ? index : frames.length;
          void change(async () => {
            if (start + files.length > limit) throw Error("На обложке помещается до трёх фото. Сейчас можно добавить ещё " + (limit-start) + ".");
            files.forEach(checkPhotoFile);
            const next = [...frames];
            for (const [i,file] of files.entries()) {
              next[start+i] = { src: await imageToDataUrl(file, 1600, 1_150_000), crop: centeredCrop };
            }
            return next;
          }, next => commit(next, start), "Обложка сохранена.");
        }}/>
    </label>;
  }
  function move(to: number) {
    const next = [...frames];
    next.splice(index, 1);
    next.splice(to, 0, active);
    void change(async () => next, result => commit(result, to), "Порядок сохранён.");
  }
  function preview({src, crop}: Frame) {
    const position = cropPosition(crop);
    return <Image alt="" src={src} width={480} height={480} unoptimized style={{
      objectPosition: position, transformOrigin: position, transform: "scale(" + (crop.zoom ?? 1) + ")",
    }}/>;
  }
  return <section className={s.editor} aria-label="Обложка приглашения">
    <strong>Фотополоска · {frames.length} из {limit}</strong>
    {!active && <p>Выберите до трёх снимков сразу или оставьте обложку с именами и датой.</p>}
    <div className={s.row}>
      {frames.map((frame,i) => <button key={i} type="button" className={s.thumb} disabled={busy}
        aria-pressed={i===index} aria-label={"Кадр "+(i+1)} onClick={() => select(i)}>{preview(frame)}</button>)}
      {frames.length < limit && pick(false)}
    </div>
    {active && <>
      <div className={s.frame} style={{aspectRatio:frames.length===3?".86":"1"}}>{preview(active)}</div>
      {(["zoom","x","y"] as const).map(key => <label key={key} className={s.range}>
        {{zoom:"Масштаб",x:"По горизонтали",y:"По вертикали"}[key]}
        <input type="range" min={key==="zoom"?1:0} max={key==="zoom"?3:1} step={0.01}
          disabled={busy} value={active.crop[key] ?? 1} onChange={e => {
            const crops = frames.map(item => item.crop);
            crops[index] = {...active.crop,[key]:Number(e.currentTarget.value)};
            if (v.photoComposer) v.setPhotoComposer({...v.photoComposer,stripCrops:crops});
          }}/>
      </label>)}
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
  </section>;
}
