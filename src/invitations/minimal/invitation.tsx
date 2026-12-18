"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin, Plus } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { Chapter, Portrait, Presentation } from "../contract";
import s from "./album.module.css";

function Rings() {
  return <svg className={s.rings} viewBox="0 0 44 24" aria-hidden="true">
    <circle cx="15" cy="12" r="10"/><circle cx="29" cy="12" r="10"/>
  </svg>;
}

function Cover({photo,mobile,arch}:{photo?:Portrait;mobile?:Portrait;arch:boolean}) {
  if (!photo) return null;
  const shot = (p:Portrait,style?:string) => <Image className={style} unoptimized loading="eager"
    src={p.url} width={920} height={1150} alt="Портрет пары"
    style={{objectFit:p.fit,objectPosition:p.position,transform:"scale("+p.zoom+")",transformOrigin:p.position}}/>;
  return <div className={s.frame+(arch?" "+s.arch:"")}>
    {shot(photo,mobile?s.desktop:undefined)}{mobile && shot(mobile,s.mobile)}
  </div>;
}

function plural(n:number,forms:string[]) {
  return forms[n%100>=11 && n%100<=14 ? 2 : n%10===1 ? 0 : n%10>=2 && n%10<=4 ? 1 : 2];
}

function Calendar({date,start,now,title}:{date:string;start:number;now:number;title:string}) {
  const day = new Date(date+"T12:00:00Z");
  const year=day.getUTCFullYear(), month=day.getUTCMonth();
  const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const left=Math.max(0,Math.ceil((start-now)/60000));
  const units=[["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"]];
  return <>
    <div><small>{left?title:"День свадьбы"}</small>
      <h2 aria-label={day.toLocaleDateString("ru",{dateStyle:"long",timeZone:"UTC"})}>{day.toLocaleDateString("ru",{month:"long",timeZone:"UTC"})} {year}</h2>
      <p>{day.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"})} · {new Date(start).toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Moscow"})}</p>
      {left>0 && <div className={s.counter}>{[Math.floor(left/1440),Math.floor(left/60)%24,left%60].map((n,i)=>
        <span key={i}>{now ? String(n).padStart(2,"0") : "··"}<small>{plural(now ? n : 0,units[i])}</small></span>)}</div>}
    </div>
    <div className={s.grid} data-whisper-calendar="" data-invitation-date={date}>
      {["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(w=><small key={w}>{w}</small>)}
      {Array.from({length:days},(_,i)=><span key={i} style={i===0?{gridColumnStart:offset+1}:undefined}
        data-selected-day={day.getUTCDate()===i+1?date:undefined}
        aria-label={day.getUTCDate()===i+1?(i+1)+", день свадьбы":undefined}>{i+1}</span>)}
    </div>
  </>;
}

function Gallery({photos}:{photos:string[]}) {
  const [index,setIndex]=useState(0);
  const current=index%photos.length;
  return <>
    <div><small>Из нашего альбома</small><h2>Наша история</h2>
      {photos.length>1 && <nav aria-label="Фотографии">
        <button type="button" aria-label="Предыдущий кадр" onClick={()=>setIndex((current+photos.length-1)%photos.length)}><ArrowRight style={{transform:"rotate(180deg)"}}/></button>
        <span aria-live="polite">{current+1} / {photos.length}</span>
        <button type="button" aria-label="Следующий кадр" onClick={()=>setIndex((current+1)%photos.length)}><ArrowRight/></button>
      </nav>}
    </div>
    <figure><Image unoptimized width={800} height={1000} src={photos[current]} alt={"Фотография "+(current+1)}/></figure>
  </>;
}

type Props=Presentation & {now:number;arch:boolean};
export function MinimalAlbum({invitation:d,prefix,edit,reply,map,demo,rehearsal,now,arch}:Props) {
  const {contact,travel,dress,wishes,venue,thanks}=d;
  const names=d.couple.filter(Boolean);
  const responds=d.chapters.includes("RSVP");
  const photo=<Cover photo={d.portrait} mobile={d.mobilePortrait} arch={arch && !thanks}/>;
  const chapters:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.letter,<div key="letter"><small>Личное письмо</small><h2>{d.greeting.replaceAll(" и "," и\u00a0")}</h2><p>{d.message}</p><Rings/></div>],
    COUNTDOWN:[s.date+" "+s.split,<Calendar key="calendar" date={d.date} start={d.startsAt} title={d.countdown} now={now}/>],
    GALLERY:[s.story+" "+s.split,<Gallery key="gallery" photos={d.gallery}/>],
    TIMELINE:[s.plan+" "+s.split,<>
      <div><small>Наш праздник</small><h2>Программа дня</h2></div>
      <ol>{d.schedule.map(({time,title},i)=><li key={i}><time>{time}</time><span>{title}</span></li>)}</ol>
    </>],
    MAP:[s.place,<>
      {venue.photo && <Image src={venue.photo} width={1600} height={900} unoptimized alt={venue.name}/>}
      <div><small>Место встречи</small><h2>{venue.name || "Место уточняется"}</h2><p>{venue.address}</p>
        {map && <details className={s.map}><summary><MapPin/>Открыть карту<Plus/></summary>{map}</details>}
      </div>
    </>],
    TRANSFER:[s.ride+" "+s.split,<>
      <div><small>Трансфер</small><h2>Как добраться</h2></div>
      <div><p>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p><p>{travel.details}</p>
        {responds && <a className={s.line} href={"#"+prefix+"RSVP"}>К анкете <ArrowRight/></a>}</div>
    </>],
    DRESS_CODE:[s.dress,<>
      <small>Наряды гостей</small><h2>Оттенки вечера</h2>
      {!!dress.colors.length && <><p>Будем рады, если в вашем образе появится один из этих цветов.</p>
        <div className={s.silk}>{dress.colors.map((c,i)=><span key={i} style={{"--c":c} as CSSProperties} aria-label={c}/>)}</div></>}
      {!!dress.photos.length && <div className={s.examples}>{dress.photos.map((src,i)=>
        <Image key={i} unoptimized width={480} height={600} alt="Пример наряда" src={src}/>)}</div>}
    </>],
    WISHLIST:[s.wishes+" "+s.split,<>
      <Image src="/vowly/whisper/story-vase.webp" unoptimized alt="" width={400} height={500}/>
      <div><h2>Наши пожелания</h2><p>{wishes.text}</p>{wishes.flowers && <p>{wishes.flowers}</p>}
        {!!wishes.gifts.length && <details><summary>Список подарков<Plus/></summary>
          {wishes.gifts.map(({title,href},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} <ArrowUpRight/></a>:title}</p>)}
        </details>}</div>
    </>],
    COORDINATOR:[s.contact+" "+s.split,<>
      <div><small>{contact.role || "Координатор"}</small><h2>{contact.name}</h2></div>
      <div>{contact.photo && <Image src={contact.photo} alt={contact.name} unoptimized width={220} height={220}/>}
        {contact.phone ? <><a href={"tel:"+contact.phone}>Позвонить</a> · <a href={"sms:"+contact.phone}>Написать</a></> :
          demo && <p>Здесь появятся контакты координатора.</p>}</div>
    </>],
    FAQ:[s.faq+" "+s.split,<>
      <h2>Вопросы и ответы</h2><div>{d.faq.map(({question,answer},i)=>
        <details key={i}><summary>{question}<Plus/></summary><p>{answer}</p></details>)}</div>
    </>],
    RSVP:[s.answer+" "+s.split,<><h2>{d.question}</h2><div>{reply}</div></>],
  };
  const sections:Chapter[]=rehearsal?["RSVP"]:d.chapters;
  return <div className={s.canvas} data-invitation-ready="true" data-public-theme="WHISPER">
    <article lang="ru" className={s.page} data-invitation-theme="WHISPER" data-minimal-edition="ALBUM">
      {!rehearsal && <section className={thanks?s.after+" "+(d.portrait?s.split:s.solo):s.hero} id={prefix+"HERO"} data-vowly-block="HERO">
        {thanks ? <>{photo}<div id={prefix+"POST_WEDDING"} data-vowly-block="POST_WEDDING">
          <small>{names.join(" и ")}</small><h2>Спасибо, что были рядом</h2><p>{thanks.text}</p>
          {thanks.url && <a className={s.action} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии <ArrowUpRight/></a>}
        </div></> : <>
          <header><span>Свадебное приглашение</span><Rings/>{responds && <a href={"#"+prefix+"RSVP"}>Ответить <ArrowUpRight/></a>}</header>
          <div className={s.cover} data-whisper-cover={!d.portrait?"stationery":arch?"frame":"photo"}>
            {photo}<h1>{names[0]}{names[1] && <><i>и</i>{names[1]}</>}</h1>
          </div>
        </>}
        {edit?.("HERO")}
      </section>}
      {sections.map(code=><section key={code} className={chapters[code][0]} id={prefix+code} data-vowly-block={code}>
        {chapters[code][1]}{edit?.(code)}
      </section>)}
      {!rehearsal && <footer><Rings/>{!thanks && <h2>До встречи!</h2>}<small>{names.join(" и ")}</small>
        {demo && !thanks && <Link prefetch={false} className={s.line} href="/demo/minimal-whisper/after-wedding">После свадьбы</Link>}
        {d.signature!==undefined && <small><Link prefetch={false} href="/">{d.signature || "Пара зовёт"}</Link></small>}
      </footer>}
    </article>
  </div>;
}
