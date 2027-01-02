"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useGalleryFrame } from "./gallery-frame";
import type { Layout } from "./kadr/layout";
import { designLayers } from "./layout-layers";
import { Story } from "./story";

export function DemoAlbum({photos}:{photos?:string[]}) {
  if (!photos?.length) return null;
  return <details>
    <summary>Смотреть альбом</summary>
    <span>{photos.map((url,i)=>
      <Image unoptimized key={url} src={url} alt={"Фото "+(i+1)} width={700} height={700}/>)}</span>
  </details>;
}

type Styles = Record<string,string>;
export function Names({s,couple:[first,second],layer,fluid=false}:{
  layer?:React.HTMLAttributes<HTMLSpanElement>;s:Styles;couple:[string,string];fluid?:boolean;
}) {
  const box=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const el=box.current;
    if(!el)return;
    let raf=0, width=0;
    function fit(){
      if(!el?.isConnected || !el.clientWidth)return;
      el.removeAttribute("data-unmeasured");
      el.style.removeProperty("font-size");
      const max=Math.max(1,...Array.from(el.children,n=>n.scrollWidth));
      const ratio=el.clientWidth*.96/max;
      if(ratio<1){
        const size=parseFloat(getComputedStyle(el).fontSize)*ratio;
        // A full-width name stack can track its headline container between resize callbacks.
        el.style.fontSize=fluid ? size*100/el.clientWidth+"cqw" : size+"px";
      }
    }
    const observer=new ResizeObserver(([entry])=>{
      if(width===entry.contentRect.width)return;
      width=entry.contentRect.width;
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(fit);
    });
    observer.observe(el);
    fit();
    document.fonts.ready.then(fit);
    return ()=>{observer.disconnect();cancelAnimationFrame(raf)};
  },[first,second,fluid]);
  // Wider glyphs matter before the font can be measured, especially in short names.
  const length = Math.max(1,...[first,second].map(name=>
    name.length + (name.match(/[ЖШЩЮМФЫЪДW]/gi)?.length ?? 0) * .22));
  return <span className={s.names} ref={box} {...layer} data-unmeasured=""
    style={{...layer?.style,"--signature-length":length} as CSSProperties}>
    {first && <span>{first}</span>}{first && second && <span className={s.and}>и</span>}{second && <span>{second}</span>}
  </span>;
}

export function Calendar({s,date,layer,accentYear}:{s:Styles;date:string;layer?:React.HTMLAttributes<HTMLDivElement>;accentYear?:boolean}) {
  const day=new Date(date.slice(0,10)+"T00:00:00Z");
  const m=day.getUTCMonth(), year=day.getUTCFullYear();
  const offset=(new Date(Date.UTC(year,m,1)).getUTCDay()+6)%7;
  const length=new Date(Date.UTC(year,m+1,0)).getUTCDate();
  const month=day.toLocaleDateString("ru",{month:"long",timeZone:"UTC"});
  return <div className={s.month} {...layer}><div>
    <h2>{month} {accentYear?<em>{year}</em>:year}</h2>
    <table><thead><tr>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(label=><th key={label}>{label}</th>)}</tr></thead>
      <tbody>{Array.from({length:Math.ceil((offset+length)/7)},(_,row)=><tr key={row}>
        {Array.from({length:7},(_,i)=>{
          const n=row*7+i-offset+1;
          return <td key={i} aria-current={day.getUTCDate()===n?"date":undefined}>{n>0 && n<=length?n:null}</td>;
        })}
      </tr>)}</tbody>
    </table>
  </div></div>;
}

const units=[["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"],["секунда","секунды","секунд"]];
const plural=new Intl.PluralRules("ru");
export function Countdown({s,start,title,background,headingProps,timerProps,fitDigits}:{s:Styles;fitDigits?:boolean;headingProps?:import("react").HTMLAttributes<HTMLHeadingElement>;timerProps?:import("react").HTMLAttributes<HTMLDivElement>;background?:(i:number)=>string;start:number;title:ReactNode}) {
  const [left,setLeft]=useState<number>();
  useEffect(()=>{
    function tick(){
      const seconds=Math.max(0,Math.ceil((start-Date.now())/1000));
      setLeft(seconds);
      if(!seconds)clearInterval(timer);
    }
    const timer=setInterval(tick,1000);
    tick();
    return ()=>clearInterval(timer);
  },[start]);
  const sec=left??0;
  const parts=[Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
  return <div className={s.count}>
    {title !== null && <h2 {...headingProps}>{left===0?"День настал!":title}</h2>}
    <div role="timer" className={s.lamps} {...timerProps}>{parts.map((n,i)=>{
      const form=plural.select(n);
      return <div key={i} style={{backgroundImage:background?.(i)}}>
        <strong data-digits={fitDigits ? Math.min(5,String(n).length) : undefined}
          style={fitDigits ? undefined : {fontSize:Math.min(32,96/String(n).length)+"%"}}>{left===undefined?"··":String(n).padStart(2,"0")}</strong>
        <span>{units[i][form==="one"?0:form==="few"?1:2]}</span>
      </div>;
    })}</div>
  </div>;
}

export function Album({s,photos,title,text,frameArt,ornament,layout}:{layout?:Layout;s:Styles;frameArt?:ReactNode;ornament?:ReactNode;photos:string[];title:ReactNode;text?:string}) {
  const {part}=designLayers(layout);
  const {index,select,frame}=useGalleryFrame(photos.length);
  const start=useRef<[number,number] | null>(null);
  const move=(by:number)=>select(i=>(i+by+photos.length)%photos.length);
  return <>
    {photos.length>0 && <figure {...part("GALLERY","picture")} className={s.album} onTouchStart={e=>{start.current=[e.touches[0].clientX,e.touches[0].clientY]}}
      onTouchEnd={e=>{
        if(!start.current)return;
        const dx=start.current[0]-e.changedTouches[0].clientX;
        if(Math.abs(dx)>Math.max(38,Math.abs(start.current[1]-e.changedTouches[0].clientY)))move(Math.sign(dx));
        start.current=null;
      }}>
      <Image data-story-frame="" className={s.snapshot} unoptimized width={559} height={591} alt={"Кадр "+(index+1)} src={photos[index]} style={frame(index)}/>
      {frameArt}
    </figure>}
    <div>{ornament}<h2 {...part("GALLERY","title")}>{title}</h2><Story text={text} layer={part("GALLERY","copy")}/>
      {photos.length>1 && <>
        <div className={s.thumbs}>{photos.map((src,i)=>
          <button type="button" key={i} aria-pressed={i===index} onClick={()=>select(i)}>
            <Image unoptimized width={100} height={100} style={frame(i)} src={src} alt={"Кадр "+(i+1)}/>
          </button>)}</div>
        <div className={s.arrows}>
          <button type="button" aria-label="Предыдущий кадр" onClick={()=>move(-1)}>←</button>
          <span aria-live="polite">{index+1} / {photos.length}</span>
          <button type="button" aria-label="Следующий кадр" onClick={()=>move(1)}>→</button>
        </div>
      </>}
    </div>
  </>;
}
