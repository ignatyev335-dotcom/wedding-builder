"use client";

import { blockSpacing } from "../block-spacing";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import closing from "../closing.module.css";
import type { Chapter, Portrait, Presentation } from "../contract";
import { ProgramIcon } from "../program-icon";
import { Album, Calendar, Countdown, Names } from "../interactive-scenes";
import s from "./invitation.module.css";

const path = "/invitations/orangerie/";
const sizes = {
  rim:[1531,668], iris:[1513,1003], bloom:[324,488], dragon:[490,346], key:[370,417],
  window:[627,565], travel:[288,195], lily:[451,390], locket:[566,575], phone:[184,288],
  letter:[288,190], pavilion:[629,595], brooch:[492,314], garden:[1536,1024], square:[559,591],
};
function art(name:keyof typeof sizes, className?:string) {
  const [width,height]=sizes[name];
  return <Image alt="" unoptimized src={path+name+".webp"} width={width} height={height} className={className}/>;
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

const labels:Record<string,string>={"#fff0d6":"Сливочный","#ceaae2":"Сиреневый","#602f78":"Аметист","#abb997":"Шалфей","#006244":"Изумрудный"};
function Palette({colors}:{colors:string[]}) {
  const size=colors.length;
  return <div className={s.swatches}>{colors.map((color,i)=>
    <span key={i} role="img" aria-label={labels[color.toLowerCase()]||"Оттенок "+(i+1)} style={{
      "--angle":(size===1?0:(i/(size-1)-.5)*(size<=3?94:140))+"deg",
      "--tint":color,"--width":Math.min(23,105/size)+"%",
    } as CSSProperties}/>
  )}</div>;
}

const pairs:Partial<Record<Chapter,Chapter>>={TIMELINE:"DRESS_CODE",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function OrangerieInvitation({invitation:d,layout,prefix,map,reply,edit,rehearsal,demo,choose}:Presentation & {choose?:()=>void}) {
  const {part,words,sheet,extras,root}=designLayers(layout);
  const {contact,venue,travel,dress,wishes,thanks,couple}=d;
  const h=d.headings??{};
  const brand=d.signature!==undefined && <Link className={s.brand} prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>;
  if(thanks && !rehearsal)return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="orangerie" lang="ru">
    <section data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} id={prefix+"POST_WEDDING"} className={s.after}>
      {d.portrait && <Image {...part("POST_WEDDING","picture")} unoptimized width={800} height={800} alt="Свадебная фотография" src={d.portrait.url}/>}
      <div>{art("dragon",s.wing)}<h2 {...part("POST_WEDDING","title")}>{words("POST_WEDDING","title",h.POST_WEDDING||"Спасибо!",!demo && !!h?.POST_WEDDING)}</h2><p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
        {thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}{brand}</div>{extras("POST_WEDDING")}
    </section>
  </article>;
  const chapters:Chapter[]=rehearsal?["RSVP"]:d.desktopChapters??d.chapters;
  const scenes:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.hello,<><div className={s.fan}/><h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2><p {...part("WELCOME","copy")}>{d.message}</p></>],
    COUNTDOWN:[s.date,<><Calendar layer={part("COUNTDOWN","picture")} s={s} date={d.date}/><Countdown headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")} s={s} background={i=>"url("+path+"lamp"+i+".webp)"} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До нашей встречи")}/></>],
    TIMELINE:[s.agenda,<><h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",h.TIMELINE||"Программа дня",!demo && !!h?.TIMELINE)}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        <div><ProgramIcon layout={layout} title={title} icon={icon} theme="orangerie"/></div>
        <time {...part("TIMELINE","caption",i)}>{time}</time><span {...part("TIMELINE","copy",i)}>{title}</span></li>)}</ol></>],
    DRESS_CODE:[s.dress,<><h2 {...part("DRESS_CODE","title")}>{words("DRESS_CODE","title",h.DRESS_CODE||"Дресс-код",!demo && !!h?.DRESS_CODE)}</h2>
      {dress.colors.length>0 && <div className={s.tones} {...part("DRESS_CODE","picture")}><Palette colors={dress.colors}/>{art("bloom",s.stem)}</div>}</>],
    GALLERY:[s.story,<Album layout={layout} key="gallery" s={s} frameArt={art("square")} ornament={art("dragon",s.wing)} photos={d.gallery} title={words("GALLERY","title",h.GALLERY||"Наша история",!demo && !!h?.GALLERY)} text={d.storyText}/>],
    MAP:[s.place,<><div>{art("key",s.key)}<h2 {...part("MAP","title")}>{words("MAP","title",h.MAP||"Место встречи",!demo && !!h?.MAP)}</h2>
      <h3 {...part("MAP","caption")}>{venue.name||"Место уточняется"}</h3><p {...part("MAP","copy")}>{venue.address||"Адрес сообщим позже"}</p>{layout && map ? <div {...part("MAP","action")}>{map}</div> : map}</div>
      {venue.photo && <figure className={s.window}><Image {...part("MAP","picture")} className={s.snapshot} data-venue-photo="" unoptimized width={860} height={640} alt="Фото площадки" src={venue.photo}/>{art("window")}</figure>}</>],
    TRANSFER:[s.travel,<>{art("travel")}<div><h2 {...part("TRANSFER","title")}>{words("TRANSFER","title",h.TRANSFER||"Трансфер",!demo && !!h?.TRANSFER)}</h2>
      <p {...part("TRANSFER","copy")}>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p><p {...part("TRANSFER","copy")}>{travel.details}</p></div></>],
    WISHLIST:[s.gift,<>{art("lily")}<h2 {...part("WISHLIST","title")}>{words("WISHLIST","title",h.WISHLIST||"Наши пожелания",!demo && !!h?.WISHLIST)}</h2>
      <p {...part("WISHLIST","copy")}>{wishes.text}</p>{wishes.flowers&&<p {...part("WISHLIST","copy")}>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}</>],
    COORDINATOR:[s.host,<>{contact.photo && <figure className={s.locket}><Image {...part("COORDINATOR","picture")} className={s.snapshot} unoptimized src={contact.photo} alt={contact.name} width={380} height={380}/>{art("locket")}</figure>}
      <h2 {...part("COORDINATOR","title")}>{words("COORDINATOR","title",h.COORDINATOR||contact.role||"Координатор",!demo && !!h?.COORDINATOR)}</h2><p {...part("COORDINATOR","caption")}>{contact.name}</p>
      <Contacts phone={contact.phone} demo={demo}/></>],
    FAQ:[s.faq,<><h2 {...part("FAQ","title")}>{words("FAQ","title",h.FAQ||"Вопросы и ответы",!demo && !!h?.FAQ)}</h2>
      {d.faq.map(({question,answer},i)=><details key={i}><summary {...part("FAQ","caption")}>{question||"Вопрос"}</summary><p {...part("FAQ","copy")}>{answer||"Ответ появится позже"}</p></details>)}
      {art("pavilion")}</>],
    RSVP:[s.reply,<div key="reply" className={s.panel}>{art("brooch")}<h2 {...part("RSVP","title")}>{words("RSVP","title",h.RSVP||d.question,!demo && !!h?.RSVP)}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}{layout ? <div {...part("RSVP","copy")}>{reply}</div> : reply}</div>],
  };
  const looks=dress.photos.length>0 && <div className={s.looks} style={{"--order":d.chapters.indexOf("DRESS_CODE")} as CSSProperties}>
    {dress.photos.map((src,i)=><Image key={i} unoptimized src={src} width={376} height={1024} alt={"Пример наряда "+(i+1)}/>)}
    <div><div className={s.fan}/>Будем рады, если в вашем наряде прозвучит один из этих оттенков.</div>
  </div>;
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="orangerie" lang="ru">
    {!rehearsal && <section data-vowly-block="HERO" {...sheet("HERO")} id={prefix+"HERO"} className={s.hero}>
      <div className={s.picture} {...part("HERO","strip")}>{portrait(d.portrait)}{portrait(d.mobilePortrait??d.portrait,true)}</div>
      {art("iris",s.corner)}{art("rim",s.rim)}
      <div className={s.title}><small {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</small><h1 {...part("HERO","names")}><Names s={s} couple={couple}/></h1></div>
      {choose && <button className={s.choose} type="button" onClick={choose}>Пример фото</button>}{extras("HERO")}{edit?.("HERO")}
    </section>}
    {chapters.map((code,i)=>{
      const side=pairs[code]===chapters[i+1] && pairs[code]?"left":pairs[chapters[i-1]]===code?"right":undefined;
      return <Fragment key={code}><section id={prefix+code} data-vowly-block={code} {...sheet(code)} data-side={side}
        style={{...sheet(code).style,"--order":d.chapters.indexOf(code)} as CSSProperties} className={scenes[code][0]}>
        {code==="GALLERY" ? <StoryGallery invitation={d} layout={layout} demo={demo}>{scenes[code][1]}</StoryGallery> : scenes[code][1]}{extras(code)}{edit?.(code)}
      </section>{code==="DRESS_CODE" && looks}</Fragment>;
    })}
    {!rehearsal && <footer data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"}>{art("dragon",s.wing)}<h2 {...part("FOOTER","title")} className={h.FOOTER ? closing.line : undefined}>{words("FOOTER","title",h.FOOTER || "До встречи!",!demo && !!h?.FOOTER)}</h2><Names layer={part("FOOTER","caption")} s={s} couple={couple}/>{art("garden",s.garden)}{brand}{extras("FOOTER")}{edit?.("FOOTER")}</footer>}
  </article>;
}
