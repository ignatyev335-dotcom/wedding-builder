"use client";

import { useEffect, useRef, useState } from "react";
import type { Invitation, StudioChapter } from "../contract";
import s from "./garden.module.css";

const kinds = ["poppy","daisy","cosmos","buttercup"] as const;
const names = {poppy:"Мак",daisy:"Ромашка",cosmos:"Космея",buttercup:"Лютик"};
type Flower=typeof kinds[number];
export type Pick = Flower | null;
type Choice = {picks:Pick[];choose:(slot:number,flower:Pick)=>void};
const pairs:Flower[][]=[["poppy","daisy"],["cosmos","buttercup"],["daisy","cosmos","poppy","buttercup"]];
const defaults:Flower[]=["poppy","cosmos","daisy"];

export function stops(chapters:StudioChapter[]):StudioChapter[] {
  // The sequence counts visible stops, even if the couple has rearranged the story.
  return chapters.filter(code=>code==="WELCOME" || code==="DRESS_CODE" || code==="GALLERY");
}

export function Market({slot,picks,choose}:Choice & {slot:number}) {
  const title=slot===0 ? "Соберите букет на память" : slot===1 ? "Какой цветок добавим?" : "Последний штрих";
  const picked=picks[slot];
  const options=pairs[slot];
  return <div className={s.market} data-pick={slot} role="group" aria-label={title}>
    <p>{title}</p>
    <div className={s.flowers}>
      {options.map(flower=><button type="button" key={flower} data-flower={flower}
        aria-label={names[flower]} aria-pressed={picked===flower} onClick={()=>choose(slot,picked===flower ? null : flower)}>
        <span aria-hidden="true"/>
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <path strokeLinecap="round" d="M75 10C32-8-2 28 8 68c9 41 82 32 86-9C99 13 54-3 23 22" pathLength="1"/>
        </svg>
      </button>)}
    </div>
    <small role="status">{picked ? names[picked]+" в букете" : slot===0 ? "Выберите цветок. Открытка будет в конце." : "Коснитесь одного из цветов"}</small>
  </div>;
}

const art = (name:string)=>"/invitations/bloom/"+name+".webp";
// Center x, y, diameter, inclination and group, in the same 1000 unit drawing for both views.
const arrangement=[
  [231,261,175,-29,2],[724,215,196,16,1],[522,153,227,-16,0],[340,174,144,14,1],
  [798,364,203,21,0],[395,325,282,-32,0],[559,329,197,17,2],[676,405,235,11,1],
  [284,454,224,-8,2],[481,480,239,-16,1],[612,536,151,35,0],[387,570,149,28,2]
];
function paint(ctx:CanvasRenderingContext2D,imgs:Map<string,HTMLImageElement>,picks:Pick[],progress:number) {
  function photo(key:string,x:number,y:number,d:number,angle=0) {
    const img=imgs.get(key);
    if(!img) return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);
    ctx.drawImage(img,-d/2,-d/2,d,d);
    ctx.restore();
  }
  ctx.clearRect(0,0,1000,1060);
  photo("stems",500,508,1000);
  for(const [x,y,,,i] of arrangement){
    ctx.beginPath();ctx.moveTo(500,735);ctx.quadraticCurveTo(505+(x-500)*.5,590,x,y);
    ctx.lineWidth=i===0?8:6;ctx.strokeStyle=["#4b741d","#75922e","#658027"][i];ctx.stroke();
  }
  for(const [x,y,d,rotation,slot] of arrangement){
    const t=Math.min(1,Math.max(0,progress*1.6-.3*slot));
    const k=1-(1-t)**3+Math.sin(t*Math.PI)*.06;
    if(k>0)photo(picks[slot]??defaults[slot],x,y,d*k,rotation+12*(1-k));
  }
  const knot=Math.min(1,Math.max(0,(progress-.61)/.39));
  photo("bow",500,717+70*knot,441*knot,-7);
}

async function loadImages() {
  const imgs=new Map<string,HTMLImageElement>();
  await Promise.all([...kinds,"bow","stems"].map(async key=>{
    const img=new Image();
    img.src=art(key);
    await img.decode();
    imgs.set(key,img);
  }));
  return imgs;
}

