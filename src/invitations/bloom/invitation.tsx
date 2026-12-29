"use client";

import Link from "next/link";
import {useState} from "react";
import type { Invitation, StudioChapter, StudioPresentation } from "../contract";
import { Calendar, Countdown } from "../interactive-scenes";
import { blockSpacing } from "../block-spacing";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { Summer } from "./card";
import { BloomAfter, BloomChapter } from "./chapters";
import { Bouquet, Market, stops, type Pick } from "./garden";
import { BloomReply } from "./reply";
import theme from "./card.module.css";
import s from "./invitation.module.css";

function downloadDate({startsAt,couple,venue,chapters}:Invitation) {
  const utc = (n:number) => new Date(n).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const safe = (text:string) => text.replace(/([\\;,])/g,"\\$1").replace(/\r\n?|\n/g,"\\n");
  const event = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Para Zovet//V Tsvetu//RU",
    "BEGIN:VEVENT","UID:"+utc(startsAt)+"-bloom-"+encodeURIComponent(couple.join("-"))+"@parazovet.ru",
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
  const day=new Date(d.date.slice(0,10)+"T12:00Z");
  const weekday=day.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"});
  return <div className={s.date}>
    <div>
      <p {...part("CALENDAR","caption")}>{weekday}</p>
      <h2 {...part("CALENDAR","title")}><time dateTime={d.date}>{day.toLocaleDateString("ru",{day:"numeric",month:"long",timeZone:"UTC"})}</time></h2>
      <span>{day.getUTCFullYear()}</span>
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
  return <div className={s.party}>
    <h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",heading||"План на день",!demo&&!!heading)}</h2>
    <ol>
      {d.schedule.map(({title,time,icon},i)=><li key={i}>
        <span className={s.icon} aria-hidden="true" data-blank={icon==="none"||undefined}>
          {icon!=="none" && <ProgramIcon theme="bloom" title={title} icon={icon} layout={layout} size={44}/>}
        </span>
        <div>
          <time {...part("TIMELINE","caption",i)}>{time}</time>
          <span {...part("TIMELINE","copy",i)}>{title}</span>
        </div>
      </li>)}
    </ol>
  </div>;
}

const cuts=[
  "M0 43Q18 15 37 40T75 46T100 20V101H0Z",
  "M0 77Q35 48 53 24T100 46V101H0Z",
  "M0 34Q5 4 10 34T20 34T30 34T40 34T50 34T60 34T70 34T80 34T90 34T100 34V101H0Z",
  "M0 20Q16 90 53 40T100 76V101H0Z"
];
// A paper lip belongs to the arriving sheet and extends into the preceding safe margin.
function Edge({index}:{index:number}){
  return <svg className={s.edge} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d={cuts[index%cuts.length]}/>
  </svg>;
}

export function BloomInvitation(props:StudioPresentation & {exampleAlbum?:string[]}) {
  const {invitation:d,layout,prefix,rehearsal,edit,demo}=props;
  const {part,words,sheet,extras,root}=designLayers(layout);
  const cover=designLayers(layout,d.portrait?1:0);
  const order:StudioChapter[]=rehearsal?["RSVP"]:d.chapters;
  const steps=stops(order);
  const [picks,setPicks]=useState<Pick[]>([null,null,null]);
  const choose=(slot:number,f:Pick)=>setPicks(prev=>prev.map((value,i)=>slot===i?f:value));
  const bouquet=!rehearsal && !d.hideFooter;
  function show(code:StudioChapter) {
    switch(code){
      case "WELCOME":return <div className={s.hello}>
        <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo&&d.greeting!=="Дорогие гости!")}</h2>
        <p {...part("WELCOME","copy")}>{d.message}</p>
      </div>;
      case "CALENDAR":return <Day {...props}/>;
      case "TIMELINE":return <Programme {...props}/>;
      case "RSVP":return <BloomReply {...props}/>;
      case "COUNTDOWN":return <Countdown s={s} start={d.startsAt} fitDigits
        headingProps={part(code,"title")} timerProps={part(code,"copy")}
        title={words(code,"title",d.countdown||"До свадьбы осталось",!demo&&!!d.countdown)}/>;
      default:return <BloomChapter code={code} {...props}/>;
    }
  }
  return <article ref={blockSpacing(layout)} className={theme.theme+" "+s.page+" "+root} data-edition="bloom" data-studio={props.editing||undefined} lang="ru">
    {!rehearsal && d.thanks?
      <section {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        <BloomAfter {...props}/>{extras("POST_WEDDING")}
      </section> : <>
        {!rehearsal && <section {...cover.sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"} className={s.hero} data-demo={demo||undefined}>
          <div className={s.stage}>
            <Summer couple={d.couple} photo={d.portrait} mobile={d.mobilePortrait} layout={layout} editing={props.editing}/>
            {cover.extras("HERO")}
          </div>{edit?.("HERO")}
        </section>}
        {order.map((code,index)=>{
          const slot=steps.indexOf(code);
          return <section key={code} {...sheet(code)} data-vowly-block={code} id={prefix+code} tabIndex={-1} className={s.chapter}>
            {!rehearsal && <Edge index={index}/>}
            {show(code)}
            {bouquet&&slot>=0&&<Market slot={slot} picks={picks} choose={choose}/>}
            {extras(code)}{edit?.(code)}
          </section>;
        })}
        {bouquet && <footer className={s.finale} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
          <Edge index={1}/>
          <Bouquet picks={picks} choose={choose} invitation={d} still={props.editing}/>
          <h2 {...part("FOOTER","title")}>{words("FOOTER","title",d.headings?.FOOTER||"До встречи!",!demo&&!!d.headings?.FOOTER)}</h2>
          {extras("FOOTER")}{edit?.("FOOTER")}
        </footer>}
        {!rehearsal && d.signature!==undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature||"Пара зовёт"}</Link>}
      </>}
  </article>;
}
