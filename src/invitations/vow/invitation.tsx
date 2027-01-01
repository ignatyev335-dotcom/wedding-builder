"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { weddingQuestion } from "../attendance";
import { blockSpacing } from "../block-spacing";
import type { Invitation, StudioChapter, StudioPresentation } from "../contract";
import { Calendar } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { VowOpening } from "./opening";
import { VowAfter, VowChapter, vowChapterClass } from "./chapters";
import rs from "./reply.module.css";
import s from "./invitation.module.css";

function downloadDate({startsAt,couple,venue,chapters}:Invitation) {
  const stamp = (n:number) => new Date(n).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const safe = (text:string) => text.replace(/([\\;,])/g,"\\$1").replace(/\r\n?|\n/g,"\\n");
  const event = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Para Zovet//Do Vstrechi//RU",
    "BEGIN:VEVENT","UID:"+stamp(startsAt)+"-vow@parazovet.ru","DTSTAMP:"+stamp(Date.now()),
    "DTSTART:"+stamp(startsAt),"SUMMARY:Свадьба "+safe(couple.join(" и ")),
    ...(chapters.includes("MAP") && venue.address ? ["LOCATION:"+safe(venue.address)] : []),
    "END:VEVENT","END:VCALENDAR",""].join("\r\n");
  const link = document.createElement("a");
  link.href = "data:text/calendar;charset=utf-8,"+encodeURIComponent(event);
  link.download = "wedding.ics";
  link.click();
}

function WeddingDate({invitation:d,layout}:StudioPresentation) {
  const {part} = designLayers(layout);
  const day = new Date(d.date.slice(0,10)+"T12:00:00Z");
  const parts = new Intl.DateTimeFormat("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).formatToParts(day);
  const value = (type:string) => parts.find(part=>part.type===type)?.value;
  return <>
    <p className={s.day} {...part("CALENDAR","caption")}>{day.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"})}</p>
    <h2 {...part("CALENDAR","title")}><time dateTime={d.date}>{value("day")} <em>{value("month")}</em> {value("year")}</time></h2>
    <Calendar s={s} date={d.date} layer={part("CALENDAR","picture")}/>
    {d.startsAt>0 && <button className={s.save} type="button" onClick={()=>downloadDate(d)} {...part("CALENDAR","action")}>
      <CalendarPlus size={20} aria-hidden="true"/>В календарь
    </button>}
  </>;
}

function Programme({invitation:d, layout, demo}:StudioPresentation) {
  const {part,words} = designLayers(layout);
  const photo = d.strip?.length === 3 ? d.strip[1] : null;
  const title = d.headings?.TIMELINE;
  return <>
    {photo && <div className={s.darkphoto} {...part("TIMELINE","picture")}>
      <Image unoptimized width={512} height={1024} alt="" src={photo.url}
        style={{objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>
    </div>}
    <div className={s.running}>
      <h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",title && title!=="В этот день" ? title : <>В этот <em>день</em></>,!!title && !demo)}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=><li key={i}>
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <span {...part("TIMELINE","copy",i)}>{title}</span>
        <ProgramIcon theme="vow" size={30} layout={layout} title={title} icon={icon}/>
      </li>)}</ol>
    </div>
  </>;
}

export function VowInvitation(props: StudioPresentation & { exampleAlbum?: string[] }) {
  const {invitation:d,layout,edit,prefix,demo,rehearsal,reply} = props;
  const {root,part,sheet,extras,words} = designLayers(layout);
  const order: StudioChapter[] = rehearsal ? ["RSVP"] : d.chapters;
  const title = d.headings?.RSVP || d.question || weddingQuestion;
  const chapter = (code: StudioChapter) => {
    if (code === "WELCOME") return null;
    const style = code === "CALENDAR" ? s.calendar : code === "TIMELINE" ? s.timeline :
      code === "RSVP" ? s.answer : vowChapterClass(code);
    const dark = code==="TIMELINE" || code==="COORDINATOR" || code==="COUNTDOWN";
    return <section key={code} {...sheet(code)} className={dark ? style+" "+s.dark : style} tabIndex={-1} data-vowly-block={code} id={prefix+code}>
      {code === "CALENDAR" ? <WeddingDate {...props}/> : code === "TIMELINE" ? <Programme {...props}/> :
        code === "RSVP" ? <>
          <h2 {...part("RSVP","title")}>{words("RSVP","title",title,!demo && title!==weddingQuestion)}</h2>
          {rehearsal && !d.chapters.includes(code) && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
          <div className={rs.sheet} {...part("RSVP","copy")}>{reply}</div>
        </> : <VowChapter {...props} code={code}/>}
      {extras(code)}{edit?.(code)}
    </section>;
  };
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="vow" lang="ru">
    {!rehearsal && d.thanks ?
      <section className={vowChapterClass("POST_WEDDING")} {...sheet("POST_WEDDING")} data-photo={!!d.portrait}
        data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        <VowAfter {...props}/>{extras("POST_WEDDING")}
      </section> : <>
        {!rehearsal && <VowOpening {...props}/>}
        {order.map(chapter)}
        {!rehearsal && !d.hideFooter && <footer {...sheet("FOOTER")} className={s.final} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
          <h2 {...part("FOOTER","title")}>{words("FOOTER","title",d.headings?.FOOTER||"До встречи!",!demo && !!d.headings?.FOOTER)}</h2>
          {extras("FOOTER")}{edit?.("FOOTER")}
        </footer>}
        {!rehearsal && d.signature!==undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature||"Пара зовёт"}</Link>}
      </>}
  </article>;
}