function keepsake(arranged:HTMLCanvasElement,{couple,date}:Invitation) {
  const sheet=document.createElement("canvas");
  sheet.width=1200;sheet.height=1600;
  const ctx=sheet.getContext("2d");
  if(!ctx)return;
  ctx.fillStyle="#a5cefb";ctx.fillRect(0,0,1200,1600);
  ctx.strokeStyle="#fffaf0";ctx.lineWidth=7;ctx.strokeRect(44,44,1112,1512);
  ctx.fillStyle="#192755";ctx.textAlign="center";ctx.textBaseline="middle";
  const text=couple.filter(Boolean).join(" и ");
  ctx.font="800 138px BloomDisplay,Arial";
  ctx.font="800 "+Math.floor(Math.min(138,138*1025/Math.max(ctx.measureText(text).width,1)))+"px BloomDisplay,Arial";
  ctx.fillText(text,600,195,1030);
  ctx.font="700 51px BloomDisplay,Arial";
  const day=new Date(date.slice(0,10)+"T12:00Z");
  if(Number.isFinite(day.getTime()))ctx.fillText(day.toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).replace(/\s*г\.$/,""),600,312);
  ctx.drawImage(arranged,104,385,992,1051);
  ctx.font="400 76px BloomPen,cursive";
  ctx.fillText("С любовью",600,1468);
  return sheet.toDataURL("image/png");
}

export function Bouquet({picks,choose,invitation,still}:Choice & {invitation:Invitation;still?:boolean}){
  const bouquet=useRef<HTMLDivElement>(null);
  const card=useRef<HTMLCanvasElement>(null);
  const popup=useRef<HTMLDialogElement>(null);
  const [images,setImages]=useState<Map<string,HTMLImageElement>>();
  const [error,setError]=useState(false);
  const [attempt,retry]=useState(0);
  const [url,setUrl]=useState<string>();
  const revealed=useRef(false);
  useEffect(()=>{
    let current=true;
    // A guest can jump straight to the controls with the canvas above the viewport.
    const element=bouquet.current;
    if(!element)return;
    const load=()=>loadImages().then(imgs=>{if(current)setImages(imgs)}).catch(()=>{if(current)setError(true)});
    if(attempt){
      void load();
      return ()=>{current=false};
    }
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      observer.disconnect();
      void load();
    },{rootMargin:"600px"});
    observer.observe(element);
    return ()=>{current=false;observer.disconnect()};
  },[attempt]);
  useEffect(()=>{
    const canvas=card.current,ctx=canvas?.getContext("2d");
    if(!canvas||!ctx||!images)return;
    let raf=0;
    const render=(time:number)=>paint(ctx,images,picks,time);
    const observer=new IntersectionObserver(([e])=>{
      if(!e.isIntersecting)return;
      observer.disconnect();
      if(revealed.current||still||window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        render(1);revealed.current=true;return;
      }
      const start=performance.now();
      function tick(now:number) {
        const progress=Math.min(1,(now-start)/990);
        render(progress);
        if(progress<1)raf=requestAnimationFrame(tick);
        else revealed.current=true;
      }
      raf=requestAnimationFrame(tick);
    },{threshold:.12});
    observer.observe(canvas);
    return ()=>{observer.disconnect();cancelAnimationFrame(raf)};
  },[images,picks,still]);

  function show(){
    if(!card.current||!images)return;
    const ctx=card.current.getContext("2d");
    if(!ctx)return;
    paint(ctx,images,picks,1);
    setUrl(keepsake(card.current,invitation));
    popup.current?.showModal();
  }
  return <div className={s.souvenir} ref={bouquet}>
    <div className={s.art} hidden={error}>
      <canvas ref={card} width="1000" height="1060" role="img"
        aria-label={"Букет — "+defaults.map((f,i)=>names[picks[i]??f]).join(", ")}/>
    </div>
    <div className={s.tools}>
      <h2>{picks.some(Boolean)?"Ваш букет":"Букет для вас"}</h2>
      <p role="status">{error ? "Букет не загрузился. Повторите попытку, выбранные цветы останутся на месте." :
        "Меняйте цветы и сохраните открытку на память."}</p>
      <div className={s.swatches}>
        {defaults.map((fallback,i)=>{
          const current=picks[i]??fallback;
          return <button type="button" data-flower={current} key={i} aria-label={"Заменить цветок "+(i+1)+". "+names[current]}
            onClick={()=>choose(i,kinds[(kinds.indexOf(current)+1)%kinds.length])}>
            <span aria-hidden="true"/><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true"><path d="M4 13a8 8 0 1 1 3 6M4 13l-2-5m2 5 5-2"/></svg>
          </button>;
        })}
      </div>
      <button className={s.save} type="button" disabled={!images&&!error}
        onClick={error ? ()=>{setError(false);retry(n=>n+1)} : show}>
        {error ? "Загрузить снова" : "Посмотреть открытку"}
      </button>
    </div>
    <dialog ref={popup} className={s.popup} aria-label="Открытка с букетом">
      <button type="button" aria-label="Закрыть открытку" onClick={()=>popup.current?.close()}>×</button>
      {url&&<>
        {/* The PNG comes from an untainted local canvas, ready for a native long press. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="Имена пары, дата свадьбы и ваш букет"/>
        <a className={s.save} download="Buket.png" href={url}>Сохранить PNG</a>
      </>}
    </dialog>
  </div>;
}
