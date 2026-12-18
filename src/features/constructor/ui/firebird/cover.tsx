"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { CoverFocus, LanguageCode } from "@/entities/wedding/model";
import { invitationDay } from "../theme/invitation-time";
import { cropPosition, cropZoom, cropFit, type CoverCrop } from "@/features/constructor/lib/photo-composer";
import s from "./cover.module.css";

export const locale = {RU:"ru-RU", EN:"en-GB", ZH:"zh-CN"};
const copy = {
  RU: ["Свадебное приглашение", "Открыть", "Закрыть створки", "Спасибо, что были рядом", "Портрет пары", "да"],
  EN: ["A wedding invitation", "Open", "Close the doors", "Thank you for being with us", "Wedding portrait", "&"],
  ZH: ["婚礼邀请函", "开启", "合上画扇", "感谢您的陪伴", "新人合影", "与"],
};

function focal(box?: CoverFocus | null) {
  return box ? (100 * (box.x + box.width/2)) + "% " + (100 * (box.y + box.height/2)) + "%" : "50% 50%";
}

type Props = {
  first:string; second:string; date:string; language:LanguageCode;
  photo?:string|null; mobilePhoto?:string|null;
  coverFocusDesktop?: CoverFocus|null; coverFocusMobile?:CoverFocus|null;
  casketCrop?:CoverCrop; casketMobileCrop?:CoverCrop;
  compact?:boolean; postWedding?:boolean; editing?:boolean;
  summer?:boolean;
};

function PaintedDoors({open}:{open:boolean}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const change = useRef<((open:boolean, instant?:boolean)=>void) | undefined>(undefined);
  useEffect(()=>{
    const node = canvas.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controller = new AbortController();
    const restore = () => {
      controller.abort();
      change.current = undefined;
      delete node.dataset.ready;
    };
    node.addEventListener("webglcontextlost",restore,{signal:controller.signal});
    import("./shutters").then(({makeShutters})=>makeShutters(node,controller.signal)).then(draw=>{
      if (!draw || controller.signal.aborted) return;
      change.current = draw;
      draw(node.dataset.open==="true",true);
      node.dataset.ready = "true";
    }).catch(restore);
    return restore;
  },[]);
  useEffect(()=>{ change.current?.(open,matchMedia("(prefers-reduced-motion: reduce)").matches); },[open]);
  return <span aria-hidden="true" className={s.doors}>
    <canvas ref={canvas} data-open={open}/>
    <span/><span/>
  </span>;
}

export function FirebirdCover({ first, second, date, photo, mobilePhoto, coverFocusDesktop, coverFocusMobile,
  casketCrop, casketMobileCrop, compact, language, postWedding, editing, summer }:Props) {
  const [unsealed, setUnsealed] = useState(Boolean(editing));
  const open = unsealed || postWedding;
  const src = photo || mobilePhoto;
  const words = copy[language];
  const Title = compact ? "span" : "h1";
  const day = invitationDay(date);
  const stamp = day?.toLocaleDateString(locale[language], {
    day:"numeric", month:"long",year:"numeric", timeZone:"UTC",
  }).replace(/\sг\.$/,"");
  const scale = Math.max(.54,Math.min(1,14 / Math.max(1,first.length+second.length)));
  const main = photo ? casketCrop : casketMobileCrop ?? casketCrop;
  const phone = mobilePhoto ? casketMobileCrop : main;
  const style = {
    "--zoom":cropZoom(main), "--phone-zoom":cropZoom(phone),
    "--fill":cropFit(main), "--phone-fill":cropFit(phone),
    "--wash":cropFit(main)==="contain" && src ? "url("+JSON.stringify(src)+")" : "none",
    "--phone-wash":cropFit(phone)==="contain" && src ? "url("+JSON.stringify(mobilePhoto || src)+")" : "none",
    "--focus":main ? cropPosition(main) : focal(photo ? coverFocusDesktop : coverFocusMobile),
    "--phone-focus":phone ? cropPosition(phone) : focal(mobilePhoto ? coverFocusMobile : coverFocusDesktop),
    "--fit":scale,
  } as CSSProperties;
  const portrait = src ? <picture data-cover-portrait="" className={s.portrait}>
    {mobilePhoto && mobilePhoto !== src && <source media="(max-width:767px)" srcSet={mobilePhoto}/>}
    <Image src={src} alt={compact || !open ? "" : words[4]} width={860} height={1290}
      unoptimized loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"}/>
  </picture> : <span className={s.landscape}/>;
  return <span data-invitation-cover="firebird" className={s.cover} style={style}
    data-summer={summer || compact || undefined} data-compact={compact || undefined} data-doors={open ? "open" : "closed"}>
    <span className={s.dedication}>
      {!compact && <span className={s.kicker}>{postWedding ? words[3] : words[0]}</span>}
      <Title className={s.names} data-photo-content="">
        {first || second ? <><bdi>{first}</bdi>{first && second && <i>{words[5]}</i>}<bdi>{second}</bdi></> : words[0]}
      </Title>
      {stamp && <time dateTime={date}>{stamp}</time>}
    </span>
    {compact ? <span className={s.thumbnail}>{portrait}</span> : summer ?
      <span className={s.summerStage}>
        <span className={s.mat}>{portrait}</span>
        {!postWedding && !editing && <>
          <PaintedDoors open={!!open}/>
          <button type="button" className={s.latch} aria-expanded={!!open}
            aria-label={open ? words[2] : words[1]} onClick={e=>{ e.stopPropagation(); setUnsealed(!open); }}>
            <span aria-hidden="true"><b>{first.trim().slice(0,1)}</b><b>{second.trim().slice(0,1)}</b></span>
            <em>{open ? words[2] : "Открыть приглашение"}</em>
          </button>
        </>}
      </span> :
      <span className={s.stage}>
        <span className={s.box}>
          <span className={s.inner}>{portrait}</span>
          {!postWedding && <>
            {["left","right"].map(side=><span key={side} className={s.wing} aria-hidden="true">
              <span className={s.face}/><span className={s.inlay}/>
              <i className={s.edge}/><i className={s.edge}/><i className={s.hinge}/><i className={s.hinge}/>
            </span>)}
            <span aria-hidden="true" className={s.sparks}>{Array.from({length:14},(_,i)=>
              <i key={i} style={{"--theta":i*137+"deg","--delay":(.31+(i%5)*.084)+"s"} as CSSProperties}/>)}</span>
            {!editing && <Image className={s.lift} src="/vowly/firebird/quill.webp" unoptimized width={180} height={180} alt=""/>}
            <button type="button" className={s.seal} aria-expanded={!!open} aria-label={open ? words[2] : words[1]}
              onClick={e=>{ e.stopPropagation(); setUnsealed(!open); }}>
              <span><Image src="/vowly/firebird/quill.webp" unoptimized width={180} height={180} alt=""/></span>
              <em>{words[1]}</em>
            </button>
          </>}
        </span>
      </span>}
  </span>;
}
