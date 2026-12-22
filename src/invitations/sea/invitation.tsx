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
import { ProgramIcon } from "../program-icon";
import { Story } from "../story";
import s from "./sea.module.css";

const art = "/invitations/sea/";
const captions = [
  "На первом свидании мы так заболтались на причале, что пропустили последний катер.",
  "Потом были субботние электрички к заливу, чай из термоса и пляж на двоих.",
  "Через два лета на том же причале Лев достал кольцо. Я сказала «да».",
];

function Names({couple,footer=false,layer}:{layer?:React.HTMLAttributes<HTMLElement>;couple:[string,string];footer?:boolean}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [first,second] = couple;
  useEffect(()=>{
    const el = ref.current;
    if (!el) return;
    let active = true;
    function fit() {
      if (!active || !el?.clientWidth) return;
      // Measure unwrapped lines, leaving room for the script's swashes on both edges.
      el.style.removeProperty("font-size");
      const size = parseFloat(getComputedStyle(el).fontSize);
      const widest = Math.max(1,...Array.from(el.children,line=>line.scrollWidth));
      const ratio = el.clientWidth * .94 / widest;
      if (ratio < 1) el.style.fontSize = size * ratio + "px";
    }
    fit();
    let width = el.clientWidth;
    const observer = new ResizeObserver(()=>{
      if (width === el.clientWidth) return;
      width = el.clientWidth;
      fit();
    });
    observer.observe(el);
    document.fonts.ready.then(fit);
    return ()=>{active=false; observer.disconnect()};
  },[first,second]);
  const Tag = footer ? "p" : "h1";
  return <Tag {...layer} ref={ref} className={s.names}>
    {first && <span>{first}</span>}
    {first && second && <span className={s.and}>и</span>}
    {second && <span>{second}</span>}
  </Tag>;
}

