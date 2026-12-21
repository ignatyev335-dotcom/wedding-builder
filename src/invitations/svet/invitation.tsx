"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import type { Chapter, Portrait, Presentation } from "../contract";
import { Album, Calendar, Countdown, Names } from "../interactive-scenes";
import { ProgramIcon } from "../program-icon";
import { SvetDrawing } from "./drawing";
import { Palette } from "./glass";
import s from "./svet.module.css";

function PortraitFrame({photo,phone}:{photo:Portrait; phone?:Portrait}) {
  const edge="edge"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const frame=(image:Portrait,mobile:boolean)=>{
    const id=edge+(mobile?"m":"d");
    const clipPath="url(#"+id+")";
    return <div className={mobile?s.mobile:s.wide} style={{clipPath}}>
      <div style={{clipPath}}>
        <Image src={image.url} alt="Фото пары" fill unoptimized loading="eager"
          style={{objectFit:image.fit,objectPosition:image.position,transformOrigin:image.position,transform:"scale("+image.zoom+")"}}/>
      </div>
    </div>;
  };
  return <>
    <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true"><defs>
      <clipPath id={edge+"m"} clipPathUnits="objectBoundingBox"><path d="M0 .25 C.32 .055 .68 .19 1 0 V1H0Z"/></clipPath>
      <clipPath id={edge+"d"} clipPathUnits="objectBoundingBox"><path d="M0 0 H1 C.97 .34 .83 .82 .48 1 H0Z"/></clipPath>
    </defs></svg>
    {frame(photo,false)}{frame(phone??photo,true)}
  </>;
}

function Contact({demo,phone}:{demo?:boolean;phone?:string|null}) {
  const [hint,setHint]=useState("");
  if (!phone && !demo) return null;
  const call=<><SvetDrawing icon="phone" size={24}/>Позвонить</>;
  const write=<><SvetDrawing icon="message" size={24}/>Написать</>;
  return <>
    <div className={s.actions}>{demo ? <>
      <button type="button" onClick={()=>setHint("В вашем приглашении откроется набор номера.")}>{call}</button>
      <button type="button" onClick={()=>setHint("В вашем приглашении откроются сообщения.")}>{write}</button>
    </> : <>
      <a href={"tel:"+phone}>{call}</a><a href={"sms:"+phone}>{write}</a>
    </>}</div>
    {demo && <p role="status">{hint}</p>}
  </>;
}

const pairings:Partial<Record<Chapter,Chapter>>={MAP:"TRANSFER",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function SvetInvitation({invitation:d,edit,prefix,demo,reply,map,rehearsal,exampleAlbum}:Presentation & {exampleAlbum?:string[]}) {
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.desktopChapters??d.chapters;
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.letter}>
      <h2>{d.greeting}</h2><p>{d.message}</p><em>{couple.filter(Boolean).join(" и ")}</em>
    </div>,
    COUNTDOWN:<div className={s.dates}>
      <Calendar date={d.date} s={s}/>
      <Countdown start={d.startsAt} title={d.countdown} s={s}/>
    </div>,
    GALLERY:<div className={s.story} data-photos={d.gallery.length>0}>
      <Album photos={d.gallery} text={d.storyText} title={h?.GALLERY||"Наша история"} s={s}/>
    </div>,
    TIMELINE:<div className={s.plan}>
      <h2>{h?.TIMELINE||"Программа"}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=><li key={i}>
        <time>{time}</time><ProgramIcon theme="svet" title={title} icon={icon}/><span>{title}</span>
      </li>)}</ol>
    </div>,
    MAP:<div className={s.venue} data-photo={!!venue.photo}>
      {venue.photo && <Image data-venue-photo="" unoptimized src={venue.photo} width={760} height={780} alt="Место встречи"/>}
      <div>
        <h2>{h?.MAP||"Место встречи"}</h2>
        {venue.name && <h3>{venue.name}</h3>}<p>{venue.address}</p>{map}
      </div>
    </div>,
    TRANSFER:<div className={s.ride}>
      <h2><SvetDrawing icon="travel" size={48}/>{h?.TRANSFER||"Трансфер"}</h2>
      <div><p>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p><p>{travel.details}</p></div>
    </div>,
    DRESS_CODE:<div className={s.glass}>
      <h2>{h?.DRESS_CODE||"Дресс-код"}</h2>
      {!!dress.colors.length && <><p>Будем рады видеть вас в этих оттенках.</p><Palette colors={dress.colors}/></>}
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i)=>
        <Image key={i} unoptimized src={src} width={880} height={880} alt={"Пример наряда "+(i+1)}/>)}</div>}
    </div>,
    WISHLIST:<div className={s.wishes}>
      <h2>{h?.WISHLIST||"Пожелания"}</h2>
      <p>{wishes.text}</p><p>{wishes.flowers}</p>
      {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
    </div>,
    COORDINATOR:<div className={s.contact}>
      <h2>{h?.COORDINATOR||c.role||"Координатор"}</h2>
      {c.photo && <Image unoptimized src={c.photo} width={433} height={375} alt=""/>}
      {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
      <h3>{c.name}</h3><Contact demo={demo} phone={c.phone}/>
    </div>,
    FAQ:<div className={s.questions}>
      <h2>{h?.FAQ||"Вопросы и ответы"}</h2>
      {d.faq.map((q,i)=><details key={i} open={demo && i===0}>
        <summary>{q.question}</summary><p>{q.answer}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.reply}>
      <h2>{h?.RSVP||"Ваш ответ"}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {reply}
    </div>,
  };
  const page=(code:Chapter)=><section key={code} className={s.chapter} data-vowly-block={code} id={prefix+code}>
    {chapters[code]}{edit?.(code)}
  </section>;
  const rows:ReactNode[]=[];
  for(let i=0;i<order.length;i++){
    const a=order[i],b=order[i+1];
    if(b && pairings[a]===b) {
      rows.push(<div className={s.spread} data-pair={a} key={a}>{page(a)}{page(b)}</div>);
      i++;
    } else rows.push(page(a));
  }
  return <article className={s.page} data-edition="svet" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} data-vowly-block="POST_WEDDING" data-photo={!!portrait} id={prefix+"POST_WEDDING"}>
        {portrait && <Image unoptimized loading="eager" src={portrait.url} width={1100} height={600} alt="Свадебная фотография"/>}
        <h1>{h?.POST_WEDDING||"Спасибо, что были рядом!"}</h1><p>{thanks.text}</p>
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом ↗</a>}
        {portrait && demo && exampleAlbum && <details>
          <summary>Смотреть альбом</summary><div className={s.examples}>
            {exampleAlbum.map((url,i)=><Image key={i} src={url} alt={"Фото "+(i+1)} width={700} height={700} unoptimized/>)}
          </div>
        </details>}
      </section> :
      <section className={s.hero} data-vowly-block="HERO" data-photo={!!portrait} id={prefix+"HERO"}>
        {portrait && <PortraitFrame photo={portrait} phone={d.mobilePortrait}/>}
        <div className={s.copy}><p>Приглашение на свадьбу</p><h1><Names s={s} couple={couple}/></h1></div>
        {edit?.("HERO")}
      </section>)}
    {rows}
    {!rehearsal && !thanks && <footer className={s.final} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <div className={s.copy}><h2>{h?.FOOTER||"До встречи!"}</h2><Names s={s} couple={couple}/></div>
      {edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
