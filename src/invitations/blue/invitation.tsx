"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { blockSpacing } from "../block-spacing";
import type { Chapter, Presentation } from "../contract";
import { Calendar, Countdown, Names } from "../interactive-scenes";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { BlueCover } from "./card";
import s from "./blue.module.css";

function Contact({demo,phone}:{demo?:boolean;phone?:string|null}) {
  const [hint,explain]=useState(false);
  if (!phone && !demo) return null;
  const call=<><i aria-hidden="true" className={s.call}/>Позвонить</>, message=<><i aria-hidden="true" className={s.message}/>Написать</>;
  return <div className={s.contacts}>{demo ? <>
    <button type="button" onClick={()=>explain(true)}>{call}</button>
    <button type="button" onClick={()=>explain(true)}>{message}</button>
    {hint && <p role="status">В вашем приглашении здесь будет связь с координатором.</p>}
  </> : <><a href={"tel:"+phone}>{call}</a><a href={"sms:"+phone}>{message}</a></>}</div>;
}

const pairs:Partial<Record<Chapter,Chapter>>={TIMELINE:"DRESS_CODE",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function BlueInvitation({invitation:d,edit,prefix,demo,reply,map,rehearsal,exampleAlbum,layout,onPhoto,onPhone}:
  Presentation & {exampleAlbum?:string[];onPhoto?:boolean;onPhone?:boolean}) {
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const {part,sheet,words,extras,root}=designLayers(layout,portrait ? 1 : 0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN">|"FOOTER"|"POST_WEDDING",fallback:string) {
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.welcome}>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
    </div>,
    GALLERY:<StoryGallery invitation={d} layout={layout} demo={demo} defaultMode="mosaic">
      <div className={s.story}>
        <h2 {...part("GALLERY","title")}>{heading("GALLERY","Наша история")}</h2>
        {d.storyText && <p data-story="" {...part("GALLERY","copy")}>{d.storyText}</p>}
      </div>
    </StoryGallery>,
    COUNTDOWN:<div className={s.date}>
      <Calendar date={d.date} layer={part("COUNTDOWN","picture")} s={s}/>
      <Countdown s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До нашей встречи")}
        headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>
    </div>,
    TIMELINE:<div className={s.program}>
      <h2 {...part("TIMELINE","title")}>{heading("TIMELINE","Программа дня")}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=><li key={i}>
        {icon!=="none" && <span className={s.symbol}><ProgramIcon theme="blue" size={76} layout={layout} title={title} icon={icon}/></span>}
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}</ol>
    </div>,
    DRESS_CODE:<div className={s.dress}>
      <h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}</h2>
      {!!dress.colors.length && <>
        <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>
        <div className={s.fabrics} {...part("DRESS_CODE","picture")}>
          {dress.colors.map((color,i)=><span key={i} style={{backgroundColor:color}}/>)}
        </div></>}
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i)=>
        <Image key={i} unoptimized src={src} width={480} height={640} alt={"Образ "+(i+1)}/>)}</div>}
    </div>,
    MAP:<div className={s.venue}>
      {venue.photo && <div className={s.frame} {...part("MAP","picture")}>
        <Image data-venue-photo="" unoptimized src={venue.photo} width={800} height={620} alt="Место встречи"/>
      </div>}
      <div className={s.address}>
        <h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>
        <h3 {...part("MAP","caption")}>{venue.name}</h3>
        <p {...part("MAP","copy")}>{venue.address}</p>
        {map && <div {...part("MAP","action")}>{map}</div>}
      </div>
    </div>,
    TRANSFER:<div className={s.transfer}>
      <h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>
      <div {...part("TRANSFER","copy")}>
        {travel.time && <span>В {travel.time} </span>}{travel.from}{travel.details && <p>{travel.details}</p>}
      </div>
    </div>,
    WISHLIST:<div className={s.wishes}>
      <h2 {...part("WISHLIST","title")}>{heading("WISHLIST","Пожелания")}</h2>
      <div {...part("WISHLIST","copy")}>
        {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
        {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
      </div>
    </div>,
    COORDINATOR:<div className={s.host}>
      <h2 {...part("COORDINATOR","title")}>{heading("COORDINATOR",c.role||"Координатор")}</h2>
      {c.photo && <Image {...part("COORDINATOR","picture")} unoptimized width={420} height={420} src={c.photo} alt=""/>}
      {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
      <h3 {...part("COORDINATOR","caption")}>{c.name}</h3>
      <Contact demo={demo} phone={c.phone}/>
    </div>,
    FAQ:<div className={s.faq}>
      <h2 {...part("FAQ","title")}>{heading("FAQ","Вопросы и ответы")}</h2>
      {d.faq.map((q,i)=><details key={i}>
        <summary {...part("FAQ","caption")}>{q.question}</summary><p {...part("FAQ","copy")}>{q.answer}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.reply}>
      <h2 {...part("RSVP","title")}>{heading("RSVP","Вы будете с нами?")}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      <div {...part("RSVP","copy")}>{reply}</div>
    </div>,
  };

  function chapter(code:Chapter) {
    return <section key={code} {...sheet(code)} className={s.chapter} data-vowly-block={code} id={prefix+code}>
      {chapters[code]}{extras(code)}{edit?.(code)}
    </section>;
  }
  const rows:ReactNode[]=[];
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  for(let i=0;i<order.length;i++) {
    const a=order[i],b=order[i+1];
    if(b && pairs[a]===b) {
      rows.push(<div className={s.spread} data-pair={a} key={a}>{chapter(a)}{chapter(b)}</div>);
      i++;
    } else rows.push(chapter(a));
  }
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="blue" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        {portrait && <Image {...part("POST_WEDDING","picture")} unoptimized loading="eager" src={portrait.url} width={850} height={850} alt="Свадебная фотография"/>}
        <div className={s.note}><h1 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}</h1>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом ↗</a>}
          {portrait && demo && exampleAlbum && <details><summary>Смотреть альбом</summary><div className={s.looks}>{exampleAlbum.map((url,i)=>
            <Image key={i} src={url} alt={"Фото "+(i+1)} width={700} height={700} unoptimized/>)}</div></details>}
        </div>{extras("POST_WEDDING")}
      </section> :
      <section className={s.hero} {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"}>
        <BlueCover onPhoto={onPhoto} onPhone={onPhone} couple={couple} photo={portrait} phone={d.mobilePortrait} layout={layout}/>{edit?.("HERO")}
      </section>)}
    {rows}
    {!rehearsal && !thanks && <footer className={s.final} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <div className={s.intro}>
        <h2 {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>
        <Names layer={part("FOOTER","caption")} s={s} couple={couple}/>
      </div>
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
