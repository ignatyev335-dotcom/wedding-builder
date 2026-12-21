"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Chapter, Presentation } from "../contract";
import { Countdown } from "../interactive-scenes";
import { eventArt } from "../program-art";
import { EventSymbol } from "../program-icon";
import { Poster, Snapshot } from "./card";
import { Prints } from "./album";
import s from "./kadr.module.css";

const art = ["photo","welcome","vows","dinner","dance","cake","travel","map","phone","mail","neutral"];
function ink(name:string) {
  const i = art.indexOf(name);
  if(i<0) return null;
  return <i className={s.ink} aria-hidden="true" style={{maskPosition:(i%3)*50+"% "+Math.floor(i/3)*100/3+"%"}}/>;
}

function Contact({demo,phone}:{demo?:boolean;phone?:string|null}) {
  const [hint,show]=useState(false);
  if(demo) return <><button type="button" className={s.action} onClick={()=>show(true)}>Написать ↗</button>
    {hint && <p role="status">В приглашении откроются сообщения координатору.</p>}</>;
  if(!phone) return null;
  return <><a className={s.action} href={"sms:"+phone}>Написать ↗</a> <a className={s.action} href={"tel:"+phone}>Позвонить</a></>;
}

const pairs:Partial<Record<Chapter,Chapter>>={TIMELINE:"MAP",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function KadrInvitation({invitation:d,edit,prefix,demo,reply,map,rehearsal,exampleAlbum,layout}:Presentation & {layout?:import("./layout").Layout;exampleAlbum?:string[]}) {
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple,strip=[]}=d;
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  const names=couple.filter(Boolean).join(" и ");
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.welcome}><h2>{d.greeting}</h2><p>{d.message}</p></div>,
    COUNTDOWN:<Countdown start={d.startsAt} title={d.countdown} s={s}/>,
    GALLERY:<div className={s.story} data-photos={!!d.gallery.length}>
      <h2>{h?.GALLERY||"Наша история"}</h2>
      <Prints photos={d.gallery}/>
      {d.storyText && <p data-story="">{d.storyText}</p>}
    </div>,
    TIMELINE:<div className={s.plan}>
      <h2>{h?.TIMELINE||"Программа"}{ink("neutral")}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=>{
        const kind=icon??eventArt(title);
        return <li key={i}>
          <span>{ink(kind)??<EventSymbol icon={kind}/>}</span><time>{time}</time><span>{title}</span>
        </li>;
      })}</ol>
    </div>,
    MAP:<div className={s.venue}>
      <h2>{h?.MAP||"Где встречаемся"}</h2>
      {venue.photo && <Image data-venue-photo="" unoptimized src={venue.photo} width={760} height={475} alt="Место встречи"/>}
      <p>{venue.name}</p><p>{venue.address}</p>{map}
    </div>,
    TRANSFER:<div className={s.bus}>{ink("travel")}<h2>{h?.TRANSFER||"Трансфер"}</h2>
      <div><p>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p><p>{travel.details}</p></div>
    </div>,
    DRESS_CODE:<div className={s.dress}>
      <div><h2>{h?.DRESS_CODE||"Дресс-код"}</h2>
        {!!dress.colors.length && <p>Будем рады, если вы поддержите эту палитру.</p>}</div>
      {!!dress.colors.length && <div className={s.fan}>
        {dress.colors.map((color,i)=>{
          const turn=50*(i/Math.max(1,dress.colors.length-1)-.5);
          return <span key={i} style={{transform:"rotate("+(dress.colors.length===1?-8:turn)+"deg)",zIndex:dress.colors.length-i}}>
            <i style={{backgroundColor:color}}/>
          </span>;
        })}
      </div>}
      {!!dress.photos.length && <details className={s.outfits} open={!dress.colors.length}>
        <summary>Примеры образов</summary><div className={s.looks}>{dress.photos.map((src,i)=>
        <Image key={i} unoptimized src={src} width={720} height={720} alt={"Пример наряда "+(i+1)}/>)}</div>
      </details>}
    </div>,
    WISHLIST:<div className={s.wishes}>
      <h2>{h?.WISHLIST||"Пожелания"}</h2>
      {ink("photo")}<div><p>{wishes.text}</p><p>{wishes.flowers}</p>
        {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
      </div>
    </div>,
    COORDINATOR:<div className={s.contact}>
      <h2>{h?.COORDINATOR||c.role||"Координатор"}</h2>
      {c.photo && <Image unoptimized src={c.photo} width={433} height={433} alt=""/>}
      <div>{h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
        <h3>{c.name}</h3><Contact demo={demo} phone={c.phone}/></div>
    </div>,
    FAQ:<div className={s.questions}>
      <h2>{h?.FAQ||"Вопросы и ответы"}</h2>
      {d.faq.map((q,i)=><details key={i} open={demo && i===0}>
        <summary>{q.question}</summary><p>{q.answer}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.reply}>
      <h2>{h?.RSVP||"Вы с нами?"}</h2>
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
    if(b && pairs[a]===b) {
      rows.push(<div className={s.spread} data-pair={a} key={a}>{page(a)}{page(b)}</div>);
      i++;
    } else rows.push(page(a));
  }
  return <article className={s.page} data-edition="kadr" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} data-vowly-block="POST_WEDDING" data-photo={!!portrait} id={prefix+"POST_WEDDING"}>
        <h1>{h?.POST_WEDDING||"Спасибо!"}</h1>
        {portrait && <div className={s.print}><Snapshot frame={portrait} eager/><em>{names}</em></div>}
        <div><p>{thanks.text}</p>
          {portrait && thanks.url && <a className={s.action} href={thanks.url} target="_blank" rel="noopener noreferrer">Открыть альбом ↗</a>}
          {portrait && demo && exampleAlbum && <Prints photos={exampleAlbum} album/>}
        </div>
      </section> :
      <section className={s.hero} data-vowly-block="HERO" data-photo={!!strip.length} id={prefix+"HERO"}>
        <Poster layout={layout} couple={couple} date={d.date} frames={strip}/>
        {edit?.("HERO")}
      </section>)}
    {rows}
    {!rehearsal && !thanks && <footer className={s.final} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <h2>{h?.FOOTER||"До встречи!"}</h2><em>{names}</em>
      {strip.length>0 && <div className={s.print}><Snapshot frame={strip[strip.length-1]}/></div>}
      {edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
