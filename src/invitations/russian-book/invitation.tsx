"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Chapter, Presentation } from "../contract";
import { Album } from "./album";
import { BookOpening } from "./binding";
import { Countdown, WeddingDate } from "./dates";
import s from "./invitation.module.css";

function Stitch() {
  return <svg className={s.stitch} viewBox="0 0 236 28" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    {Array.from({length:11},(_,i)=><path key={i} transform={"translate("+(i*20+18)+" 14) scale("+(1-Math.abs(5-i)*.11)+")"}
      d="M-12 0 0-12 12 0 0 12Z M-4-4 4 4 M4-4-4 4 M-12-8-8-12 M8 12 12 8 M8-12 12-8 M-12 8-8 12"/>)}
  </svg>;
}

function Response({question,children}:{question:string; children:ReactNode}) {
  return <div className={s.answer}>
    <div className={s.envelope} aria-hidden="true"><em>Ваш ответ</em></div>
    <div className={s.form}>
      <Stitch/>
      <h2>{question}</h2>
      {children}
    </div>
  </div>;
}

export function RussianBook({invitation:d,prefix,editing,rehearsal,map,reply,edit,demo}:Presentation) {
  const [unfolded,setUnfolded]=useState(false);
  const expanded=editing || d.thanks || unfolded;
  const {travel,venue,contact,wishes,dress}=d;
  const hasLetter=d.chapters.includes("WELCOME");
  const weddingDate=new Date(d.date+"T12:00:00Z");
  const dateText=Number.isFinite(weddingDate.getTime()) ? weddingDate.toLocaleDateString("ru-RU",{
    day:"numeric",month:"long",year:"numeric",timeZone:"UTC",
  }).replace(/\sг\.$/,"") : "";
  const answer=<Response question={d.question}>{reply}</Response>;

  if(rehearsal) return <div className="public-invitation" data-invitation-ready="true" data-public-theme="FIREBIRD">
    {!d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета не видна гостям. Здесь её можно проверить.</p>}
    <article className={s.book}><section data-vowly-block="RSVP">{answer}</section></article>
  </div>;

  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.dateScene}>
      <div>
        <Stitch/>
        <h2>{expanded ? "День нашей свадьбы" : d.greeting}</h2>
        {!expanded && <p>{d.message}</p>}
        <em>{dateText}</em>
      </div>
      <WeddingDate date={d.date}/>
    </div>,
    COUNTDOWN:<div className={s.watch}><h2>{d.countdown}</h2><Countdown startsAt={d.startsAt}/></div>,
    GALLERY:<Album photos={d.gallery}/>,
    TIMELINE:<div className={s.schedule}>
      <div className={s.garden}>
        <h2>Программа дня</h2>
        <Image src="/invitations/russian-book/garden.webp" alt="" width={1536} height={864} unoptimized/>
      </div>
      <ol>{d.schedule.map(({title,time},i)=><li key={i}>
        <time dateTime={time}>{time}</time><i aria-hidden="true"/><span>{title}</span>
      </li>)}</ol>
    </div>,
    MAP:<div className={s.venue}>
      {venue.photo && <div className={s.postcard}>
        <Image data-venue-photo="" src={venue.photo} width={760} height={540} unoptimized alt={venue.name || "Место встречи"}/>
        <em>{dateText}</em>
      </div>}
      <div>
        <Stitch/>
        <h2>{venue.name || "Место встречи"}</h2>
        <p>{venue.address || "Адрес сообщим позже"}</p>{map}
      </div>
    </div>,
    TRANSFER:<div className={s.ticket}>
      <div><small>Трансфер</small><strong>{travel.time || "В путь"}</strong></div>
      <div><h2>{travel.from || "Дорога на праздник"}</h2>
        <p>{travel.details || (!travel.time && !travel.from && "Место и время сбора сообщим позже.")}</p>
        {demo && <small>Пример маршрута</small>}
      </div>
    </div>,
    DRESS_CODE:<div className={s.tailor}>
      <div>
        <h2>Наряды гостей</h2>
        {!!dress.colors.length && <>
          <p>Будем рады, если вы выберете для праздника один из этих оттенков.</p>
          <div className={s.samples}>{dress.colors.map((color,i)=>
            <span key={i} role="img" aria-label={color} style={{backgroundColor:color}}/>)}</div>
        </>}
      </div>
      {!!dress.photos.length && <div className={s.wardrobe}>{dress.photos.map((url,i)=>
        <Image src={url} key={i} width={280} height={390} alt={"Пример наряда "+(i+1)} unoptimized/>)}</div>}
    </div>,
    WISHLIST:<div className={s.note}>
      <h2>Наши пожелания</h2>
      {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
      {!!wishes.gifts.length && <ul>{wishes.gifts.map(({title,href},i)=><li key={i}>
        {href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}
      </li>)}</ul>}
      <Stitch/>
    </div>,
    COORDINATOR:<div className={s.contact}>
      {contact.photo && <Image src={contact.photo} width={240} height={310} alt={contact.name} unoptimized/>}
      <div>
        <small>{contact.role || "Координатор свадьбы"}</small>
        <h2>{contact.name}</h2>
        {demo ? <details><summary>Связаться с координатором</summary><p>Здесь появятся кнопки звонка и сообщения.</p></details> :
          contact.phone && <p><a href={"tel:"+contact.phone}>Позвонить</a> · <a href={"sms:"+contact.phone}>Написать</a></p>}
      </div>
    </div>,
    FAQ:<div className={s.faq}>
      <h2>Вопросы и ответы</h2>
      {d.faq.map(({question,answer},i)=><details key={i}>
        <summary>{question || "Вопрос"}</summary><p>{answer}</p>
      </details>)}
    </div>,
    RSVP:answer,
  };

  return <article className={s.book} lang="ru" data-invitation-theme="RUSSIAN_BOOK" data-reader={!editing || undefined}>
    <section data-vowly-block="HERO" id={prefix+"HERO"}>
      <BookOpening key={editing?"editing":"guest"} story={d} editing={editing} hasLetter={hasLetter} onTurn={setUnfolded}/>
      {edit?.("HERO")}
    </section>
    {d.thanks && <section id={prefix+"POST_WEDDING"} data-vowly-block="POST_WEDDING">
      <Stitch/><h2>Воспоминания о нашем дне</h2>
      {d.thanks.url && <a className={s.action} href={d.thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии</a>}
    </section>}
    {d.chapters.map(code=><section key={code} id={prefix+code} data-vowly-block={code}>
      {chapters[code]}
      {edit?.(code)}
    </section>)}
    <footer>
      <Stitch/><em>С любовью,</em>
      <strong>{d.couple.filter(Boolean).join(" да ")}</strong>
      {demo && !d.thanks && <Link prefetch={false} className={s.action} href="/demo/firebird/after-wedding">Как выглядит после свадьбы</Link>}
      {d.signature !== undefined && <small>{d.signature.includes("Пара зовёт")
        ? <Link prefetch={false} href="/">{d.signature}</Link>
        : <>{d.signature} <Link prefetch={false} href="/">Пара зовёт</Link></>}</small>}
    </footer>
  </article>;
}
