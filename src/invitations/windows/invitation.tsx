"use client";

import Link from "next/link";
import { useState } from "react";
import { blockSpacing } from "../block-spacing";
import type { StudioChapter, StudioPresentation } from "../contract";
import { Calendar, Countdown } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { Setting } from "./card";
import { WindowsAfter, WindowsChapter } from "./chapters";
import street from "./chapters.module.css";
import { WindowsReply } from "./reply";
import s from "./invitation.module.css";

function Letter({invitation:d,layout,demo}:StudioPresentation) {
  const {part,words}=designLayers(layout);
  const [on,light]=useState(true);
  return <div className={s.room} data-stationary-paper="" data-light={on}>
    <button className={s.pull} type="button" onClick={()=>light(!on)} aria-pressed={on}
      aria-label="Свет над письмом" title={on?"Погасить свет":"Включить свет"}>
      <span key={String(on)} aria-hidden="true"/>
    </button>
    <div className={s.letter}>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
    </div>
  </div>;
}

function Evening({invitation:d,layout}:StudioPresentation) {
  const {part}=designLayers(layout);
  const day=new Date(d.date.slice(0,10)+"T12:00:00Z");
  const date=day.toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).replace(/\s*г\.$/,"");
  return <div className={s.date} data-stationary-paper="">
    <div>
      <svg viewBox="0 0 90 72" fill="currentColor" aria-hidden="true">
        <path d="M56 3a33 33 0 1 0 18 55A35 35 0 0 1 56 3Z"/>
        <path d="m60 16 2 11 8 2-8 2-2 11-2-11-8-2 8-2zM77 3l1 6 5 1-5 1-1 6-1-6-5-1 5-1zM6 4l1 7 6 1-6 1-1 7-1-7-5-1 5-1z"/>
      </svg>
      <p {...part("CALENDAR","caption")}>{day.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"})}</p>
      <h2 {...part("CALENDAR","title")}><time dateTime={d.date}>{date}</time></h2>
    </div>
    <Calendar date={d.date} s={s} layer={part("CALENDAR","picture")}/>
  </div>;
}

function Programme({invitation:d,layout,demo}:StudioPresentation) {
  const {part,words}=designLayers(layout);
  const heading=d.headings?.TIMELINE;
  return <div className={s.walk+" "+street.lit} data-stationary-paper="">
    <h2 {...part("TIMELINE","title")}>{words("TIMELINE","title",heading||"Программа дня",!demo && !!heading)}</h2>
    <ol>
      {d.schedule.map(({title,time,icon},i)=><li key={i}>
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <span className={s.icon}>{icon!=="none" && <ProgramIcon theme="windows" title={title} icon={icon} layout={layout} size={34}/>}</span>
        <span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}
    </ol>
  </div>;
}

export function WindowsInvitation(props:StudioPresentation & { exampleAlbum?:string[] }) {
  const {invitation:d,layout,prefix,rehearsal,edit,demo}=props;
  const {part,words,sheet,extras,root}=designLayers(layout);
  const cover=designLayers(layout,d.portrait ? 1 : 0);
  const order:StudioChapter[]=rehearsal?["RSVP"]:d.chapters;
  function show(code:StudioChapter) {
    switch(code){
      case "WELCOME":return <Letter {...props}/>;
      case "CALENDAR":return <Evening {...props}/>;
      case "TIMELINE":return <Programme {...props}/>;
      case "RSVP":return <WindowsReply {...props}/>;
      case "COUNTDOWN":return <Countdown s={s} start={d.startsAt} fitDigits
        headingProps={part(code,"title")} timerProps={part(code,"copy")}
        title={words(code,"title",d.countdown||"До свадьбы осталось",!demo && !!d.countdown)}/>;
      default:return <WindowsChapter code={code} {...props}/>;
    }
  }
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="windows" lang="ru">
    {!rehearsal && d.thanks ?
      <section {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        <WindowsAfter {...props}/>{extras("POST_WEDDING")}
      </section> : <>
        {!rehearsal && <section {...cover.sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"} className={s.hero} data-demo={demo||undefined}>
          <div className={s.stage}>
            <Setting couple={d.couple} photo={d.portrait} mobile={d.mobilePortrait} layout={layout}/>
            {cover.extras("HERO")}
          </div>
          {edit?.("HERO")}
        </section>}
        {order.map(code=><section key={code} {...sheet(code)} data-vowly-block={code} id={prefix+code} tabIndex={-1}
          className={code==="RSVP"?s.answer:undefined}>
          {show(code)}{extras(code)}{edit?.(code)}
        </section>)}
        {!rehearsal && !d.hideFooter && <footer className={s.goodnight} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
          <h2 {...part("FOOTER","title")}>{words("FOOTER","title",d.headings?.FOOTER||"До встречи!",!demo && !!d.headings?.FOOTER)}</h2>
          {extras("FOOTER")}{edit?.("FOOTER")}
        </footer>}
        {!rehearsal && d.signature!==undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature||"Пара зовёт"}</Link>}
      </>}
  </article>;
}
