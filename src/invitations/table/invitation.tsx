"use client";

import Link from "next/link";
import { blockSpacing } from "../block-spacing";
import type { StudioChapter, StudioPresentation } from "../contract";
import { Calendar } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { Branch } from "./card";
import { TableAfter, TableChapter, tableChapterClass } from "./chapters";
import { TableOpening } from "./opening";
import { TableReply } from "./reply";
import s from "./invitation.module.css";

function DateCard({invitation:d,layout}:StudioPresentation) {
  const {part}=designLayers(layout);
  const day=new Date(d.date.slice(0,10)+"T12:00:00Z");
  const date=day.toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).replace(/\s*г\.$/,"");
  return <div className={s.perforation}>
    <div className={s.date}>
      <p {...part("CALENDAR","caption")}>{day.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"})}</p>
      <h2 {...part("CALENDAR","title")}><time dateTime={d.date}>{date}</time></h2>
      <Calendar date={d.date} s={s} layer={part("CALENDAR","picture")}/>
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
