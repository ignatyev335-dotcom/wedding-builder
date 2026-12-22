"use client";

import { blockSpacing } from "../block-spacing";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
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

export function FlashInvitation({invitation:d,layout,prefix,map,reply,edit,rehearsal,demo,choose}:Presentation & {choose?:()=>void}) {
  const {part,words,sheet,extras,root}=designLayers(layout);
  const {contact,venue,travel,dress,wishes,thanks,couple}=d;
  const h=d.headings??{};
  const brand=d.signature!==undefined && <Link className={s.brand} prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>;
  if(thanks && !rehearsal)return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="flash" lang="ru">
    <section data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} id={prefix+"POST_WEDDING"} className={s.after}>
      {d.portrait && <Image {...part("POST_WEDDING","picture")} unoptimized width={800} height={800} alt="Свадебная фотография" src={d.portrait.url}/>}
      <div>{art("star",s.star)}<h2 {...part("POST_WEDDING","title")}>{words("POST_WEDDING","title",h.POST_WEDDING||"Спасибо!",!demo && !!h?.POST_WEDDING)}</h2><p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
        {thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}{brand}</div>{extras("POST_WEDDING")}
    </section>
  </article>;
  const chapters:Chapter[]=rehearsal?["RSVP"]:d.desktopChapters??d.chapters;
  const scenes:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.hello,<>{art("cherries")}<h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2><p {...part("WELCOME","copy")}>{d.message}</p></>],
    COUNTDOWN:[s.date,<><Calendar layer={part("COUNTDOWN","picture")} s={s} date={d.date}/><Countdown headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")} s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До нашей встречи")}/></>],
    TIMELINE:[s.agenda,<><h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",h.TIMELINE||"Программа дня",!demo && !!h?.TIMELINE)}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        <div><ProgramIcon layout={layout} title={title} icon={icon} theme="flash"/></div>
        <time {...part("TIMELINE","caption",i)}>{time}</time><span {...part("TIMELINE","copy",i)}>{title}</span></li>)}</ol></>],
    DRESS_CODE:[s.dress,<><h2 {...part("DRESS_CODE","title")}>{words("DRESS_CODE","title",h.DRESS_CODE||"Дресс-код",!demo && !!h?.DRESS_CODE)}</h2>
      {dress.colors.length>0 && <div className={s.fabrics} {...part("DRESS_CODE","picture")}>
        {dress.colors.map((color,i)=><span key={i} style={{backgroundColor:color}} role="img"
          aria-label={labels[color.toLowerCase()]||"Оттенок "+(i+1)}/>)}
        {art("pin",s.pin)}{art("cherries",s.cherries)}
      </div>}</>],
    GALLERY:[s.story,<Album layout={layout} key="gallery" s={s} ornament={art("lip",s.stamp)} photos={d.gallery} title={words("GALLERY","title",h.GALLERY||"Наша история",!demo && !!h?.GALLERY)} text={d.storyText}/>],
    MAP:[s.place,<><div>{art("pin",s.pin)}<h2 {...part("MAP","title")}>{words("MAP","title",h.MAP||"Место встречи",!demo && !!h?.MAP)}</h2>
      <h3 {...part("MAP","caption")}>{venue.name||"Место уточняется"}</h3><p {...part("MAP","copy")}>{venue.address||"Адрес сообщим позже"}</p>{layout && map ? <div {...part("MAP","action")}>{map}</div> : map}</div>
      {venue.photo && <figure className={s.window}><Image {...part("MAP","picture")} className={s.snapshot} data-venue-photo="" unoptimized width={860} height={640} alt="Фото площадки" src={venue.photo}/></figure>}</>],
    TRANSFER:[s.travel,<>{art("travel")}<div><h2 {...part("TRANSFER","title")}>{words("TRANSFER","title",h.TRANSFER||"Трансфер",!demo && !!h?.TRANSFER)}</h2>
      <p {...part("TRANSFER","copy")}>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p><p {...part("TRANSFER","copy")}>{travel.details}</p></div></>],
    WISHLIST:[s.gift,<>{art("lily")}<h2 {...part("WISHLIST","title")}>{words("WISHLIST","title",h.WISHLIST||"Наши пожелания",!demo && !!h?.WISHLIST)}</h2>
      <p {...part("WISHLIST","copy")}>{wishes.text}</p>{wishes.flowers&&<p {...part("WISHLIST","copy")}>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}</>],
    COORDINATOR:[s.host,<>{contact.photo && <figure className={s.locket}><Image {...part("COORDINATOR","picture")} className={s.snapshot} unoptimized src={contact.photo} alt={contact.name} width={380} height={380}/></figure>}
      <h2 {...part("COORDINATOR","title")}>{words("COORDINATOR","title",h.COORDINATOR||contact.role||"Координатор",!demo && !!h?.COORDINATOR)}</h2><p {...part("COORDINATOR","caption")}>{contact.name}</p>
      <Contacts phone={contact.phone} demo={demo}/></>],
    FAQ:[s.faq,<><h2 {...part("FAQ","title")}>{words("FAQ","title",h.FAQ||"Вопросы и ответы",!demo && !!h?.FAQ)}</h2>
      {d.faq.map(({question,answer},i)=><details key={i}><summary {...part("FAQ","caption")}>{question||"Вопрос"}</summary><p {...part("FAQ","copy")}>{answer||"Ответ появится позже"}</p></details>)}
      {art("cherries")}</>],
    RSVP:[s.reply,<div key="reply" className={s.panel}>{art("lip")}<h2 {...part("RSVP","title")}>{words("RSVP","title",h.RSVP||d.question,!demo && !!h?.RSVP)}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}{layout ? <div {...part("RSVP","copy")}>{reply}</div> : reply}</div>],
  };
  const looks=dress.photos.length>0 && <div className={s.looks}>
    {dress.photos.map((src,i)=><Image key={i} unoptimized src={src} width={376} height={1024} alt={"Пример наряда "+(i+1)}/>)}
  </div>;
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="flash" lang="ru">
    {!rehearsal && <section data-vowly-block="HERO" {...sheet("HERO")} id={prefix+"HERO"} className={s.hero}>
      <div className={s.picture} {...part("HERO","strip")}>{portrait(d.portrait)}{portrait(d.mobilePortrait??d.portrait,true)}</div>
      {art("lip",s.lip)}{art("star",s.star)}
      <div className={s.title}><small {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</small><h1 {...part("HERO","names")}><Names s={s} couple={couple}/></h1></div>
      {choose && <button className={s.choose} type="button" onClick={choose}>Пример фото</button>}{extras("HERO")}{edit?.("HERO")}
    </section>}
    {chapters.map((code,i)=>{
      const side=pairs[code]===chapters[i+1] && pairs[code]?"left":pairs[chapters[i-1]]===code?"right":undefined;
      return <section key={code} id={prefix+code} data-vowly-block={code} {...sheet(code)} data-side={side}
        style={{...sheet(code).style,"--order":d.chapters.indexOf(code)} as CSSProperties} className={scenes[code][0]}>
        {code==="GALLERY" ? <StoryGallery invitation={d} layout={layout} demo={demo}>{scenes[code][1]}</StoryGallery> : scenes[code][1]}{code==="DRESS_CODE" && looks}{extras(code)}{edit?.(code)}
      </section>;
    })}
    {!rehearsal && <footer data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"}>{art("star",s.star)}<h2 {...part("FOOTER","title")} className={h.FOOTER ? closing.line : undefined}>{words("FOOTER","title",h.FOOTER || "До встречи!",!demo && !!h?.FOOTER)}</h2><Names layer={part("FOOTER","caption")} s={s} couple={couple}/>{art("lip",s.stamp)}{brand}{extras("FOOTER")}{edit?.("FOOTER")}</footer>}
  </article>;
}
