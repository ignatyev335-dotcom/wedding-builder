"use client";

import Image from "next/image";
import { useGalleryFrame } from "../gallery-frame";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import closing from "../closing.module.css";
import type { Chapter, Portrait, Presentation } from "../contract";
import { Names } from "../interactive-scenes";
import { ProgramIcon } from "../program-icon";
import { Story } from "../story";
import { LemonEdge } from "./card";
import s from "./invitation.module.css";

const path = "/invitations/limonaia/";
const sizes = {
  branch:[422,403], village:[418,386], bowl:[401,395], car:[431,276], letter:[410,440],
  beach:[422,454], pitcher:[416,507], coast:[2172,724], sun:[1150,171], ribbon:[1150,174],
  blossom:[176,176], sail:[176,176], slice:[176,176], phone:[176,176], message:[176,176],
  heart:[176,176], vows:[176,176],
};
function art(name:keyof typeof sizes, className?:string) {
  const [width,height] = sizes[name];
  return <Image alt="" unoptimized src={path+name+".webp"} width={width} height={height} className={className}/>;
}

function portrait(photo?:Portrait, mobile=false) {
  if (!photo) return null;
  return <Image fill unoptimized loading="eager" src={photo.url} alt="Портрет пары" className={mobile?s.mobile:s.wide}
    style={{objectFit:photo.fit,objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

function Plate({date}:{date:string}) {
  const day = new Date(date.slice(0,10)+"T00:00:00Z");
  if (!Number.isFinite(day.getTime())) return null;
  const month=day.getUTCMonth(), year=day.getUTCFullYear();
  const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const weeks=Math.ceil((offset+days)/7);
  return <div className={s.plate}>
    <table data-weeks={weeks}>
      <caption>{day.toLocaleDateString("ru",{month:"long",timeZone:"UTC"})} {year}</caption>
      <thead><tr>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(text=><th key={text}>{text}</th>)}</tr></thead>
      <tbody>{Array.from({length:weeks},(_,row)=><tr key={row}>
        {Array.from({length:7},(_,col)=>{
          const n=row*7+col+1-offset;
          return <td key={col} aria-current={day.getUTCDate()===n?"date":undefined}>{n>0 && n<=days?n:null}</td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>;
}

const units = [["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"],["секунда","секунды","секунд"]];
const plural=new Intl.PluralRules("ru");

function Tiles({start,title}:{start:number;title:string}) {
  const [left,setLeft]=useState<number>();
  useEffect(()=>{
    function tick(){
      const seconds=Math.max(0,Math.ceil((start-Date.now())/1000));
      setLeft(seconds);
      if(!seconds) clearInterval(timer);
    }
    const timer=setInterval(tick,1000);
    tick();
    return ()=>clearInterval(timer);
  },[start]);
  const sec=left??0;
  const parts=[Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
  return <div className={s.count}>
    {art("sail")}<h2>{left===0?"Наш день настал!":title}</h2>
    {left!==0 && <div role="timer" className={s.tiles}>
      {parts.map((n,i)=>{
        const form=plural.select(n);
        return <div key={i}>
          <b style={{fontSize:Math.min(38,95/String(n).length)+"cqi"}}>{left===undefined?"··":String(n).padStart(2,"0")}</b>
          <span>{units[i][form==="one"?0:form==="few"?1:2]}</span>
        </div>;
      })}
    </div>}
  </div>;
}

function Postcard({photos}:{photos:string[]}) {
  const {index,select,frame,editing}=useGalleryFrame(photos.length);
  const dialog=useRef<HTMLDialogElement>(null);
  const [open,setOpen]=useState(false);
  const strip=useRef<HTMLDivElement>(null);
  const start=useRef<[number,number] | null>(null);
  const move=(delta:number)=>select(i=>(i+delta+photos.length)%photos.length);
  useEffect(()=>{
    const row=strip.current, thumb=row?.children[index];
    if(row && thumb instanceof HTMLElement && row.scrollWidth>row.clientWidth)
      row.scrollLeft=thumb.offsetLeft+(thumb.offsetWidth-row.clientWidth)/2;
  },[index]);
  const controls=photos.length>1 && <div className={s.controls}>
    <button type="button" aria-label="Предыдущий кадр" onClick={()=>move(-1)}>←</button>
    <span aria-live="polite">{index+1} / {photos.length}</span>
    <button type="button" aria-label="Следующий кадр" onClick={()=>move(1)}>→</button>
  </div>;
  return <div className={s.postcard} onKeyDown={e=>{
    if(e.key==="ArrowLeft") move(-1);
    if(e.key==="ArrowRight") move(1);
  }}>
    <figure onTouchStart={e=>{start.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}}
      onTouchCancel={()=>{start.current=null}}
      onTouchEnd={e=>{
        if (!start.current) return;
        const dx=start.current[0]-e.changedTouches[0].clientX;
        if(Math.abs(dx)>Math.max(38,Math.abs(start.current[1]-e.changedTouches[0].clientY))) move(Math.sign(dx));
        start.current=null;
      }}>
      <Image data-story-frame="" unoptimized width={740} height={740} alt={"Наша история, кадр "+(index+1)} src={photos[index]} style={frame(index)}/>
      {art("blossom")}{art("slice")}
      {!editing && <button type="button" aria-label="Увеличить фотографию" aria-haspopup="dialog" onClick={()=>{
        setOpen(true);
        dialog.current?.showModal();
      }}/>}
    </figure>
    {controls}
    {photos.length>1 && <div className={s.strip} ref={strip}>{photos.map((src,i)=>
        <button type="button" key={i} aria-pressed={i===index} onClick={()=>select(i)}>
          <Image unoptimized width={100} height={100} style={frame(i)} src={src} alt={"Кадр "+(i+1)}/>
        </button>)}</div>}
    {!editing && <dialog ref={dialog} aria-label="Фотографии пары" onClose={()=>setOpen(false)}>
      <button type="button" aria-label="Закрыть галерею" onClick={()=>dialog.current?.close()}>×</button>
      {open && <Image unoptimized width={1200} height={900} src={photos[index]} alt={"Кадр "+(index+1)}/>}
      {open && controls}
    </dialog>}
  </div>;
}

function Contacts({phone,demo}:{phone?:string|null;demo?:boolean}) {
  const [hint,show]=useState("");
  if (!demo && !phone) return null;
  const call=<>{art("phone")}Позвонить</>,write=<>{art("message")}Написать</>;
  return <><div className={s.links}>
    {demo?<><button type="button" onClick={()=>show("В приглашении откроется набор номера координатора.")}>{call}</button>
      <button type="button" onClick={()=>show("В приглашении откроется СМС координатору.")}>{write}</button></>
      :<><a href={"tel:"+phone}>{call}</a><a href={"sms:"+phone}>{write}</a></>}
  </div>{demo && <p role="status">{hint}</p>}</>;
}

const glazes:Record<string,string> = {
  "#f2dfbe":"Песок", "#e5b858":"Мёд", "#90a485":"Олива", "#88bde0":"Лазурь", "#204a92":"Кобальт",
};
const pairs:Partial<Record<Chapter,Chapter>>={GALLERY:"TIMELINE",MAP:"TRANSFER",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function LimonaiaInvitation({invitation:d,prefix,map,reply,edit,rehearsal,demo,choose}:Presentation & {choose?:()=>void}) {
  const {contact,venue,travel,dress,wishes,thanks,couple}=d;
  const h=d.headings??{};
  const brand=d.signature!==undefined && <Link className={s.brand} prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>;
  const chapters:Chapter[]=rehearsal?["RSVP"]:d.desktopChapters??d.chapters;
  const role=contact.role.trim();
  const contactTitle=h.COORDINATOR || role || "Координатор";
  const scenes:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.welcome,<>{art("pitcher")}<div><h2>{d.greeting}</h2><p>{d.message}</p></div>{art("bowl")}</>],
    COUNTDOWN:[s.date,<><Plate date={d.date}/><Tiles start={d.startsAt} title={d.countdown}/></>],
    GALLERY:[s.memory,<><h2>{h.GALLERY||"Наша история"}</h2>
      {d.gallery.length>0 && <Postcard key={d.gallery.length} photos={d.gallery}/>}
      {d.storyText && <div className={s.note}><Story text={d.storyText}/></div>}</>],
    TIMELINE:[s.menu,<><h2>{h.TIMELINE||"Программа дня"}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        {icon==="none"?<span/>:<ProgramIcon title={title} icon={icon} theme="limonaia"/>}
        <time>{time}</time><span>{title}</span>
      </li>)}</ol>{art("sun",s.divider)}</>],
    MAP:[s.place,<><h2>{h.MAP||"Место встречи"}</h2>
      {venue.photo ? <figure><Image data-venue-photo="" unoptimized width={860} height={640} alt="Фото площадки" src={venue.photo}/>{art("branch")}</figure> : art("village",s.village)}
      <h3>{venue.name||"Место уточняется"}</h3><p>{venue.address||"Адрес сообщим позже"}</p>{map}</>],
    TRANSFER:[s.ride,<>{art("car")}<h2>{h.TRANSFER||"Трансфер"}</h2><time>{travel.time}</time>
      <h3>{travel.from}</h3><p>{travel.details}</p></>],
    DRESS_CODE:[s.style,<><div><h2>{h.DRESS_CODE||"Дресс-код"}</h2>
      {dress.colors.length>0 && <><p>Будем рады видеть вас в этих оттенках.</p>
        <div className={s.palette}>{dress.colors.map((color,i)=>{
          const label=glazes[color.toLowerCase()];
          return <figure key={i}><span role="img" aria-label={label || "Оттенок "+(i+1)} style={{color}}/>
            {label && <figcaption>{label}</figcaption>}</figure>;
        })}</div></>}
      {art("ribbon")}</div>
      {dress.photos.length>0 && <div className={s.looks}>{dress.photos.map((src,i)=>
        <figure key={i}><Image unoptimized src={src} width={480} height={640} alt={"Пример образа "+(i+1)}/></figure>)}</div>}</>],
    WISHLIST:[s.gifts,<>{art("letter")}<h2>{h.WISHLIST||"Наши пожелания"}</h2>
      <p>{wishes.text}</p>{wishes.flowers&&<p>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}</>],
    COORDINATOR:[s.contact,<>{contact.photo && <figure><Image unoptimized src={contact.photo} alt={contact.name} width={380} height={380}/>{art("blossom")}</figure>}
      <small>{contactTitle}</small><h2>{contact.name}</h2>
      {role && role.toLowerCase()!==contactTitle.trim().toLowerCase() && <p>{role}</p>}
      <Contacts phone={contact.phone} demo={demo}/></>],
    FAQ:[s.faq,<><h2>{h.FAQ||"Вопросы и ответы"}</h2>
      {d.faq.map(({question,answer},i)=><details key={i}><summary>{question||"Вопрос"}</summary><p>{answer||"Ответ появится позже"}</p></details>)}
      {art("beach")}</>],
    RSVP:[s.reply,<>{art("vows")}<h2>{h.RSVP||d.question}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}{reply}</>],
  };
  return <article className={s.page} data-invitation-theme="EDITORIAL" data-edition="limonaia" lang="ru">
    {!rehearsal && !thanks && <section data-vowly-block="HERO" id={prefix+"HERO"} className={s.hero}>
      <div className={s.shot}>
        <div className={s.crop}>{portrait(d.portrait)}{portrait(d.mobilePortrait??d.portrait,true)}</div>
        <LemonEdge/><LemonEdge desktop/></div>
      <div className={s.title}>
        <small>Приглашение на свадьбу</small>
        <h1><Names s={s} couple={couple}/></h1>
        {art("sun",s.divider)}
      </div>
      {art("branch",s.branch)}
      {choose && <button className={s.choose} type="button" onClick={choose}>Пример фото</button>}{edit?.("HERO")}
    </section>}
    {!rehearsal && thanks && <section data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"} className={s.thanks}>
      {d.portrait && <Image unoptimized width={800} height={800} alt="Свадебная фотография" src={d.portrait.url}/>}
      <div>{art("heart")}<h2>{h.POST_WEDDING||"Спасибо, что были рядом!"}</h2><p>{thanks.text}</p>
        {thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}{brand}</div>
    </section>}
    {chapters.map((code,i)=>{
      const side=pairs[code] && pairs[code]===chapters[i+1]?"left":pairs[chapters[i-1]]===code?"right":undefined;
      return <section key={code} id={prefix+code} data-vowly-block={code} data-side={side}
        style={{"--order":d.chapters.indexOf(code)} as CSSProperties} className={scenes[code][0]}>
        {scenes[code][1]}{edit?.(code)}
      </section>;
    })}
    {!rehearsal && !thanks && <footer data-vowly-block="FOOTER" id={prefix+"FOOTER"}><h2 className={h.FOOTER ? closing.line : undefined}>{h.FOOTER || "До встречи!"}</h2><p><Names s={s} couple={couple}/></p>{brand}{art("coast")}{edit?.("FOOTER")}</footer>}
  </article>;
}
