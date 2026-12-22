"use client";

import { blockSpacing } from "../block-spacing";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
import Image from "next/image";
import { useGalleryFrame } from "../gallery-frame";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import closing from "../closing.module.css";
import type { Chapter, Portrait, Presentation } from "../contract";
import { Names } from "../interactive-scenes";
import { ProgramIcon } from "../program-icon";
import { Story } from "../story";
import { LemonEdge } from "./card";
import s from "./invitation.module.css";

const path = "/invitations/limonaia/";
const sizes = {
  branch:[422,403], village:[418,386], bowl:[401,395], car:[431,276], letter:[410,440],
  beach:[422,454], pitcher:[416,507], coast:[2172,724], sun:[1150,171], ribbon:[1150,174],
  blossom:[176,176], sail:[176,176], slice:[176,176], phone:[176,176], message:[176,176],
  heart:[176,176], vows:[176,176],
};
function art(name:keyof typeof sizes, className?:string) {
  const [width,height] = sizes[name];
  return <Image alt="" unoptimized src={path+name+".webp"} width={width} height={height} className={className}/>;
}

function portrait(photo?:Portrait, mobile=false) {
  if (!photo) return null;
  return <Image fill unoptimized loading="eager" src={photo.url} alt="Портрет пары" className={mobile?s.mobile:s.wide}
    style={{objectFit:photo.fit,objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

function Plate({date,layer}:{date:string;layer?:React.HTMLAttributes<HTMLDivElement>}) {
  const day = new Date(date.slice(0,10)+"T00:00:00Z");
  if (!Number.isFinite(day.getTime())) return null;
  const month=day.getUTCMonth(), year=day.getUTCFullYear();
  const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const weeks=Math.ceil((offset+days)/7);
  return <div {...layer} className={s.plate}>
    <table data-weeks={weeks}>
      <caption>{day.toLocaleDateString("ru",{month:"long",timeZone:"UTC"})} {year}</caption>
      <thead><tr>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(text=><th key={text}>{text}</th>)}</tr></thead>
      <tbody>{Array.from({length:weeks},(_,row)=><tr key={row}>
        {Array.from({length:7},(_,col)=>{
          const n=row*7+col+1-offset;
          return <td key={col} aria-current={day.getUTCDate()===n?"date":undefined}>{n>0 && n<=days?n:null}</td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>;
}

const units = [["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"],["секунда","секунды","секунд"]];
const plural=new Intl.PluralRules("ru");

function Tiles({start,title,headingProps,timerProps}:{start:number;title:ReactNode;headingProps?:React.HTMLAttributes<HTMLHeadingElement>;timerProps?:React.HTMLAttributes<HTMLDivElement>}) {
  const [left,setLeft]=useState<number>();
  useEffect(()=>{
    function tick(){
      const seconds=Math.max(0,Math.ceil((start-Date.now())/1000));
      setLeft(seconds);
      if(!seconds) clearInterval(timer);
    }
    const timer=setInterval(tick,1000);
    tick();
    return ()=>clearInterval(timer);
  },[start]);
  const sec=left??0;
  const parts=[Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
  return <div className={s.count}>
    {art("sail")}<h2 {...headingProps}>{left===0?"Наш день настал!":title}</h2>
    {left!==0 && <div role="timer" {...timerProps} className={s.tiles}>
      {parts.map((n,i)=>{
        const form=plural.select(n);
        return <div key={i}>
          <b style={{fontSize:Math.min(38,95/String(n).length)+"cqi"}}>{left===undefined?"··":String(n).padStart(2,"0")}</b>
          <span>{units[i][form==="one"?0:form==="few"?1:2]}</span>
        </div>;
      })}
    </div>}
  </div>;
}

function Postcard({photos,layer}:{photos:string[];layer?:React.HTMLAttributes<HTMLElement>}) {
  const {index,select,frame,editing}=useGalleryFrame(photos.length);
  const dialog=useRef<HTMLDialogElement>(null);
  const [open,setOpen]=useState(false);
  const strip=useRef<HTMLDivElement>(null);
  const start=useRef<[number,number] | null>(null);
  const move=(delta:number)=>select(i=>(i+delta+photos.length)%photos.length);
  useEffect(()=>{
    const row=strip.current, thumb=row?.children[index];
    if(row && thumb instanceof HTMLElement && row.scrollWidth>row.clientWidth)
      row.scrollLeft=thumb.offsetLeft+(thumb.offsetWidth-row.clientWidth)/2;
  },[index]);
  const controls=photos.length>1 && <div className={s.controls}>
    <button type="button" aria-label="Предыдущий кадр" onClick={()=>move(-1)}>←</button>
    <span aria-live="polite">{index+1} / {photos.length}</span>
    <button type="button" aria-label="Следующий кадр" onClick={()=>move(1)}>→</button>
  </div>;
  return <div className={s.postcard} onKeyDown={e=>{
    if(e.key==="ArrowLeft") move(-1);
    if(e.key==="ArrowRight") move(1);
  }}>
    <figure {...layer} onTouchStart={e=>{start.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}}
      onTouchCancel={()=>{start.current=null}}
      onTouchEnd={e=>{
        if (!start.current) return;
        const dx=start.current[0]-e.changedTouches[0].clientX;
        if(Math.abs(dx)>Math.max(38,Math.abs(start.current[1]-e.changedTouches[0].clientY))) move(Math.sign(dx));
        start.current=null;
      }}>
      <Image data-story-frame="" unoptimized width={740} height={740} alt={"Наша история, кадр "+(index+1)} src={photos[index]} style={frame(index)}/>
      {art("blossom")}{art("slice")}
      {!editing && <button type="button" aria-label="Увеличить фотографию" aria-haspopup="dialog" onClick={()=>{
        setOpen(true);
        dialog.current?.showModal();
      }}/>}
    </figure>
    {controls}
    {photos.length>1 && <div className={s.strip} ref={strip}>{photos.map((src,i)=>
        <button type="button" key={i} aria-pressed={i===index} onClick={()=>select(i)}>
          <Image unoptimized width={100} height={100} style={frame(i)} src={src} alt={"Кадр "+(i+1)}/>
        </button>)}</div>}
    {!editing && <dialog ref={dialog} aria-label="Фотографии пары" onClose={()=>setOpen(false)}>
      <button type="button" aria-label="Закрыть галерею" onClick={()=>dialog.current?.close()}>×</button>
      {open && <Image unoptimized width={1200} height={900} src={photos[index]} alt={"Кадр "+(index+1)}/>}
      {open && controls}
    </dialog>}
  </div>;
}

function Contacts({phone,demo}:{phone?:string|null;demo?:boolean}) {
  const [hint,show]=useState("");
  if (!demo && !phone) return null;
  const call=<>{art("phone")}Позвонить</>,write=<>{art("message")}Написать</>;
  return <><div className={s.links}>
    {demo?<><button type="button" onClick={()=>show("В приглашении откроется набор номера координатора.")}>{call}</button>
      <button type="button" onClick={()=>show("В приглашении откроется СМС координатору.")}>{write}</button></>
      :<><a href={"tel:"+phone}>{call}</a><a href={"sms:"+phone}>{write}</a></>}
  </div>{demo && <p role="status">{hint}</p>}</>;
}

const glazes:Record<string,string> = {
  "#f2dfbe":"Песок", "#e5b858":"Мёд", "#90a485":"Олива", "#88bde0":"Лазурь", "#204a92":"Кобальт",
};
const pairs:Partial<Record<Chapter,Chapter>>={GALLERY:"TIMELINE",MAP:"TRANSFER",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function LimonaiaInvitation({invitation:d,layout,prefix,map,reply,edit,rehearsal,demo,choose}:Presentation & {choose?:()=>void}) {
  const {part,words,sheet,extras,root}=designLayers(layout);
  const {contact,venue,travel,dress,wishes,thanks,couple}=d;
  const h=d.headings??{};
  const brand=d.signature!==undefined && <Link className={s.brand} prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>;
  const chapters:Chapter[]=rehearsal?["RSVP"]:d.desktopChapters??d.chapters;
  const role=contact.role.trim();
  const contactTitle=h.COORDINATOR || role || "Координатор";
  const scenes:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.welcome,<>{art("pitcher")}<div><h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2><p {...part("WELCOME","copy")}>{d.message}</p></div>{art("bowl")}</>],
    COUNTDOWN:[s.date,<><Plate layer={part("COUNTDOWN","picture")} date={d.date}/><Tiles headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До нашей встречи")}/></>],
    GALLERY:[s.memory,<><h2 {...part("GALLERY","title")}>{words("GALLERY","title",h.GALLERY||"Наша история",!demo && !!h?.GALLERY)}</h2>
      {d.gallery.length>0 && <Postcard layer={part("GALLERY","picture")} key={d.gallery.length} photos={d.gallery}/>}
      {d.storyText && <div className={s.note}><Story text={d.storyText} layer={part("GALLERY","copy")}/></div>}</>],
    TIMELINE:[s.menu,<><h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",h.TIMELINE||"Программа дня",!demo && !!h?.TIMELINE)}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        {icon==="none"?<span/>:<ProgramIcon layout={layout} title={title} icon={icon} theme="limonaia"/>}
        <time {...part("TIMELINE","caption",i)}>{time}</time><span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}</ol>{art("sun",s.divider)}</>],
    MAP:[s.place,<><h2 {...part("MAP","title")}>{words("MAP","title",h.MAP||"Место встречи",!demo && !!h?.MAP)}</h2>
      {venue.photo ? <figure><Image {...part("MAP","picture")} data-venue-photo="" unoptimized width={860} height={640} alt="Фото площадки" src={venue.photo}/>{art("branch")}</figure> : art("village",s.village)}
      <h3 {...part("MAP","caption")}>{venue.name||"Место уточняется"}</h3><p {...part("MAP","copy")}>{venue.address||"Адрес сообщим позже"}</p>{layout && map ? <div {...part("MAP","action")}>{map}</div> : map}</>],
    TRANSFER:[s.ride,<>{art("car")}<h2 {...part("TRANSFER","title")}>{words("TRANSFER","title",h.TRANSFER||"Трансфер",!demo && !!h?.TRANSFER)}</h2><time>{travel.time}</time>
      <h3 {...part("TRANSFER","copy")}>{travel.from}</h3><p {...part("TRANSFER","copy")}>{travel.details}</p></>],
    DRESS_CODE:[s.style,<><div><h2 {...part("DRESS_CODE","title")}>{words("DRESS_CODE","title",h.DRESS_CODE||"Дресс-код",!demo && !!h?.DRESS_CODE)}</h2>
      {dress.colors.length>0 && <><p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>
        <div className={s.palette} {...part("DRESS_CODE","picture")}>{dress.colors.map((color,i)=>{
          const label=glazes[color.toLowerCase()];
          return <figure key={i}><span role="img" aria-label={label || "Оттенок "+(i+1)} style={{color}}/>
            {label && <figcaption>{label}</figcaption>}</figure>;
        })}</div></>}
      {art("ribbon")}</div>
      {dress.photos.length>0 && <div className={s.looks}>{dress.photos.map((src,i)=>
        <figure key={i}><Image unoptimized src={src} width={480} height={640} alt={"Пример образа "+(i+1)}/></figure>)}</div>}</>],
    WISHLIST:[s.gifts,<>{art("letter")}<h2 {...part("WISHLIST","title")}>{words("WISHLIST","title",h.WISHLIST||"Наши пожелания",!demo && !!h?.WISHLIST)}</h2>
      <p {...part("WISHLIST","copy")}>{wishes.text}</p>{wishes.flowers&&<p {...part("WISHLIST","copy")}>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}</>],
    COORDINATOR:[s.contact,<>{contact.photo && <figure><Image {...part("COORDINATOR","picture")} unoptimized src={contact.photo} alt={contact.name} width={380} height={380}/>{art("blossom")}</figure>}
      <small {...part("COORDINATOR","title")}>{words("COORDINATOR","title",contactTitle,!demo && !!h.COORDINATOR)}</small><h2 {...part("COORDINATOR","caption")}>{contact.name}</h2>
      {role && role.toLowerCase()!==contactTitle.trim().toLowerCase() && <p>{role}</p>}
      <Contacts phone={contact.phone} demo={demo}/></>],
    FAQ:[s.faq,<><h2 {...part("FAQ","title")}>{words("FAQ","title",h.FAQ||"Вопросы и ответы",!demo && !!h?.FAQ)}</h2>
      {d.faq.map(({question,answer},i)=><details key={i}><summary {...part("FAQ","caption")}>{question||"Вопрос"}</summary><p {...part("FAQ","copy")}>{answer||"Ответ появится позже"}</p></details>)}
      {art("beach")}</>],
    RSVP:[s.reply,<>{art("vows")}<h2 {...part("RSVP","title")}>{words("RSVP","title",h.RSVP||d.question,!demo && !!h?.RSVP)}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}{layout ? <div {...part("RSVP","copy")}>{reply}</div> : reply}</>],
  };
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="limonaia" lang="ru">
    {!rehearsal && !thanks && <section data-vowly-block="HERO" {...sheet("HERO")} id={prefix+"HERO"} className={s.hero}>
      <div className={s.shot} {...part("HERO","strip")}>
        <div className={s.crop}>{portrait(d.portrait)}{portrait(d.mobilePortrait??d.portrait,true)}</div>
        <LemonEdge/><LemonEdge desktop/></div>
      <div className={s.title}>
        <small {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</small>
        <h1 {...part("HERO","names")}><Names s={s} couple={couple}/></h1>
        {art("sun",s.divider)}
      </div>
      {art("branch",s.branch)}
      {choose && <button className={s.choose} type="button" onClick={choose}>Пример фото</button>}{extras("HERO")}{edit?.("HERO")}
    </section>}
    {!rehearsal && thanks && <section data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} id={prefix+"POST_WEDDING"} className={s.thanks}>
      {d.portrait && <Image {...part("POST_WEDDING","picture")} unoptimized width={800} height={800} alt="Свадебная фотография" src={d.portrait.url}/>}
      <div>{art("heart")}<h2 {...part("POST_WEDDING","title")}>{words("POST_WEDDING","title",h.POST_WEDDING||"Спасибо, что были рядом!",!demo && !!h?.POST_WEDDING)}</h2><p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
        {thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}{brand}</div>{extras("POST_WEDDING")}
    </section>}
    {chapters.map((code,i)=>{
      const side=pairs[code] && pairs[code]===chapters[i+1]?"left":pairs[chapters[i-1]]===code?"right":undefined;
      return <section key={code} id={prefix+code} data-vowly-block={code} {...sheet(code)} data-side={side}
        style={{...sheet(code).style,"--order":d.chapters.indexOf(code)} as CSSProperties} className={scenes[code][0]}>
        {code==="GALLERY" ? <StoryGallery invitation={d} layout={layout} demo={demo}>{scenes[code][1]}</StoryGallery> : scenes[code][1]}{extras(code)}{edit?.(code)}
      </section>;
    })}
    {!rehearsal && !thanks && <footer data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"}><h2 {...part("FOOTER","title")} className={h.FOOTER ? closing.line : undefined}>{words("FOOTER","title",h.FOOTER || "До встречи!",!demo && !!h?.FOOTER)}</h2><p><Names layer={part("FOOTER","caption")} s={s} couple={couple}/></p>{brand}{art("coast")}{extras("FOOTER")}{edit?.("FOOTER")}</footer>}
  </article>;
}
