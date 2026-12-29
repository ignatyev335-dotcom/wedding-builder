"use client";

import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";
import { ContactActions } from "../contact-actions";
import type { Invitation, StudioChapter, StudioPresentation } from "../contract";
import { useGalleryFrame } from "../gallery-frame";
import { Calendar, Countdown } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { StoryGallery } from "../story-gallery";
import { LunaReply } from "./reply";
import s from "./chapters.module.css";

function Painting({scene}:{scene:"lake"|"pier"|"dance"|"rings"}){
  return <div aria-hidden="true" className={s.painting} data-scene={scene}/>;
}

function saveDate(d:Invitation){
  const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const safe=(line:string)=>line.replace(/([\\;,])/g,"\\$1").replace(/\r\n?|\n/g,"\\n");
  const fold=(line:string)=>{
    const encoder=new TextEncoder();
    let count=0, value="";
    for(const ch of line){
      const size=encoder.encode(ch).length;
      if(count+size>75){value+="\r\n ";count=1;}
      value+=ch;count+=size;
    }
    return value;
  };
  const location=d.chapters.includes("MAP") && [d.venue.name,d.venue.address].filter(Boolean).join(", ");
  const lines=[
    "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Para Zovet//Luna//RU","BEGIN:VEVENT",
    "UID:"+stamp(d.startsAt)+"-"+encodeURIComponent(d.couple.join("-"))+"@parazovet.ru",
    "DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(d.startsAt),
    "SUMMARY:"+safe("Свадьба · "+d.couple.filter(Boolean).join(" и ")),
    ...(location?["LOCATION:"+safe(location)]:[]),"END:VEVENT","END:VCALENDAR","",
  ];
  const link=document.createElement("a");
  link.href="data:text/calendar;charset=utf-8,"+encodeURIComponent(lines.map(fold).join("\r\n"));
  link.download="wedding.ics";
  link.click();
}

