"use client";

import Link from "next/link";
import { blockSpacing } from "../block-spacing";
import type { Invitation, StudioChapter, StudioPresentation } from "../contract";
import { Calendar } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { Branch } from "./card";
import { TableAfter, TableChapter, tableChapterClass } from "./chapters";
import { TableOpening } from "./opening";
import { TableReply } from "./reply";
import s from "./invitation.module.css";

function downloadDate({startsAt,couple,venue,chapters}:Invitation) {
  const utc = (n:number) => new Date(n).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const safe = (text:string) => text.replace(/([\\;,])/g,"\\$1").replace(/\r\n?|\n/g,"\\n");
  const event = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Para Zovet//Vashe Mesto//RU",
    "BEGIN:VEVENT","UID:"+utc(startsAt)+"-table-"+encodeURIComponent(couple.join("-"))+"@parazovet.ru",
    "DTSTAMP:"+utc(Date.now()),"DTSTART:"+utc(startsAt),
    "SUMMARY:Свадьба "+safe(couple.filter(Boolean).join(" и ")),
    ...(chapters.includes("MAP") && venue.address ? ["LOCATION:"+safe(venue.address)] : []),
    "END:VEVENT","END:VCALENDAR",""].join("\r\n");
  const link=document.createElement("a");
  link.href="data:text/calendar;charset=utf-8,"+encodeURIComponent(event);
  link.download="wedding.ics";
  link.click();
}

function DateCard({invitation:d,layout}:StudioPresentation) {
  const {part}=designLayers(layout);
  const day=new Date(d.date.slice(0,10)+"T12:00:00Z");
  const date=day.toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).replace(/\s*г\.$/,"");
  return <div className={s.perforation}>
    <div className={s.date}>
      <p {...part("CALENDAR","caption")}>{day.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"})}</p>
      <h2 {...part("CALENDAR","title")}><time dateTime={d.date}>{date}</time></h2>
      <Calendar date={d.date} s={s} layer={part("CALENDAR","picture")}/>
      {d.startsAt>0 && <button type="button" onClick={()=>downloadDate(d)} {...part("CALENDAR","action")}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M3 5H21V21H3ZM7 2V8M17 2V8M3 10H21M12 12V19M8.5 15.5H15.5"/>
        </svg>Сохранить дату
      </button>}
    </div>
  </div>;
}

function Programme({invitation:d,layout,demo}:StudioPresentation) {
  const {part,words}=designLayers(layout);
  const heading=d.headings?.TIMELINE;
  return <div className={s.book}>
    <div className={s.front}>
      <Branch/>
      <h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",heading||"Меню дня",!demo && !!heading)}</h2>
    </div>
    <ol>
      {d.schedule.map(({title,time,icon},i)=><li key={i}>
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <span className={s.dish} {...part("TIMELINE","copy",i)}>{title}</span>
        {icon!=="none" && <span className={s.icon}><ProgramIcon theme="table" title={title} icon={icon} layout={layout} size={34}/></span>}
      </li>)}
    </ol>
  </div>;
}

export function TableInvitation(props:StudioPresentation & { exampleAlbum?:string[] }) {
  const {invitation:d,layout,prefix,rehearsal,edit,demo}=props;
  const {part,words,sheet,extras,root}=designLayers(layout);
  const order:StudioChapter[]=rehearsal?["RSVP"]:d.chapters;
  function show(code:StudioChapter) {
    if(code==="WELCOME") return null;
    const cls=code==="CALENDAR"?s.calendar:code==="TIMELINE"?s.menu:code==="RSVP"?s.answer:tableChapterClass(code);
    return <section key={code} {...sheet(code)} className={cls} data-vowly-block={code} id={prefix+code} tabIndex={-1}>
      {code==="CALENDAR"?<DateCard {...props}/>:code==="TIMELINE"?<Programme {...props}/>:
        code==="RSVP"?<TableReply {...props}/>:<TableChapter code={code} {...props}/>}
      {extras(code)}{edit?.(code)}
    </section>;
  }
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="table" lang="ru">
    {!rehearsal && d.thanks ?
      <section {...sheet("POST_WEDDING")} className={tableChapterClass("POST_WEDDING")} data-photo={!!d.portrait}
        data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        <TableAfter {...props}/>{extras("POST_WEDDING")}
      </section> : <>
        {!rehearsal && <TableOpening {...props}/>}
        {order.map(show)}
        {!rehearsal && !d.hideFooter && <footer className={s.sunset} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
          <h2 {...part("FOOTER","title")}>{words("FOOTER","title",d.headings?.FOOTER||"До встречи!",!demo && !!d.headings?.FOOTER)}</h2>
          {extras("FOOTER")}{edit?.("FOOTER")}
        </footer>}
        {!rehearsal && d.signature!==undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature||"Пара зовёт"}</Link>}
      </>}
  </article>;
}