function portrait(photo:Portrait | undefined,mobile=false) {
  if (!photo) return null;
  return <Image fill unoptimized loading="eager" alt="Портрет пары" src={photo.url} className={mobile?s.mobile:s.desktop}
    style={{objectFit:photo.fit,objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

function Calendar({date,layer}:{date:string;layer?:React.HTMLAttributes<HTMLDivElement>}) {
  const day = new Date(date.slice(0,10)+"T00:00:00Z");
  if (!Number.isFinite(day.getTime())) return null;
  const month=day.getUTCMonth(), year=day.getUTCFullYear();
  const first=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const end=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const weeks=Math.ceil((end+first)/7);
  const title=day.toLocaleDateString("ru",{month:"long",timeZone:"UTC"});
  return <div {...layer} className={s.port}><div>
    <h2>{title[0].toUpperCase()+title.slice(1)} {year}</h2>
    <table style={{"--weeks":weeks} as CSSProperties}>
      <thead><tr>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(text=><th key={text}>{text}</th>)}</tr></thead>
      <tbody>{Array.from({length:weeks},(_,week)=><tr key={week}>
        {Array.from({length:7},(_,i)=>{
          const n=week*7+i+1-first;
          return <td key={i} aria-current={day.getUTCDate()===n?"date":undefined}>{n>0 && n<=end?n:null}</td>;
        })}
      </tr>)}</tbody>
    </table>
  </div></div>;
}

const units = [["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"],["секунда","секунды","секунд"]];
const plural = new Intl.PluralRules("ru");

function Countdown({start,title,headingProps,timerProps}:{start:number;title:ReactNode;headingProps?:React.HTMLAttributes<HTMLHeadingElement>;timerProps?:React.HTMLAttributes<HTMLDivElement>}) {
  const [now,setNow] = useState<number>();
  useEffect(()=>{
    const tick = ()=>{const t=Date.now();setNow(t);if(t>=start)clearInterval(timer)};
    const timer=setInterval(tick,1000);
    tick();
    return ()=>clearInterval(timer);
  },[start]);
  const sec = Math.max(0,Math.ceil((start-(now??start))/1000)) || 0;
  const values = [Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
  const finished=now!==undefined && sec===0;
  return <div className={s.count}>
    <Image unoptimized src={art+"gulls.webp"} className={s.birds} alt="" width={433} height={336}/>
    <h2 {...headingProps}>{finished?"Наш день настал!":title}</h2>
    {!finished && <div className={s.flags} role="timer" {...timerProps}>
      <svg viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true"><path d="M-5 0 Q300 85 605 0"/></svg>
      {values.map((n,i)=>{
        const form=plural.select(n);
        return <div key={i} style={{backgroundImage:"url("+art+"flag"+i+".webp)","--digits":Math.max(1,String(n).length/2.5)} as CSSProperties}>
          <b>{now?String(n).padStart(2,"0"):"··"}</b><span>{units[i][form==="one"?0:form==="few"?1:2]}</span>
        </div>;
      })}
    </div>}
  </div>;
}

function Journal({photos,title,demo,text,layout}:{layout?:Presentation["layout"];photos:string[];title:ReactNode;demo?:boolean;text?:string}) {
  const {part}=designLayers(layout);
  const {index,select:setIndex,frame} = useGalleryFrame(photos.length);
  const touch = useRef<[number,number] | null>(null);
  const turn = (step:number)=>setIndex(i=>(i+step+photos.length)%photos.length);
  return <div className={s.book}>
    {photos.length>0 && <figure {...part("GALLERY","picture")} onTouchStart={e=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY]}}
      onTouchEnd={e=>{
        if (!touch.current) return;
        const dx=touch.current[0]-e.changedTouches[0].clientX;
        if(Math.abs(dx)>Math.max(38,Math.abs(touch.current[1]-e.changedTouches[0].clientY))) turn(Math.sign(dx));
        touch.current=null;
      }}>
      <Image data-story-frame="" alt={"Наша история, кадр "+(index+1)} src={photos[index]} style={frame(index)} width={760} height={760} unoptimized/>
    </figure>}
    <div className={s.story}>
      <h2 {...part("GALLERY","title")}>{title}</h2>
      {text ? <Story text={text} layer={part("GALLERY","copy")}/> : demo && photos.length>0 && <p {...part("GALLERY","copy")} className={s.caption}>{captions[index]}</p>}
      {photos.length>1 && <>
        <div className={s.thumbs}>{photos.map((src,i)=><button type="button" key={i} onClick={()=>setIndex(i)} aria-pressed={i===index}>
          <Image unoptimized width={120} height={120} style={frame(i)} src={src} alt={"Кадр "+(i+1)}/>
        </button>)}</div>
        <div className={s.arrows}><button type="button" aria-label="Предыдущий кадр" onClick={()=>turn(-1)}>←</button>
          <span aria-live="polite">{index+1} / {photos.length}</span>
          <button type="button" aria-label="Следующий кадр" onClick={()=>turn(1)}>→</button></div>
      </>}
    </div>
  </div>;
}

function Knot({color,index}:{color:string;index:number}) {
  const match=["#f8ecdc","#cdb594","#93b1ce","#15284a","#d96e5c"].indexOf(color.toLowerCase());
  return <span style={match<0?{backgroundColor:color}:undefined}>
    <Image src={art+"knot"+Math.max(0,match)+".webp"} alt={"Оттенок "+(index+1)} width={197} height={459} unoptimized/>
  </span>;
}

const partners:Partial<Record<Chapter,Chapter>> = {TIMELINE:"DRESS_CODE",MAP:"TRANSFER",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

function ContactActions({phone,demo}:{phone?:string|null;demo?:boolean}) {
  const [hint,setHint]=useState("");
  if (!phone && !demo) return null;
  return <>
    <div className={s.actions}>
      {(["tel","sms"] as const).map(method=>{
        const call=method==="tel";
        const content=<>
          <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
            {call ? <path d="M7 4l4-1 4 8-4 3q2 5 7 7l3-4 8 4-1 4q-1 4-6 3C14 26 6 18 4 10Q3 6 7 4Z"/>
              : <path d="M3 7h26v18H3z M3 7l13 11L29 7 M3 25l9-10m8 0 9 10"/>}
          </svg>
          {call?"Позвонить":"Написать"}
        </>;
        return demo ? <button type="button" key={method} onClick={()=>setHint(call
          ?"В вашем приглашении здесь откроется набор номера координатора."
          :"В вашем приглашении здесь откроется СМС координатору.")}>{content}</button>
          : <a key={method} href={method+":"+phone}>{content}</a>;
      })}
    </div>
    {demo && <p role="status">{hint}</p>}
  </>;
}

export function SeaInvitation({invitation:d,layout,prefix,map,reply,edit,rehearsal,demo,choose}:Presentation & {choose?:()=>void}) {
  const {part,words,sheet,extras,root}=designLayers(layout);
  const {contact,venue,travel,dress,wishes,thanks}=d;
  const h=d.headings??{};
  const brand=d.signature!==undefined && <Link className={s.brand} href="/" prefetch={false}>{d.signature||"Пара зовёт"}</Link>;
  const chapters:Chapter[]=rehearsal?["RSVP"]:d.desktopChapters ?? d.chapters;
  const scenes:Record<Chapter,[string,ReactNode]>={
    COUNTDOWN:[s.date,<><Calendar layer={part("COUNTDOWN","picture")} date={d.date}/><Countdown headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До нашей встречи")}/></>],
    WELCOME:[s.hello,<>
      <Image unoptimized src={art+"boat.webp"} alt="" width={435} height={531}/>
      <div><h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2><p {...part("WELCOME","copy")}>{d.message}</p></div>
      <svg viewBox="0 0 600 74" aria-hidden="true"><path d="M5 56 Q140 -7 260 40 C377 91 333 -18 293 29 C263 70 441 5 595 50"/></svg>
      <Image unoptimized src={art+"beacon.webp"} alt="" width={487} height={471}/>
    </>],
    GALLERY:[s.journal,<Journal layout={layout} key={d.gallery.length} photos={d.gallery} title={words("GALLERY","title",h.GALLERY||"Наша история",!demo && !!h?.GALLERY)} demo={demo} text={d.storyText}/>],
    TIMELINE:[s.plan,<>
      <h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",h.TIMELINE||"Программа дня",!demo && !!h?.TIMELINE)}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=>{
        return <li key={i}>
          {icon==="none"?<span/>:<ProgramIcon layout={layout} theme="sea" title={title} icon={icon}/>}
          <time {...part("TIMELINE","caption",i)}>{time}</time>{layout ? <bdi {...part("TIMELINE","copy",i)}>{title}</bdi> : title}
        </li>;
      })}</ol>
    </>],
    DRESS_CODE:[s.style,<>
      <Image unoptimized className={s.stripe} src={art+"ribbon.webp"} alt="" width={583} height={232}/>
      <h2 {...part("DRESS_CODE","title")}>{words("DRESS_CODE","title",h.DRESS_CODE||"Дресс-код",!demo && !!h?.DRESS_CODE)}</h2>
      {!!dress.colors.length && <div className={s.knots} {...part("DRESS_CODE","picture")}>{dress.colors.map((color,i)=><Knot key={i} color={color} index={i}/>)}</div>}
    </>],
    MAP:[s.club,<>
      {venue.photo && <Image {...part("MAP","picture")} data-venue-photo="" unoptimized src={venue.photo} width={760} height={760} alt="Фото площадки"/>}
      <div><h2 {...part("MAP","title")}>{words("MAP","title",h.MAP||"Место встречи",!demo && !!h?.MAP)}</h2>
      <h3 {...part("MAP","caption")}>{venue.name||"Место уточняется"}</h3><p {...part("MAP","copy")}>{venue.address||"Адрес сообщим позже"}</p>{layout && map ? <div {...part("MAP","action")}>{map}</div> : map}</div>
    </>],
    TRANSFER:[s.ticket,<div key="ticket">
      <small>К месту встречи</small><h2 {...part("TRANSFER","title")}>{words("TRANSFER","title",h.TRANSFER||"Трансфер",!demo && !!h?.TRANSFER)}</h2><p {...part("TRANSFER","copy")}>{travel.from}</p><p {...part("TRANSFER","copy")}>{travel.details}</p>
      <div><Image unoptimized src={art+"bus.webp"} width={502} height={241} alt=""/><time>{travel.time}</time></div>
    </div>],
    WISHLIST:[s.wishes,<>
      <h2 {...part("WISHLIST","title")}>{words("WISHLIST","title",h.WISHLIST||"Наши пожелания",!demo && !!h?.WISHLIST)}</h2><p {...part("WISHLIST","copy")}>{wishes.text}</p><p {...part("WISHLIST","copy")}>{wishes.flowers}</p>
      {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title}</a>:title}</p>)}
      <Image unoptimized src={art+"letter.webp"} width={433} height={265} alt=""/>
    </>],
    COORDINATOR:[s.contact,<>
      {contact.photo && <Image {...part("COORDINATOR","picture")} unoptimized src={contact.photo} alt={contact.name} width={190} height={190}/>}
      <div><small {...part("COORDINATOR","title")}>{words("COORDINATOR","title",h.COORDINATOR||contact.role,!demo && !!h.COORDINATOR)}</small><h2 {...part("COORDINATOR","caption")}>{contact.name}</h2>
        {demo && <p>Поможет с дорогой и подготовкой сюрпризов в день свадьбы.</p>}
        <ContactActions phone={contact.phone} demo={demo}/>
      </div>
    </>],
    FAQ:[s.questions,<>
      <h2 {...part("FAQ","title")}>{words("FAQ","title",h.FAQ||"Вопросы и ответы",!demo && !!h?.FAQ)}</h2>
      {d.faq.map(({question,answer},i)=><details key={i}>
        <summary {...part("FAQ","caption")}>{question||"Вопрос"}</summary><p {...part("FAQ","copy")}>{answer||"Ответ появится позже"}</p>
      </details>)}
    </>],
    RSVP:[s.rsvp,<>
      <Image unoptimized src={art+"compass.webp"} width={316} height={318} alt=""/><h2 {...part("RSVP","title")}>{words("RSVP","title",h.RSVP||d.question,!demo && !!h?.RSVP)}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}{layout ? <div {...part("RSVP","copy")}>{reply}</div> : reply}
    </>],
  };
  const order=(code:Chapter)=>({"--mobile-order":d.chapters.indexOf(code)} as CSSProperties);
  const section=(code:Chapter)=><section key={code} className={scenes[code][0]} data-vowly-block={code} {...sheet(code)} id={prefix+code} style={{...sheet(code).style,...order(code)}}>
    {code==="GALLERY" ? <StoryGallery invitation={d} layout={layout} demo={demo}>{scenes[code][1]}</StoryGallery> : scenes[code][1]}{extras(code)}{edit?.(code)}
  </section>;
  const rows:ReactNode[]=[];
  for(let i=0;i<chapters.length;i++){
    const code=chapters[i],next=chapters[i+1];
    const pair=next && partners[code]===next;
    rows.push(<div key={pair?code+"-"+next:code} className={s.row} data-pair={pair||undefined}>
      {section(code)}{pair && section(chapters[++i])}
    </div>);
    if(chapters[i]==="DRESS_CODE" && dress.photos.length) rows.push(
      <section key="looks" className={s.looks} style={order("DRESS_CODE")}>
        {dress.photos.map((src,i)=><Image key={i} unoptimized width={500} height={620} src={src} alt={"Образ "+(i+1)}/>)}
        {demo && <div><h2>У самого моря</h2><p>Будем рады видеть вас в этих оттенках. К вечеру у воды прохладно, захватите что-нибудь тёплое.</p></div>}
      </section>);
  }
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="sea" lang="ru">
    {!rehearsal && !thanks && <section className={s.hero} data-vowly-block="HERO" {...sheet("HERO")} id={prefix+"HERO"} data-panorama={demo||undefined}>
      <div className={s.shot} {...part("HERO","strip")}>{portrait(d.portrait)}{portrait(d.mobilePortrait??d.portrait,true)}</div>
      <div className={s.sail}>
        <Image data-sea-edge="" className={s.edge} unoptimized loading="eager" width={1254} height={1254} src={art+"sail.webp"} alt=""/>
        <div><small {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</small><Names couple={d.couple} layer={part("HERO","names")}/></div>
      </div>
      {choose && <button className={s.choose} type="button" onClick={choose}>Пример фото</button>}
      {extras("HERO")}{edit?.("HERO")}
    </section>}
    {!rehearsal && thanks && <section className={s.thanks} data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} id={prefix+"POST_WEDDING"}>
      {d.portrait && <Image {...part("POST_WEDDING","picture")} unoptimized src={d.portrait.url} width={840} height={960} alt="Свадебная фотография"/>}
      <div><h2 {...part("POST_WEDDING","title")}>{words("POST_WEDDING","title",h.POST_WEDDING||"Спасибо, что были рядом!",!demo && !!h?.POST_WEDDING)}</h2><p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
        {thanks.url && <a href={thanks.url} rel="noopener noreferrer" target="_blank">Смотреть фотографии ↗</a>}{brand}</div>{extras("POST_WEDDING")}
    </section>}
    <div data-sea-chapters="" className={s.chapters}>{rows}</div>
    {!rehearsal && !thanks && <footer data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"}><div><h2 {...part("FOOTER","title")} className={h.FOOTER ? closing.line : undefined}>{words("FOOTER","title",h.FOOTER || "До встречи!",!demo && !!h?.FOOTER)}</h2><Names layer={part("FOOTER","caption")} couple={d.couple} footer/>{brand}</div>
      <Image unoptimized src={art+"beacon.webp"} width={487} height={471} alt=""/>{extras("FOOTER")}{edit?.("FOOTER")}</footer>}
  </article>;
}
