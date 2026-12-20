"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import type { Chapter, Portrait, Presentation } from "../contract";
import { Album, Calendar, Countdown, Names } from "../interactive-scenes";
import { eventArt } from "../program-art";
import { EventDrawing } from "./event-drawing";
import s from "./invitation.module.css";

const art = "/invitations/zemlyanika/";
const jars = ["days", "hours", "minutes", "seconds"];

function Picture({ photo, mobile }: { photo: Portrait; mobile?: boolean }) {
  return <Image alt="" fill unoptimized loading="eager" src={photo.url} className={mobile ? s.mobile : s.desktop}
    style={{ objectPosition:photo.position, objectFit:photo.fit, transformOrigin:photo.position, transform:"scale("+photo.zoom+")" }}/>;
}

function Salute() {
  const id = useId();
  return <svg className={s.salute} viewBox="0 0 360 62" aria-label="Приглашение на свадьбу" role="img">
    <defs><path id={id} d="M 10,72 Q 180,-32 350,72"/></defs>
    <text textAnchor="middle"><textPath href={"#"+id} startOffset="50%">ПРИГЛАШЕНИЕ НА СВАДЬБУ</textPath></text>
  </svg>;
}

export function Zemlyanika({invitation:d, prefix, demo, edit, map, reply, rehearsal, choose}: Presentation & {choose?:()=>void}) {
  const [notice, setNotice] = useState("");
  const {contact, venue, travel, wishes, dress, thanks, headings:h} = d;
  const title = (id: Exclude<Chapter,"COUNTDOWN">, fallback:string) => h?.[id] || fallback;
  const names = <Names s={s} couple={d.couple}/>;
  const chapters: Chapter[] = rehearsal ? ["RSVP"] : thanks ? [] : d.chapters;
  const scenes: Record<Chapter, ReactNode> = {
    WELCOME: <div className={s.welcome}>
      <h2>{d.greeting}</h2><p>{d.message}</p>
    </div>,
    COUNTDOWN: <div className={s.picnic}>
      <Calendar s={s} date={d.date}/>
      <Countdown s={s} start={d.startsAt} title={d.countdown || "До нашей встречи"}
        background={i=>"url("+art+jars[i]+".webp)"}/>
    </div>,
    GALLERY: <div className={s.gallery}>
      <Album s={s} photos={d.gallery} text={d.storyText} title={title("GALLERY","Наша история")}/>
    </div>,
    TIMELINE: <div className={s.day}>
      <h2>{title("TIMELINE","Программа дня")}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        <time>{time}</time><EventDrawing className={s.event} icon={icon ?? eventArt(title)}/>
        <span>{title}</span>
      </li>)}</ol>
    </div>,
    MAP: <div className={s.venue}>
      <h2>{title("MAP","Место встречи")}</h2>
      {venue.photo && <div className={s.arch}><Image data-venue-photo="" unoptimized src={venue.photo} alt="Место проведения свадьбы" width={720} height={540}/></div>}
      <h3>{venue.name || "Место уточняется"}</h3>
      <p>{venue.address || "Адрес сообщим позже"}</p>{map}
    </div>,
    TRANSFER: <div className={s.trip}>
      <div><h2>{title("TRANSFER","Трансфер")}</h2>
        <p><time>{travel.time}</time> {travel.from}</p>
        {travel.details && <p>{travel.details}</p>}</div>
    </div>,
    DRESS_CODE: <div className={s.dress}>
      <h2>{title("DRESS_CODE","Дресс-код")}</h2>
      {dress.colors.length>0 && <>
        <p>Будем рады видеть вас в этих оттенках.</p>
        <div className={s.fabric}>{dress.colors.map((color,i)=>
          <span key={i} style={{backgroundColor:color}} role="img" aria-label={"Оттенок "+(i+1)}/>)}</div>
      </>}
      {dress.photos.length>0 && <div className={s.clothes}>{dress.photos.map((src,i)=>
        <Image key={i} unoptimized src={src} width={280} height={380} alt={"Образ "+(i+1)}/>)}</div>}
    </div>,
    WISHLIST: <div className={s.wishes}>
      <h2>{title("WISHLIST","Наши пожелания")}</h2>
      {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=>href
        ? <a key={i} href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>
        : <p key={i}>{title}</p>)}
    </div>,
    COORDINATOR: <div className={s.person}>
      {contact.photo && <Image unoptimized src={contact.photo} alt="" width={136} height={136}/>}
      <div>
        <h2>{title("COORDINATOR",contact.role || "Координатор")}</h2>
        {h?.COORDINATOR && h.COORDINATOR!==contact.role && <p>{contact.role}</p>}
        <h3>{contact.name}</h3>
      </div>
      {demo ? <>
        <button type="button" onClick={()=>setNotice("В приглашении откроется набор номера.")}>Позвонить</button>
        <button type="button" onClick={()=>setNotice("В приглашении откроются сообщения.")}>Написать</button>
        {notice && <p role="status">{notice}</p>}
      </> : contact.phone && <>
        <a href={"tel:"+contact.phone}>Позвонить</a><a href={"sms:"+contact.phone}>Написать</a>
      </>}
    </div>,
    FAQ: <div className={s.faq}>
      <h2>{title("FAQ","Вопросы и ответы")}</h2>
      {d.faq.map(({question,answer},i)=><details key={i}>
        <summary>{question || "Вопрос"}</summary><p>{answer || "Ответ появится позже"}</p>
      </details>)}
    </div>,
    RSVP: <div className={s.response}>
      <h2>{title("RSVP",d.question || "Вы будете с нами?")}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {reply}
    </div>,
  };

  const section = (code: Chapter) => <section key={code} id={prefix+code} data-vowly-block={code}
    className={s.scene} style={{"--order":chapters.indexOf(code)} as CSSProperties}>
    {scenes[code]}{edit?.(code)}
  </section>;
  const pairs: Partial<Record<Chapter,Chapter>> = {TIMELINE:"MAP", DRESS_CODE:"WISHLIST", COORDINATOR:"FAQ"};
  const order = rehearsal || thanks ? chapters : d.desktopChapters ?? chapters;
  const rows: ReactNode[] = [];
  for (let i=0;i<order.length;i++) {
    const code = order[i];
    if (pairs[code] && pairs[code]===order[i+1]) {
      rows.push(<div key={code} className={s.spread}>{section(code)}{section(order[++i])}</div>);
    } else rows.push(section(code));
  }

  return <article className={s.page} data-edition="zemlyanika" lang="ru">
    {!rehearsal && !thanks && <section id={prefix+"HERO"} data-vowly-block="HERO" className={s.hero}>
      <div className={s.front}>
        {d.portrait && <div className={s.mount}><div className={s.portrait}>
          <Picture photo={d.portrait}/><Picture photo={d.mobilePortrait ?? d.portrait} mobile/>
        </div></div>}
        <div className={s.caption}><Salute/><h1>{names}</h1></div>
      </div>{choose && <button className={s.replace} type="button" onClick={choose}>Пример фото</button>}{edit?.("HERO")}
    </section>}
    {!rehearsal && thanks && <section className={s.scene} id={prefix+"POST_WEDDING"} data-vowly-block="POST_WEDDING">
      <div className={s.thanks}>
        {d.portrait && <div className={s.portrait}><Picture photo={d.portrait}/><Picture mobile photo={d.portrait}/></div>}
        <h1>{h?.POST_WEDDING || "Спасибо, что были рядом!"}</h1>
        <p>{thanks.text}</p>
        {d.portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}
      </div>
    </section>}
    <div className={s.rows} data-summer-chapters="">{rows}</div>
    {!rehearsal && <footer className={s.final} id={prefix+"FOOTER"} data-vowly-block="FOOTER">
      {!thanks && <><p>{h?.FOOTER || "До встречи!"}</p><div>{names}</div>{edit?.("FOOTER")}</>}
      {d.signature!==undefined && <Link prefetch={false} href="/">{d.signature || "Пара зовёт"}</Link>}
    </footer>}
  </article>;
}
