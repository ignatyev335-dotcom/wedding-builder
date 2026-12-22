"use client";

import { blockSpacing } from "../block-spacing";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
import Image from "next/image";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import type { Chapter, Portrait, Presentation } from "../contract";
import { Album, Calendar, Countdown, Names } from "../interactive-scenes";
import { ProgramIcon } from "../program-icon";
import { SvetDrawing } from "./drawing";
import { Palette } from "./glass";
import s from "./svet.module.css";

function PortraitFrame({photo,phone,layer}:{layer?:React.HTMLAttributes<HTMLDivElement>;photo:Portrait; phone?:Portrait}) {
  const edge="edge"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const frame=(image:Portrait,mobile:boolean)=>{
    const id=edge+(mobile?"m":"d");
    const clipPath="url(#"+id+")";
    return <div {...layer} className={mobile?s.mobile:s.wide} style={{...layer?.style,clipPath}}>
      <div style={{clipPath}}>
        <Image src={image.url} alt="Фото пары" fill unoptimized loading="eager"
          style={{objectFit:image.fit,objectPosition:image.position,transformOrigin:image.position,transform:"scale("+image.zoom+")"}}/>
      </div>
    </div>;
  };
  return <>
    <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true"><defs>
      <clipPath id={edge+"m"} clipPathUnits="objectBoundingBox"><path d="M0 .25 C.32 .055 .68 .19 1 0 V1H0Z"/></clipPath>
      <clipPath id={edge+"d"} clipPathUnits="objectBoundingBox"><path d="M0 0 H1 C.97 .34 .83 .82 .48 1 H0Z"/></clipPath>
    </defs></svg>
    {frame(photo,false)}{frame(phone??photo,true)}
  </>;
}

function Contact({demo,phone}:{demo?:boolean;phone?:string|null}) {
  const [hint,setHint]=useState("");
  if (!phone && !demo) return null;
  const call=<><SvetDrawing icon="phone" size={24}/>Позвонить</>;
  const write=<><SvetDrawing icon="message" size={24}/>Написать</>;
  return <>
    <div className={s.actions}>{demo ? <>
      <button type="button" onClick={()=>setHint("В вашем приглашении откроется набор номера.")}>{call}</button>
      <button type="button" onClick={()=>setHint("В вашем приглашении откроются сообщения.")}>{write}</button>
    </> : <>
      <a href={"tel:"+phone}>{call}</a><a href={"sms:"+phone}>{write}</a>
    </>}</div>
    {demo && <p role="status">{hint}</p>}
  </>;
}

