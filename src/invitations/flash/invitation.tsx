"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import closing from "../closing.module.css";
import type { Chapter, Portrait, Presentation } from "../contract";
import { ProgramIcon } from "../program-icon";
import { Album, Calendar, Countdown, Names } from "../interactive-scenes";
import s from "./invitation.module.css";

const path = "/invitations/flash/";
function art(name:"lip"|"star"|"cherries"|"lily"|"pin"|"phone"|"letter"|"travel", className?:string) {
  const ext=["travel","phone","letter"].includes(name)?"svg":"webp";
  return <Image alt="" unoptimized src={path+name+"."+ext} width={500} height={500} className={className}/>;
}

function portrait(photo?:Portrait, mobile=false) {
  return photo && <Image fill unoptimized loading="eager" src={photo.url} alt="Портрет пары" className={mobile?s.mobile:s.wide}
    style={{objectFit:photo.fit,objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

function Contacts({phone,demo}:{phone?:string|null;demo?:boolean}) {
  const [hint,show]=useState(false);
  if(!demo && !phone)return null;
  const call=<>{art("phone")}Позвонить</>,write=<>{art("letter")}Написать</>;
  return <><div className={s.contacts}>
    {demo?<><button type="button" onClick={()=>show(true)}>{call}</button>
      <button type="button" onClick={()=>show(true)}>{write}</button></>
      :<><a href={"tel:"+phone}>{call}</a><a href={"sms:"+phone}>{write}</a></>}
  </div>{demo && hint && <p role="status">В демо контакты не подключены.</p>}</>;
}

const labels:Record<string,string>={"#fff5dc":"Молочный","#bababa":"Серебро","#575452":"Графит","#161514":"Чёрный","#d3171b":"Алый"};
const pairs:Partial<Record<Chapter,Chapter>>={WELCOME:"GALLERY",TIMELINE:"DRESS_CODE",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function FlashInvitation({invitation:d,prefix,map,reply,edit,rehearsal,demo,choose}:Presentation & {choose?:()=>void}) {
  const {contact,venue,travel,dress,wishes,thanks,couple}=d;
  const h=d.headings??{};
  const brand=d.signature!==undefined && <Link className={s.brand} prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>;
  if(thanks && !rehearsal)return <article className={s.page} data-invitation-theme="EDITORIAL" data-edition="flash" lang="ru">
    <section data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"} className={s.after}>
      {d.portrait && <Image unoptimized width={800} height={800} alt="Свадебная фотография" src={d.portrait.url}/>}
      <div>{art("star",s.star)}<h2>{h.POST_WEDDING||"Спасибо!"}</h2><p>{thanks.text}</p>
        {thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}{brand}</div>
    </section>
  </article>;
  const chapters:Chapter[]=rehearsal?["RSVP"]:d.desktopChapters??d.chapters;
  const scenes:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.hello,<>{art("cherries")}<h2>{d.greeting}</h2><p>{d.message}</p></>],
    COUNTDOWN:[s.date,<><Calendar s={s} date={d.date}/><Countdown s={s} start={d.startsAt} title={d.countdown}/></>],
    TIMELINE:[s.agenda,<><h2>{h.TIMELINE||"Программа дня"}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        <div><ProgramIcon title={title} icon={icon} theme="flash"/></div>
        <time>{time}</time><span>{title}</span></li>)}</ol></>],
    DRESS_CODE:[s.dress,<><h2>{h.DRESS_CODE||"Дресс-код"}</h2>
      {dress.colors.length>0 && <div className={s.fabrics}>
        {dress.colors.map((color,i)=><span key={i} style={{backgroundColor:color}} role="img"
          aria-label={labels[color.toLowerCase()]||"Оттенок "+(i+1)}/>)}
        {art("pin",s.pin)}{art("cherries",s.cherries)}
      </div>}</>],
    GALLERY:[s.story,<Album key="gallery" s={s} ornament={art("lip",s.stamp)} photos={d.gallery} title={h.GALLERY||"Наша история"} text={d.storyText}/>],
    MAP:[s.place,<><div>{art("pin",s.pin)}<h2>{h.MAP||"Место встречи"}</h2>
      <h3>{venue.name||"Место уточняется"}</h3><p>{venue.address||"Адрес сообщим позже"}</p>{map}</div>
      {venue.photo && <figure className={s.window}><Image className={s.snapshot} data-venue-photo="" unoptimized width={860} height={640} alt="Фото площадки" src={venue.photo}/></figure>}</>],
    TRANSFER:[s.travel,<>{art("travel")}<div><h2>{h.TRANSFER||"Трансфер"}</h2>
      <p>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p><p>{travel.details}</p></div></>],
    WISHLIST:[s.gift,<>{art("lily")}<h2>{h.WISHLIST||"Наши пожелания"}</h2>
      <p>{wishes.text}</p>{wishes.flowers&&<p>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}</>],
    COORDINATOR:[s.host,<>{contact.photo && <figure className={s.locket}><Image className={s.snapshot} unoptimized src={contact.photo} alt={contact.name} width={380} height={380}/></figure>}
      <h2>{h.COORDINATOR||contact.role||"Координатор"}</h2><p>{contact.name}</p>
      <Contacts phone={contact.phone} demo={demo}/></>],
    FAQ:[s.faq,<><h2>{h.FAQ||"Вопросы и ответы"}</h2>
      {d.faq.map(({question,answer},i)=><details key={i}><summary>{question||"Вопрос"}</summary><p>{answer||"Ответ появится позже"}</p></details>)}
      {art("cherries")}</>],
    RSVP:[s.reply,<div key="reply" className={s.panel}>{art("lip")}<h2>{h.RSVP||d.question}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}{reply}</div>],
  };
  const looks=dress.photos.length>0 && <div className={s.looks}>
    {dress.photos.map((src,i)=><Image key={i} unoptimized src={src} width={376} height={1024} alt={"Пример наряда "+(i+1)}/>)}
  </div>;
  return <article className={s.page} data-invitation-theme="EDITORIAL" data-edition="flash" lang="ru">
    {!rehearsal && <section data-vowly-block="HERO" id={prefix+"HERO"} className={s.hero}>
      <div className={s.picture}>{portrait(d.portrait)}{portrait(d.mobilePortrait??d.portrait,true)}</div>
      {art("lip",s.lip)}{art("star",s.star)}
      <div className={s.title}><small>Приглашение на свадьбу</small><h1><Names s={s} couple={couple}/></h1></div>
      {choose && <button className={s.choose} type="button" onClick={choose}>Пример фото</button>}{edit?.("HERO")}
    </section>}
    {chapters.map((code,i)=>{
      const side=pairs[code]===chapters[i+1] && pairs[code]?"left":pairs[chapters[i-1]]===code?"right":undefined;
      return <section key={code} id={prefix+code} data-vowly-block={code} data-side={side}
        style={{"--order":d.chapters.indexOf(code)} as CSSProperties} className={scenes[code][0]}>
        {scenes[code][1]}{code==="DRESS_CODE" && looks}{edit?.(code)}
      </section>;
    })}
    {!rehearsal && <footer data-vowly-block="FOOTER" id={prefix+"FOOTER"}>{art("star",s.star)}<h2 className={h.FOOTER ? closing.line : undefined}>{h.FOOTER || "До встречи!"}</h2><Names s={s} couple={couple}/>{art("lip",s.stamp)}{brand}{edit?.("FOOTER")}</footer>}
  </article>;
}