function MoonDate({invitation:d,layout}:StudioPresentation){
  const {part,words}=designLayers(layout);
  const day=new Date(d.date.slice(0,10)+"T12:00Z");
  return <div className={s.date}>
    <div className={s.phases} aria-hidden="true"><i/><i/><i/><i/><i/></div>
    <div className={s.kicker} {...part("CALENDAR","title")}>{words("CALENDAR","title","Наша дата")}</div>
    <Calendar date={d.date} s={s} layer={part("CALENDAR","picture")}/>
    <time className={s.weekday} dateTime={d.date} {...part("CALENDAR","caption")}>
      {day.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"})}
    </time>
    {d.startsAt>0&&<div><button type="button" className={s.save} {...part("CALENDAR","action")} onClick={()=>saveDate(d)}>
      Добавить в календарь
      <svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25"><path d="M12 4v16M4 12h16"/></svg>
    </button></div>}
  </div>;
}

function Photos({photos}:{photos:string[]}){
  const {index,frame,select,editing}=useGalleryFrame(photos.length);
  const viewer=useRef<HTMLDialogElement>(null);
  const [zoom,setZoom]=useState(false);
  const first=useRef<[number,number] | null>(null);
  const count=photos.length;
  if(!count) return null;
  const step=(delta:number)=>select((index+delta+count)%count);
  function swipe(e:TouchEvent){
    const from=first.current, to=e.changedTouches[0];
    first.current=null;
    if(!from||!to||e.touches.length||count<2)return;
    const dx=from[0]-to.clientX;
    if(Math.abs(dx)>Math.max(38,Math.abs(from[1]-to.clientY))) step(Math.sign(dx));
  }
  const nav=count>1&&<div className={s.nav}>
    {[-1,1].map(delta=><button type="button" key={delta} onClick={()=>step(delta)} aria-label={delta<0?"Предыдущий кадр":"Следующий кадр"}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 12h16m-7-7 7 7-7 7"/>
      </svg>
    </button>)}
    <output aria-live="polite" aria-atomic="true">{String(index+1).padStart(2,"0")} / {String(count).padStart(2,"0")}</output>
  </div>;
  return <div className={s.gallery} onTouchStart={e=>{
    first.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;
  }} onTouchCancel={()=>{first.current=null;}} onTouchEnd={swipe} onKeyDown={e=>{
    if(count>1&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){
      e.preventDefault();step(e.key==="ArrowLeft"?-1:1);
    }
  }}>
    <button className={s.print} type="button" aria-haspopup="dialog" aria-label={"Открыть кадр "+(index+1)+" из "+count}
      onClick={()=>{viewer.current?.showModal();setZoom(true);}}>
      <Image key={index} unoptimized src={photos[index]} width={900} height={900} alt="" draggable={false}
        style={frame(index)} data-story-frame="" data-moving={!editing||undefined}/>
    </button>
    {nav}
    <dialog className={s.viewer} ref={viewer} aria-label="Фотографии пары" onClose={()=>setZoom(false)}>
      <button type="button" aria-label="Закрыть галерею" onClick={()=>viewer.current?.close()}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 5l14 14M5 19L19 5"/></svg>
      </button>
      {zoom&&<>
        <Image unoptimized loading="eager" src={photos[index]} width={1440} height={1080} alt={"Кадр "+(index+1)}/>
        {nav}
      </>}
    </dialog>
  </div>;
}

export function LunaChapter({code,...props}:StudioPresentation & {code:StudioChapter}){
  const {invitation:d,layout,demo,map}=props;
  const {venue,travel,dress,wishes,contact}=d;
  const {part,words}=designLayers(layout);
  function heading(fallback:string,small=false){
    const own=code!=="CALENDAR"&&code!=="COUNTDOWN"&&d.headings?.[code];
    return <h2 className={small?s.kicker:undefined} {...part(code,"title")}>
      {words(code,"title",own||fallback,!demo&&!!own)}
    </h2>;
  }
  switch(code){
    case "WELCOME":
      return <div className={s.duo}>
        <Painting scene="lake"/>
        <div className={s.hello}>
          <h2 {...part(code,"title")}>{words(code,"title",d.greeting,!demo&&d.greeting!=="Дорогие гости!")}</h2>
          {d.message&&<p {...part(code,"copy")}>{d.message}</p>}
          <div className={s.signature}>{d.couple.filter(Boolean).join(" и ")}</div>
        </div>
      </div>;
    case "CALENDAR":
      return <MoonDate {...props}/>;
    case "GALLERY":{
      const story=d.storyText?.trim();
      if(!story&&!d.gallery.length)return null;
      return <StoryGallery invitation={d} demo={demo} layout={layout}>
        <div className={story&&d.gallery.length?s.duo:s.single}>
          <div className={s.story}>
            {heading("Наша история")}
            {story&&<p {...part(code,"copy")} data-story="">{story}</p>}
          </div>
          {d.gallery.length>0&&<div className={s.album} {...part(code,"picture")}>
            <Photos photos={d.gallery}/>
          </div>}
        </div>
      </StoryGallery>;
    }
    case "MAP":
      return <div className={s.duo}>
        {venue.photo?<div className={s.inserted} {...part(code,"picture")} data-venue-photo="">
          <Image unoptimized src={venue.photo} width={920} height={920} alt="Фото площадки"/>
        </div>:<Painting scene="pier"/>}
        <div className={s.address}>
          <svg className={s.compass} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" viewBox="0 0 46 46">
            <circle cx="23" cy="23" r="17"/><circle cx="23" cy="23" r="19.8" strokeDasharray=".1 3.35"/>
            <path d="M23 0v9m0 28v9M0 23h9m28 0h9M17 29l3-9 9-3-3 9-9 3Z M20 20l6 6M10 10l3 3m20 20 3 3M10 36l3-3m20-20 3-3"/>
          </svg>
          {heading("Место встречи",!!venue.name)}
          {venue.name&&<h3 {...part(code,"caption")}>{venue.name}</h3>}
          {venue.address&&<p {...part(code,"copy")}>{venue.address}</p>}
          {!demo&&map&&<div className={s.map} {...part(code,"action")}>{map}</div>}
        </div>
      </div>;
    case "TIMELINE":
      return <div className={s.single}>
        {heading("В этот день")}
        <ol className={s.timeline}>
          {d.schedule.map(({title,time,icon},i)=><li key={i}>
            <time {...part(code,"caption",i)}>{time}</time>
            <span className={s.icon} aria-hidden="true" data-blank={icon==="none"||undefined}>
              <ProgramIcon title={title} theme="luna" icon={icon} layout={layout} size={36}/>
            </span>
            <h3 {...part(code,"copy",i)}>{title}</h3>
          </li>)}
        </ol>
      </div>;
    case "DRESS_CODE":
      return <div className={s.duo}>
        <div>
          {heading("Дресс-код")}
          {dress.colors.length>0&&<>
            <div className={s.palette} {...part(code,"picture")} aria-hidden="true">
              {dress.colors.map((color,i)=><i key={i} style={{backgroundColor:color}}/>)}
            </div>
            <p {...part(code,"copy")}>{words(code,"copy","Будем рады видеть в ваших нарядах оттенки нашей палитры.")}</p>
          </>}
        </div>
        {dress.photos.length?<div className={s.looks} {...part(code,"action")}>
          {dress.photos.map((src,i)=><div className={s.inserted} key={i}>
            <Image unoptimized src={src} width={720} height={900} alt={"Образ "+(i+1)}/>
          </div>)}
        </div>:<Painting scene="dance"/>}
      </div>;
    case "WISHLIST":
      return <div className={s.duo}>
        <Painting scene="rings"/>
        <div>
          {heading("О подарках")}
          <div className={s.wishes} {...part(code,"copy")}>
            {wishes.text&&<p>{wishes.text}</p>}
            {wishes.flowers&&<p>{wishes.flowers}</p>}
            {wishes.gifts.length>0&&<ul>
              {wishes.gifts.map(({title,href},i)=><li key={i}>
                {href?<a href={href} target="_blank" rel="noopener noreferrer">{title}</a>:title}
              </li>)}
            </ul>}
          </div>
        </div>
      </div>;
    case "COORDINATOR":
      return <div className={s.contact}>
        {contact.photo?<div className={s.inserted} {...part(code,"picture")}>
          <Image unoptimized src={contact.photo} width={480} height={480} alt=""/>
        </div>:<span aria-hidden="true" className={s.star}>
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C13 10 14 11 24 12C14 13 13 14 12 24C11 14 10 13 0 12C10 11 11 10 12 0Z"/></svg>
        </span>}
        {heading(contact.role||"Координатор",!!contact.name)}
        {contact.name&&<h3 {...part(code,"caption")}>{contact.name}</h3>}
        {contact.role&&d.headings?.COORDINATOR&&contact.role!==d.headings.COORDINATOR&&<p>{contact.role}</p>}
        <div {...part(code,"copy")}><ContactActions contact={contact} demo={demo} className={s.actions}/></div>
      </div>;
    case "TRANSFER":
      return <div className={s.transfer}>
        <svg aria-hidden="true" viewBox="0 0 100 80" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.25">
          <path d="M9 49Q47 56 91 47L79 59Q49 64 22 60ZM46 51V9L21 45Q32 43 46 45M51 13L75 43 51 46ZM7 69Q18 65 29 69T51 69T73 69T95 69M77 12v13m-6-6h12M15 22q6-3 9 2 3-5 9-5"/>
        </svg>
        {heading("Как добраться")}
        {travel.time&&<time {...part(code,"caption")}>{travel.time}</time>}
        {(travel.from||travel.details)&&<div {...part(code,"copy")}>
          {travel.from&&<h3>{travel.from}</h3>}
          {travel.details&&<p>{travel.details}</p>}
        </div>}
      </div>;
    case "FAQ":
      return <div className={s.questions}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
          <path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11ZM17 3v6m-3-3h6"/>
        </svg>
        {heading("Частые вопросы")}
        <div className={s.faq}>
          {d.faq.map(({question,answer},i)=><details key={i}>
            <summary {...part(code,"caption")}>{question}<i aria-hidden="true"/></summary>
            <p {...part(code,"copy")}>{answer}</p>
          </details>)}
        </div>
      </div>;
    case "RSVP":
      return <LunaReply {...props}/>;
    case "COUNTDOWN":
      return <Countdown s={s} start={d.startsAt} fitDigits headingProps={part(code,"title")} timerProps={part(code,"copy")}
        title={words(code,"title",d.countdown||"До свадьбы осталось",!demo&&!!d.countdown)}/>;
  }
}
