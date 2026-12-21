"use client";

import Image from "next/image";
import { Phone, Mail } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Chapter, Portrait, Presentation } from "../contract";
import { Album, Calendar, Countdown, Names } from "../interactive-scenes";
import { ProgramIcon } from "../program-icon";
import s from "./wind.module.css";

function PortraitFrame({photo,phone}:{photo:Portrait;phone?:Portrait}) {
  const picture=(p:Portrait,cls:string)=><Image className={cls} src={p.url} alt="" fill unoptimized loading="eager"
    style={{objectFit:p.fit,objectPosition:p.position,transformOrigin:p.position,transform:"scale("+p.zoom+")"}}/>;
  return <div className={s.photo}>{picture(photo,s.wide)}{picture(phone??photo,s.narrow)}</div>;
}

export function WindInvitation({invitation:d,edit,prefix,demo,reply,map,rehearsal}:Presentation) {
  const [hint,setHint]=useState("");
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks}=d;
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.desktopChapters??d.chapters;
  const scenes:Record<Chapter,ReactNode>={
    WELCOME:<><h2>{d.greeting}</h2><p>{d.message}</p></>,
    COUNTDOWN:<div className={s.dates}>
      <Image className={s.veil} src="/invitations/wind/seam.webp" width={729} height={72} alt="" unoptimized/>
      <Calendar date={d.date} s={s}/>
      <Countdown start={d.startsAt} title={d.countdown} s={s}/>
    </div>,
    GALLERY:<div className={s.story}>
      <Album photos={d.gallery} text={d.storyText} title={h?.GALLERY||"Наша история"} s={s}/>
    </div>,
    TIMELINE:<><h2>{h?.TIMELINE||"Программа"}</h2>
      <ol className={s.plan}>{d.schedule.map(({title,time,icon},i)=><li key={i}>
        <ProgramIcon theme="wind" title={title} icon={icon} size={28}/>
        {time&&<time>{time}</time>}<span>{title}</span>
      </li>)}</ol></>,
    MAP:<><h2>{h?.MAP||"Место встречи"}</h2>
      {venue.photo&&<div className={s.place}><Image unoptimized data-venue-photo="" width={620} height={420} src={venue.photo} alt="Место встречи"/></div>}
      <h3>{venue.name}</h3><p>{venue.address}</p>{map}</>,
    TRANSFER:<><h2>{h?.TRANSFER||"Трансфер"}</h2>
      <p>{travel.time} {travel.from}</p><p>{travel.details}</p></>,
    DRESS_CODE:<><h2>{h?.DRESS_CODE||"Дресс-код"}</h2>
      {dress.colors.length>0&&<p>Будем рады видеть вас в этих оттенках.</p>}
      <div className={s.swatches}>{dress.colors.map((color,i)=><span key={i} style={{backgroundColor:color}}
        role="img" aria-label={"Оттенок "+(i+1)}/>)}</div>
      <div className={s.outfits}>{dress.photos.map((src,i)=><Image key={i} unoptimized src={src} width={460} height={480} alt={"Образ "+(i+1)}/>)}</div></>,
    WISHLIST:<><h2>{h?.WISHLIST||"Пожелания"}</h2>
      <p>{wishes.text}</p><p>{wishes.flowers}</p>
      {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}</>,
    COORDINATOR:<><h2>{h?.COORDINATOR||c.role||"Координатор"}</h2>
      {c.photo&&<Image unoptimized src={c.photo} width={104} height={104} alt=""/>}
      {h?.COORDINATOR&&h.COORDINATOR!==c.role&&<p>{c.role}</p>}<h3>{c.name}</h3>
      {demo?<><button type="button" onClick={()=>setHint("В приглашении откроется набор номера.")}><Phone size={18} aria-hidden/>Позвонить</button>
        <button type="button" onClick={()=>setHint("В приглашении откроются сообщения.")}><Mail size={18} aria-hidden/>Написать</button>
        <p role="status">{hint}</p></>:c.phone&&<><a href={"tel:"+c.phone}><Phone size={18} aria-hidden/>Позвонить</a><a href={"sms:"+c.phone}><Mail size={18} aria-hidden/>Написать</a></>}</>,
    FAQ:<><h2>{h?.FAQ||"Вопросы и ответы"}</h2>
      {d.faq.map((q,i)=><details key={i}><summary>{q.question}</summary><p>{q.answer}</p></details>)}</>,
    RSVP:<><h2>{h?.RSVP||d.question}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {reply}</>,
  };
  const page=(code:Chapter)=><section key={code} className={code==="WELCOME"?s.welcome:s.sheet} data-vowly-block={code} id={prefix+code}>
    {scenes[code]}{edit?.(code)}
  </section>;
  const rows:ReactNode[]=[];
  for(let i=0;i<order.length;i++){
    const a=order[i],b=order[i+1];
    if((a==="TIMELINE"&&b==="MAP")||(a==="WISHLIST"&&b==="COORDINATOR")){
      rows.push(<div key={a} className={s.spread}>{page(a)}{page(b)}</div>);
      i++;
    }else rows.push(page(a));
  }
  return <article className={[s.page,d.portrait&&!thanks?s.has:"",demo?s.demo:""].join(" ")} data-edition="wind" lang="ru">
    {!rehearsal&&(thanks?<section className={s.sheet} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
      {d.portrait&&<Image className={s.keepsake} src={d.portrait.url} alt="Свадебная фотография" width={780} height={780} loading="eager" unoptimized/>}
      <h1>{h?.POST_WEDDING||"Спасибо, что были рядом!"}</h1><p>{thanks.text}</p>
      {d.portrait&&thanks.url&&<a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
    </section>:<section className={s.hero} data-vowly-block="HERO" id={prefix+"HERO"}>
      <Image className={s.veil} src="/invitations/wind/veil.webp" width={1536} height={1024} alt="" unoptimized loading="eager"/>
      {d.portrait&&<PortraitFrame photo={d.portrait} phone={d.mobilePortrait}/>}
      <div className={s.copy}><h1><Names s={s} couple={d.couple}/></h1><p>Приглашение на свадьбу</p></div>
      {edit?.("HERO")}
    </section>)}
    {rows}
    {!rehearsal&&!thanks&&<footer className={s.final} id={prefix+"FOOTER"} data-vowly-block="FOOTER">
      <h2>{h?.FOOTER||"До встречи!"}</h2><Names s={s} couple={d.couple}/>{edit?.("FOOTER")}</footer>}
    {!rehearsal&&d.signature!==undefined&&<Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
