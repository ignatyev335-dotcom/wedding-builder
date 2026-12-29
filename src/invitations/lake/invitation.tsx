"use client";

import Link from "next/link";
import theme from "./card.module.css";
import { blockSpacing } from "../block-spacing";
import type { Invitation, StudioChapter, StudioPresentation } from "../contract";
import { Calendar, Countdown } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { Setting } from "./card";
import { LakeAfter, LakeChapter } from "./chapters";
import { LakeReply } from "./reply";
import s from "./invitation.module.css";

function Greeting({invitation:d,layout,demo}:StudioPresentation) {
  const {part,words}=designLayers(layout);
  return <div className={s.hello}>
    <span className={s.divider} aria-hidden="true"/>
    <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
    <p {...part("WELCOME","copy")}>{d.message}</p>
  </div>;
}

function downloadDate({startsAt,couple,venue,chapters}:Invitation) {
  const utc = (n:number) => new Date(n).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const safe = (text:string) => text.replace(/([\\;,])/g,"\\$1").replace(/\r\n?|\n/g,"\\n");
  const event = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Para Zovet//Two Swans//RU",
    "BEGIN:VEVENT","UID:"+utc(startsAt)+"-lake-"+encodeURIComponent(couple.join("-"))+"@parazovet.ru",
    "DTSTAMP:"+utc(Date.now()),"DTSTART:"+utc(startsAt),
    "SUMMARY:Свадьба "+safe(couple.filter(Boolean).join(" и ")),
    ...(chapters.includes("MAP") && venue.address ? ["LOCATION:"+safe(venue.address)] : []),
    "END:VEVENT","END:VCALENDAR",""].join("\r\n");
  const link=document.createElement("a");
  link.href="data:text/calendar;charset=utf-8,"+encodeURIComponent(event);
  link.download="wedding.ics";
  link.click();
}

function Day({invitation:d,layout}:StudioPresentation) {
  const {part}=designLayers(layout);
  const day=new Date(d.date.slice(0,10)+"T12:00:00Z");
  const date=day.toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).replace(/\s*г\.$/,"");
  return <div className={s.date}>
    <div>
      <svg className={s.moon} viewBox="0 0 124 90" aria-hidden="true" fill="currentColor">
        <path d="M66 3a30 30 0 1 0 26 41A33 33 0 0 1 66 3Z"/>
        <path d="m85 6 1.6 9.5L93 17l-6.4 1.5L85 28l-1.6-9.5L77 17l6.4-1.5ZM96 0l1 5 4 1-4 1-1 5-1-5-4-1 4-1Z"/>
        <path d="M3 63q12-2 23 0t21 0t21 0t22 0t30 0M28 71q15-2 23 0t26 0t21 0M47 80q10-2 17 0t16 0M56 87h12" fill="none" stroke="currentColor" strokeLinecap="round" />
      </svg>
      <p {...part("CALENDAR","caption")}>{day.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"})}</p>
      <h2 {...part("CALENDAR","title")}><time dateTime={d.date}>{date}</time></h2>
    </div>
    <Calendar date={d.date} s={s} layer={part("CALENDAR","picture")}/>
    {d.startsAt>0 && <button type="button" onClick={()=>downloadDate(d)} {...part("CALENDAR","action")}>
      Сохранить дату <span aria-hidden="true">＋</span>
    </button>}
  </div>;
}

function Programme({invitation:d,layout,demo}:StudioPresentation) {
  const {part,words}=designLayers(layout);
  const heading=d.headings?.TIMELINE;
  return <div className={s.river}>
    <h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",heading||"Программа дня",!demo && !!heading)}</h2>
    <ol>
      {d.schedule.map(({title,time,icon},i)=><li key={i} data-blank={icon==="none" || undefined}>
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <span className={s.bend} aria-hidden="true">
          <svg className={s.stream} width="100" height="100" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path vectorEffect="non-scaling-stroke" d="M50 0 Q90 24 90 50T50 100" fill="none" stroke="currentColor"/>
          </svg>
          <span className={s.icon}>{icon!=="none" && <ProgramIcon theme="lake" title={title} icon={icon} layout={layout} size={44}/>}</span>
        </span>
        <span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}
    </ol>
  </div>;
}

// The shore is defined by the visible neighbours, not a chapter number.
const daylight = new Set<StudioChapter>(["CALENDAR","TIMELINE","MAP","TRANSFER","DRESS_CODE","COORDINATOR","FAQ"]);

export function LakeInvitation(props:StudioPresentation & { exampleAlbum?:string[] }) {
  const {invitation:d,layout,prefix,rehearsal,edit,demo}=props;
  const {part,words,sheet,extras,root}=designLayers(layout);
  const cover=designLayers(layout,d.portrait ? 1 : 0);
  const order:StudioChapter[]=rehearsal?["RSVP"]:d.chapters;
  function show(code:StudioChapter) {
    switch(code){
      case "WELCOME":return <Greeting {...props}/>;
      case "CALENDAR":return <Day {...props}/>;
      case "TIMELINE":return <Programme {...props}/>;
      case "RSVP":return <LakeReply {...props}/>;
      case "COUNTDOWN":return <Countdown s={s} start={d.startsAt} fitDigits
        headingProps={part(code,"title")} timerProps={part(code,"copy")}
        title={words(code,"title",d.countdown||"До свадьбы осталось",!demo && !!d.countdown)}/>;
      default:return <LakeChapter code={code} {...props}/>;
    }
  }
  return <article ref={blockSpacing(layout)} className={theme.theme+" "+s.page+" "+root} data-edition="lake" data-studio={props.editing || undefined} lang="ru">
    {!rehearsal && d.thanks ?
      <section {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        <LakeAfter {...props}/>{extras("POST_WEDDING")}
      </section> : <>
        {!rehearsal && <section {...cover.sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"} className={s.hero} data-demo={demo||undefined}>
          <div className={s.stage}>
            <Setting couple={d.couple} photo={d.portrait} mobile={d.mobilePortrait} layout={layout} editing={props.editing}/>
            {cover.extras("HERO")}
          </div>
          {edit?.("HERO")}
        </section>}
        {order.map(code=><section key={code} {...sheet(code)} data-vowly-block={code} id={prefix+code} tabIndex={-1}
          className={daylight.has(code) ? s.chapter+" "+s.daylight : s.chapter}>
          {show(code)}{extras(code)}{edit?.(code)}
        </section>)}
        {!rehearsal && !d.hideFooter && <footer className={s.finale} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
          <h2 {...part("FOOTER","title")}>{words("FOOTER","title",d.headings?.FOOTER||"До встречи!",!demo && !!d.headings?.FOOTER)}</h2>
          {extras("FOOTER")}{edit?.("FOOTER")}
        </footer>}
        {!rehearsal && d.signature!==undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature||"Пара зовёт"}</Link>}
      </>}
  </article>;
}
