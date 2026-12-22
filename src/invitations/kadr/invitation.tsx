"use client";

import Image from "next/image";
import Link from "next/link";
import { blockSpacing } from "../block-spacing";
import { StoryGallery } from "../story-gallery";
import { useState, type ReactNode } from "react";
import type { Chapter, Presentation } from "../contract";
import { Countdown } from "../interactive-scenes";
import { eventArt } from "../program-art";
import { EventSymbol } from "../program-icon";
import { backgroundProps, layerProps, type Block, type Layer } from "./layout";
import { Decals, Poster, Snapshot, wording } from "./card";
import { Prints } from "./album";
import s from "./kadr.module.css";

const art = ["photo","welcome","vows","dinner","dance","cake","travel","map","phone","mail","neutral"];
function ink(name:string, props?:ReturnType<typeof layerProps>) {
  const i = art.indexOf(name);
  if(i<0) return null;
  return <i className={s.ink} aria-hidden="true" {...props} style={{...props?.style, "--ink-position":(i%3)*50+"% "+Math.floor(i/3)*100/3+"%"} as React.CSSProperties}/>;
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
  const layer = (block:Block, id:Layer, index=0) => layerProps(layout,0,id,block,index);
  function heading(code:Exclude<Block,"HERO"|"COUNTDOWN"|"WELCOME">) {
    if (!demo && h?.[code]) return h[code];
    if (code==="COORDINATOR" && c.role && c.role!=="Координатор") return h?.[code] || c.role;
    return wording(layout,code,"title",h?.[code]);
  }
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.welcome}><h2 {...layer("WELCOME","title")}>{demo || d.greeting==="Дорогие гости!" ? wording(layout,"WELCOME","title",d.greeting) : d.greeting}</h2><p {...layer("WELCOME","copy")}>{d.message}</p></div>,
    COUNTDOWN:<Countdown start={d.startsAt} title={demo || d.countdown==="До нашей встречи" ? wording(layout,"COUNTDOWN","title",d.countdown) : d.countdown} s={s} headingProps={layer("COUNTDOWN","title")} timerProps={layer("COUNTDOWN","copy")}/>,
    GALLERY:<div className={s.story} data-photos={!!d.gallery.length}>
      <h2 {...layer("GALLERY","title")}>{heading("GALLERY")}</h2>
      <Prints layer={layer("GALLERY","picture")} photos={d.gallery}/>
      {d.storyText && <p {...layer("GALLERY","copy")} data-story="">{d.storyText}</p>}
    </div>,
    TIMELINE:<div className={s.plan}>
      <h2 {...layer("TIMELINE","title")}>{heading("TIMELINE")}{ink("neutral",layer("TIMELINE","symbol"))}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=>{
        const kind=icon??eventArt(title);
        return <li key={i}>
          <span {...(kind!=="none" && layer("TIMELINE",kind))}>{ink(kind)??<EventSymbol icon={kind}/>}</span>
          <time {...layer("TIMELINE","caption",i)}>{time}</time><span {...layer("TIMELINE","copy",i)}>{title}</span>
        </li>;
      })}</ol>
    </div>,
    MAP:<div className={s.venue}>
      <h2 {...layer("MAP","title")}>{heading("MAP")}</h2>
      {venue.photo && <Image {...layer("MAP","picture")} data-venue-photo="" unoptimized src={venue.photo} width={760} height={475} alt="Место встречи"/>}
      <p {...layer("MAP","caption")}>{venue.name}</p><p {...layer("MAP","copy")}>{venue.address}</p>
      {map && <div {...layer("MAP","action")}>{map}</div>}
    </div>,
    TRANSFER:<div className={s.bus}>{ink("travel",layer("TRANSFER","symbol"))}<h2 {...layer("TRANSFER","title")}>{heading("TRANSFER")}</h2>
      <div {...layer("TRANSFER","copy")}><p>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p><p>{travel.details}</p></div>
    </div>,
    DRESS_CODE:<div className={s.dress}>
      <div><h2 {...layer("DRESS_CODE","title")}>{heading("DRESS_CODE")}</h2>
        {!!dress.colors.length && <p {...layer("DRESS_CODE","copy")}>{wording(layout,"DRESS_CODE","copy")}</p>}</div>
      {!!dress.colors.length && <div className={s.fan} {...layer("DRESS_CODE","picture")}>
        {dress.colors.map((color,i)=>{
          const turn=50*(i/Math.max(1,dress.colors.length-1)-.5);
          return <span key={i} style={{transform:"rotate("+(dress.colors.length===1?-8:turn)+"deg)",zIndex:dress.colors.length-i}}>
            <i style={{backgroundColor:color}}/>
          </span>;
        })}
      </div>}
      {!!dress.photos.length && <details {...layer("DRESS_CODE","action")} className={s.outfits} open={!dress.colors.length}>
        <summary>{wording(layout,"DRESS_CODE","action")}</summary><div className={s.looks}>{dress.photos.map((src,i)=>
        <Image key={i} unoptimized src={src} width={720} height={720} alt={"Пример наряда "+(i+1)}/>)}</div>
      </details>}
    </div>,
    WISHLIST:<div className={s.wishes}>
      <h2 {...layer("WISHLIST","title")}>{heading("WISHLIST")}</h2>
      {ink("photo",layer("WISHLIST","symbol"))}<div {...layer("WISHLIST","copy")}><p>{wishes.text}</p><p>{wishes.flowers}</p>
        {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
      </div>
    </div>,
    COORDINATOR:<div className={s.contact}>
      <h2 {...layer("COORDINATOR","title")}>{heading("COORDINATOR")}</h2>
      {c.photo && <Image {...layer("COORDINATOR","picture")} unoptimized src={c.photo} width={433} height={433} alt=""/>}
      <div>{h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
        <h3 {...layer("COORDINATOR","caption")}>{c.name}</h3>
        <div {...layer("COORDINATOR","action")}><Contact demo={demo} phone={c.phone}/></div></div>
    </div>,
    FAQ:<div className={s.questions}>
      <h2 {...layer("FAQ","title")}>{heading("FAQ")}</h2>
      {d.faq.map((q,i)=><details key={i} open={demo && i===0}>
        <summary {...layer("FAQ","caption")}>{q.question}</summary><p {...layer("FAQ","copy")}>{q.answer}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.reply}>
      <h2 {...layer("RSVP","title")}>{heading("RSVP")}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      <div {...layer("RSVP","copy")}>{reply}</div>
    </div>,
  };
  const page=(code:Chapter)=><section key={code} className={s.chapter} {...backgroundProps(layout,code)} data-vowly-block={code} id={prefix+code}>
    {code==="GALLERY" ? <StoryGallery invitation={d} layout={layout} demo={demo}>{chapters[code]}</StoryGallery> : chapters[code]}<Decals block={code} layout={layout}/>{edit?.(code)}
  </section>;
  const rows:ReactNode[]=[];
  for(let i=0;i<order.length;i++){
    const a=order[i],b=order[i+1];
    if(b && pairs[a]===b) {
      rows.push(<div className={s.spread} data-pair={a} key={a}>{page(a)}{page(b)}</div>);
      i++;
    } else rows.push(page(a));
  }
  return <article ref={blockSpacing(layout)} className={s.page} data-edition="kadr" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} {...backgroundProps(layout,"POST_WEDDING")} data-vowly-block="POST_WEDDING" data-photo={!!portrait} id={prefix+"POST_WEDDING"}>
        <h1 {...layer("POST_WEDDING","title")}>{heading("POST_WEDDING")}</h1>
        {portrait && <div className={s.print} {...layer("POST_WEDDING","picture")}><Snapshot frame={portrait} eager/><em {...layer("POST_WEDDING","caption")}>{names}</em></div>}
        <div><p {...layer("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a className={s.action} href={thanks.url} target="_blank" rel="noopener noreferrer">Открыть альбом ↗</a>}
          {portrait && demo && exampleAlbum && <Prints photos={exampleAlbum} album/>}
        </div>
        <Decals block="POST_WEDDING" layout={layout}/>
      </section> :
      <section className={s.hero} {...backgroundProps(layout,"HERO",strip.length)} data-vowly-block="HERO" data-photo={!!strip.length} id={prefix+"HERO"}>
        <Poster layout={layout} couple={couple} date={d.date} frames={strip}/>
        {edit?.("HERO")}
      </section>)}
    {rows}
    {!rehearsal && !thanks && <footer className={s.final} {...backgroundProps(layout,"FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <h2 {...layer("FOOTER","title")}>{heading("FOOTER")}</h2><em {...layer("FOOTER","caption")}>{names}</em>
      {strip.length>0 && <div className={s.print} {...layer("FOOTER","picture")}><Snapshot frame={strip[strip.length-1]}/></div>}
      <Decals block="FOOTER" layout={layout}/>
      {edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