const pairings:Partial<Record<Chapter,Chapter>>={MAP:"TRANSFER",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function SvetInvitation({invitation:d,layout,edit,prefix,demo,reply,map,rehearsal,exampleAlbum}:Presentation & {exampleAlbum?:string[]}) {
  const {part,words,sheet,extras,root}=designLayers(layout,d.portrait?1:0);
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.desktopChapters??d.chapters;
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.letter}>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2><p {...part("WELCOME","copy")}>{d.message}</p><em>{couple.filter(Boolean).join(" и ")}</em>
    </div>,
    COUNTDOWN:<div className={s.dates}>
      <Calendar layer={part("COUNTDOWN","picture")} date={d.date} s={s}/>
      <Countdown headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До нашей встречи")} s={s}/>
    </div>,
    GALLERY:<div className={s.story} data-photos={d.gallery.length>0}>
      <Album layout={layout} photos={d.gallery} text={d.storyText} title={words("GALLERY","title",h?.GALLERY||"Наша история",!demo && !!h?.GALLERY)} s={s}/>
    </div>,
    TIMELINE:<div className={s.plan}>
      <h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",h?.TIMELINE||"Программа",!demo && !!h?.TIMELINE)}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=><li key={i}>
        <time {...part("TIMELINE","caption",i)}>{time}</time><ProgramIcon layout={layout} theme="svet" title={title} icon={icon}/><span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}</ol>
    </div>,
    MAP:<div className={s.venue} data-photo={!!venue.photo}>
      {venue.photo && <Image {...part("MAP","picture")} data-venue-photo="" unoptimized src={venue.photo} width={760} height={780} alt="Место встречи"/>}
      <div>
        <h2 {...part("MAP","title")}>{words("MAP","title",h?.MAP||"Место встречи",!demo && !!h?.MAP)}</h2>
        {venue.name && <h3 {...part("MAP","caption")}>{venue.name}</h3>}<p {...part("MAP","copy")}>{venue.address}</p>{layout && map ? <div {...part("MAP","action")}>{map}</div> : map}
      </div>
    </div>,
    TRANSFER:<div className={s.ride}>
      <h2 {...part("TRANSFER","title")}><SvetDrawing icon="travel" size={48}/>{words("TRANSFER","title",h?.TRANSFER||"Трансфер",!demo && !!h?.TRANSFER)}</h2>
      <div><p {...part("TRANSFER","copy")}>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p><p {...part("TRANSFER","copy")}>{travel.details}</p></div>
    </div>,
    DRESS_CODE:<div className={s.glass}>
      <h2 {...part("DRESS_CODE","title")}>{words("DRESS_CODE","title",h?.DRESS_CODE||"Дресс-код",!demo && !!h?.DRESS_CODE)}</h2>
      {!!dress.colors.length && <><p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p><Palette colors={dress.colors} layer={part("DRESS_CODE","picture")}/></>}
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i)=>
        <Image key={i} unoptimized src={src} width={880} height={880} alt={"Пример наряда "+(i+1)}/>)}</div>}
    </div>,
    WISHLIST:<div className={s.wishes}>
      <h2 {...part("WISHLIST","title")}>{words("WISHLIST","title",h?.WISHLIST||"Пожелания",!demo && !!h?.WISHLIST)}</h2>
      <p {...part("WISHLIST","copy")}>{wishes.text}</p><p {...part("WISHLIST","copy")}>{wishes.flowers}</p>
      {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
    </div>,
    COORDINATOR:<div className={s.contact}>
      <h2 {...part("COORDINATOR","title")}>{words("COORDINATOR","title",h?.COORDINATOR||c.role||"Координатор",!demo && !!h?.COORDINATOR)}</h2>
      {c.photo && <Image {...part("COORDINATOR","picture")} unoptimized src={c.photo} width={433} height={375} alt=""/>}
      {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
      <h3 {...part("COORDINATOR","caption")}>{c.name}</h3><Contact demo={demo} phone={c.phone}/>
    </div>,
    FAQ:<div className={s.questions}>
      <h2 {...part("FAQ","title")}>{words("FAQ","title",h?.FAQ||"Вопросы и ответы",!demo && !!h?.FAQ)}</h2>
      {d.faq.map((q,i)=><details key={i} open={demo && i===0}>
        <summary {...part("FAQ","caption")}>{q.question}</summary><p {...part("FAQ","copy")}>{q.answer}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.reply}>
      <h2 {...part("RSVP","title")}>{words("RSVP","title",h?.RSVP||"Ваш ответ",!demo && !!h?.RSVP)}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {layout ? <div {...part("RSVP","copy")}>{reply}</div> : reply}
    </div>,
  };
  const page=(code:Chapter)=><section key={code} className={s.chapter} data-vowly-block={code} {...sheet(code)} id={prefix+code}>
    {code==="GALLERY" ? <StoryGallery invitation={d} layout={layout} demo={demo}>{chapters[code]}</StoryGallery> : chapters[code]}{extras(code)}{edit?.(code)}
  </section>;
  const rows:ReactNode[]=[];
  for(let i=0;i<order.length;i++){
    const a=order[i],b=order[i+1];
    if(b && pairings[a]===b) {
      rows.push(<div className={s.spread} data-pair={a} key={a}>{page(a)}{page(b)}</div>);
      i++;
    } else rows.push(page(a));
  }
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="svet" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} data-photo={!!portrait} id={prefix+"POST_WEDDING"}>
        {portrait && <Image {...part("POST_WEDDING","picture")} unoptimized loading="eager" src={portrait.url} width={1100} height={600} alt="Свадебная фотография"/>}
        <h1 {...part("POST_WEDDING","title")}>{words("POST_WEDDING","title",h?.POST_WEDDING||"Спасибо, что были рядом!",!demo && !!h?.POST_WEDDING)}</h1><p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом ↗</a>}
        {portrait && demo && exampleAlbum && <details>
          <summary>Смотреть альбом</summary><div className={s.examples}>
            {exampleAlbum.map((url,i)=><Image key={i} src={url} alt={"Фото "+(i+1)} width={700} height={700} unoptimized/>)}
          </div>
        </details>}{extras("POST_WEDDING")}
      </section> :
      <section className={s.hero} data-vowly-block="HERO" {...sheet("HERO")} data-photo={!!portrait} id={prefix+"HERO"}>
        {portrait && <PortraitFrame layer={part("HERO","strip")} photo={portrait} phone={d.mobilePortrait}/>}
        <div className={s.copy}><p {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</p><h1 {...part("HERO","names")}><Names s={s} couple={couple}/></h1></div>
        {extras("HERO")}{edit?.("HERO")}
      </section>)}
    {rows}
    {!rehearsal && !thanks && <footer className={s.final} data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"}>
      <div className={s.copy}><h2 {...part("FOOTER","title")}>{words("FOOTER","title",h?.FOOTER||"До встречи!",!demo && !!h?.FOOTER)}</h2><Names layer={part("FOOTER","caption")} s={s} couple={couple}/></div>
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
