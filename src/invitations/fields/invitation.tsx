"use client";

import Image from "next/image";
import { ProgramIcon } from "../program-icon";
import { Story } from "../story";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import closing from "../closing.module.css";
import type { Chapter, Portrait, Presentation } from "../contract";
import s from "./fields.module.css";

function Clock({start}:{start:number}) {
  const [now,setNow] = useState<number>();
  useEffect(()=>{
    const tick = ()=>setNow(Date.now());
    tick();
    const id = setInterval(tick,1000);
    return ()=>clearInterval(id);
  },[]);
  const sec = Math.max(0, Math.floor((start-(now ?? start))/1000)) || 0;
  const values = [Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
  return <div className={s.clock} role="timer">{["дней","часов","минут","секунд"].map((unit,i)=>
    <div key={unit}>{now ? String(values[i]).padStart(2,"0") : "··"}<small>{unit}</small></div>)}</div>;
}

function Month({date}:{date:Date}) {
  const year=date.getUTCFullYear(), month=date.getUTCMonth();
  const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const length=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  return <div className={s.month}>
    <h2>{date.toLocaleDateString("ru",{month:"long",timeZone:"UTC"})} {year}</h2>
    <div>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(day=><small key={day}>{day}</small>)}
      {Array.from({length},(_,i)=><span key={i} style={i===0?{gridColumnStart:offset+1}:undefined}
        aria-current={i+1===date.getUTCDate()?"date":undefined}>{i+1}</span>)}</div>
  </div>;
}

function Photo({photo,phone}:{photo?:Portrait;phone?:boolean}) {
  return photo && <Image src={photo.url} className={phone?s.mobile:s.desktop} alt="" fill unoptimized loading="eager"
    style={{objectFit:photo.fit,objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

export function FieldsInvitation({invitation:d,prefix,album,map,reply,edit,rehearsal,demo,choose}:Presentation & {
  album: ReactNode; choose?:()=>void;
}) {
  const day = new Date(d.date.slice(0,10)+"T00:00:00Z");
  const valid = Number.isFinite(day.getTime());
  const names = <>{d.couple[0]} <i>и</i> {d.couple[1]}</>;
  const initials = <div className={s.seal}>{d.couple.map(n=>n[0]).join("")}</div>;
  const {contact, venue, travel, dress, wishes, thanks} = d;
  const chapters:Chapter[] = rehearsal ? ["RSVP"] : d.chapters;
  const h = d.headings ?? {};
  const title = (code:Exclude<Chapter,"COUNTDOWN">, text:string) => <><h2>{h[code] || text}</h2></>;
  const scenes:Record<Chapter,ReactNode> = {
    WELCOME:<div className={s.letter}>
      <h2>{d.greeting}</h2><p>{d.message}</p>
      {initials}
    </div>,
    COUNTDOWN:<div className={s.date}>
      {valid && <Month date={day}/>}
      <div className={s.timer}><h2>{d.countdown.trim() || "До свадьбы осталось"}</h2>{valid && <Clock start={d.startsAt}/>}</div>
    </div>,
    GALLERY:<div className={s.album}>{title("GALLERY","Наша история")}<Story text={d.storyText}/>{d.gallery.length>0 && album}</div>,
    TIMELINE:<div className={s.program}>
      <div>{title("TIMELINE","Программа дня")}</div>
      <ol>{d.schedule.map(({time,title,icon},index)=>
        <li key={index}><time>{time}</time><ProgramIcon icon={icon} title={title} theme="fields"/><span>{title}</span></li>)}</ol>
    </div>,
    MAP:<div className={s.place}>{title("MAP","Место встречи")}<div className={s.venue}>
      {venue.photo && <Image data-venue-photo="" src={venue.photo} width={1100} height={780} alt="Фото площадки" unoptimized/>}
      <div><h3>{venue.name || "Место уточняется"}</h3>
        <p>{venue.address || "Адрес сообщим позже"}</p>{map}</div></div>
    </div>,
    TRANSFER:<div>{title("TRANSFER","Трансфер")}
      <time>{travel.time}</time><h3>{travel.from}</h3>
      <p>{travel.details}</p>
    </div>,
    DRESS_CODE:<div>{title("DRESS_CODE","Дресс-код")}
      {dress.colors.length>0 && <>
        <p>Будем рады видеть вас в этих оттенках.</p>
        <div className={s.ribbon}>{dress.colors.map((color,i)=>
          <span key={i} style={{color}} title={color} aria-label={color}/>)}</div>
      </>}
      {dress.photos.length>0 && <div className={s.outfits}>{dress.photos.map((src,i)=>
        <Image key={i} src={src} width={320} height={420} alt={"Образ "+(i+1)} unoptimized/>)}</div>}
    </div>,
    WISHLIST:<div>{title("WISHLIST","Наши пожелания")}
      <p>{wishes.text}</p>{wishes.flowers && <p>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=>href
        ? <a className={s.link} key={i} href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>
        : <p key={i}>{title}</p>)}
    </div>,
    COORDINATOR:<div>{title("COORDINATOR","Координатор")}
      {contact.photo ? <Image className={s.contact} src={contact.photo} alt="" width={160} height={160} unoptimized/> : null}
      <h3>{contact.name}</h3><p>{contact.role}</p>
      {contact.phone && <><a className={s.link} href={"tel:"+contact.phone}>Позвонить</a>
        <a className={s.link} href={"sms:"+contact.phone}>Написать</a></>}
      {demo && <p>Здесь появятся контакты координатора.</p>}
    </div>,
    FAQ:<div className={s.questions}>{title("FAQ","Вопросы и ответы")}
      {d.faq.map(({question,answer},i)=><details key={i}>
        <summary>{question || "Вопрос"}</summary><p>{answer || "Ответ появится позже"}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.answer}>
      {title("RSVP",d.question)}
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {reply}
    </div>,
  };
  return <article className={s.page} data-invitation-theme="EDITORIAL" data-edition="fields" lang="ru">
    {!rehearsal && (!thanks || d.portrait) && <section className={s.hero} data-vowly-block="HERO" id={prefix+"HERO"}><Photo photo={d.portrait}/><Photo phone photo={d.mobilePortrait ?? d.portrait}/>
      <div><small>{thanks?"После свадьбы":"Приглашение на свадьбу"}</small><h1>{names}</h1>
        {valid && <time>{day.toLocaleDateString("ru",{day:"numeric",month:"long",timeZone:"UTC"})} {day.getUTCFullYear()}</time>}
        {choose && <button type="button" onClick={choose}>Заменить пример фото</button>}
      </div>{edit?.("HERO")}</section>}
    {!rehearsal && thanks && <section className={s.scene} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
      <div>{initials}<h2>{h.POST_WEDDING || "Спасибо, что были рядом"}</h2><p>{thanks.text}</p>
        {thanks.url && <a className={s.link} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}
        {d.signature !== undefined && <p><Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link></p>}
      </div>
    </section>}
    {chapters.map(code=><section className={s.scene} data-vowly-block={code} key={code} id={prefix+code}>
      {scenes[code]}{edit?.(code)}
    </section>)}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.signoff} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <small className={h.FOOTER ? closing.line : undefined}>{h.FOOTER || "С любовью"}</small><p>{names}</p>
      {d.signature !== undefined && <Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
      {edit?.("FOOTER")}
    </footer>}
    {!rehearsal && !thanks && d.hideFooter && d.signature !== undefined && <Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
  </article>;
}
