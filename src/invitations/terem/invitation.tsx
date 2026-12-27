"use client";

import Image from "next/image";
import Link from "next/link";
import { type ReactNode } from "react";
import { CalendarPlus } from "lucide-react";
import { blockSpacing } from "../block-spacing";
import type { StudioChapter as Chapter, StudioPresentation, Invitation } from "../contract";
import { Album, Calendar, Countdown, DemoAlbum, Names } from "../interactive-scenes";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
import { eventArt } from "../program-art";
import { ContactActions } from "../contact-actions";
import { CarvedWindow } from "./card";
import s from "./terem.module.css";

const styles:Record<Chapter,string>={
  WELCOME:s.welcome, CALENDAR:s.date, COUNTDOWN:s.timer, GALLERY:s.story,
  MAP:s.place, TIMELINE:s.agenda, DRESS_CODE:s.dress, WISHLIST:s.wishes,
  COORDINATOR:s.person, TRANSFER:s.ride, RSVP:s.reply, FAQ:s.questions,
};

function addDate({startsAt,couple,venue,chapters}:Invitation) {
  const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const escape=(value:string)=>value.replace(/([\\;,])/g,"\\$1").replace(/\r\n?|\n/g,"\\n");
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Para Zovet//Terem//RU","BEGIN:VEVENT",
    "UID:"+stamp(startsAt)+"-terem@parazovet.ru","DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(startsAt),
    "SUMMARY:Свадьба "+escape(couple.filter(Boolean).join(" и ")),
    ...(chapters.includes("MAP") ? ["LOCATION:"+escape(venue.address)] : []),"END:VEVENT","END:VCALENDAR",""];
  const file=document.createElement("a");
  file.href="data:text/calendar;charset=utf-8,"+encodeURIComponent(lines.join("\r\n"));
  file.download="wedding.ics";
  file.click();
}

function picture(name:string,alt="",style?:string) {
  return <Image alt={alt} className={style} unoptimized src={"/invitations/terem/"+name+".webp"} width={627} height={627}/>;
}

export function TeremInvitation({invitation:d,edit,prefix,demo,reply,map,rehearsal,exampleAlbum,layout}:
  StudioPresentation & {exampleAlbum?:string[]}) {
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const {part,sheet,words,extras,root}=designLayers(layout,portrait ? 1 : 0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN"|"CALENDAR">|"FOOTER"|"POST_WEDDING",fallback:string) {
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }
  const time=d.startsAt ? new Date(d.startsAt).toLocaleTimeString("ru",{timeZone:"Europe/Moscow",hour:"2-digit",minute:"2-digit"}) : "";
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
    </>,
    CALENDAR:<>
      <Calendar date={d.date} layer={part("CALENDAR","picture")} s={s}/>
      {time && time!=="00:00" && <p {...part("CALENDAR","title")}>Начало в {time}</p>}
      {!!d.startsAt && <button className={s.action} type="button" onClick={()=>addDate(d)}><CalendarPlus aria-hidden/>В календарь</button>}
      <div className={s.rings} aria-hidden="true"/>
    </>,
    GALLERY:<StoryGallery invitation={d} layout={layout} demo={demo}>
      <div className={s.book}>
        <Album s={s} photos={d.gallery} title={heading("GALLERY","Наша история")} text={d.storyText} layout={layout}/>
      </div>
    </StoryGallery>,
    MAP:<>
      <h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>
      {venue.photo && <figure className={s.gate} {...part("MAP","picture")}>
        <Image data-venue-photo="" unoptimized src={venue.photo} width={760} height={760} alt="Место встречи"/>
      </figure>}
      <div>
        <h3 {...part("MAP","caption")}>{venue.name}</h3>
        <p {...part("MAP","copy")}>{venue.address}</p>
        {map && <div {...part("MAP","action")}>{map}</div>}
      </div>
    </>,
    TIMELINE:<div className={s.scroll}>
      <h2 {...part("TIMELINE","title")}>{heading("TIMELINE","Программа дня")}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=>{
        const kind=icon??eventArt(title);
        return <li key={i}>
          <time {...part("TIMELINE","caption",i)}>{time}</time>
          {kind!=="none" && <i aria-hidden data-medal={kind} {...part("TIMELINE",kind)}/>}
          <span {...part("TIMELINE","copy",i)}>{title}</span>
        </li>;
      })}</ol>
    </div>,
    DRESS_CODE:<>
      <div>
        <h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}</h2>
        {!!dress.colors.length && <>
          <div className={s.tones} {...part("DRESS_CODE","picture")}>
            {dress.colors.map((color,i)=><span key={i} role="img" aria-label={"Оттенок "+(i+1)}
              style={{backgroundColor:color,"--fold":"url(/invitations/terem/fold"+i%5+".webp)"} as React.CSSProperties}/>)}
          </div>
          <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>
        </>}
      </div>
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i)=>
        <figure key={i}><Image unoptimized src={src} width={470} height={710} alt={"Образ "+(i+1)}/></figure>)}</div>}
    </>,
    WISHLIST:<>
      <h2 {...part("WISHLIST","title")}>{heading("WISHLIST","Наши пожелания")}</h2>
      <div className={s.note} {...part("WISHLIST","copy")}>
        {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
        {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
      </div>
      {picture("chest","",s.chest)}
    </>,
    COORDINATOR:<>
      <h2 {...part("COORDINATOR","title")}>{heading("COORDINATOR",c.role||"Координатор")}</h2>
      {c.photo && <figure className={s.cameo} {...part("COORDINATOR","picture")}>
        <Image unoptimized width={420} height={420} src={c.photo} alt=""/>
      </figure>}
      <div>
        {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
        <h3 {...part("COORDINATOR","caption")}>{c.name}</h3>
        <ContactActions className={s.contact} demo={demo} contact={c}/>
      </div>
    </>,
    TRANSFER:<>
      <h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>
      {picture("troika","",s.troika)}
      <div {...part("TRANSFER","copy")}>
        {travel.time && <h3>{travel.time}</h3>}
        {travel.from && <p>{travel.from}</p>}
        {travel.details && <p>{travel.details}</p>}
      </div>
    </>,
    RSVP:<div className={s.letter}>
      <h2 {...part("RSVP","title")}>{heading("RSVP","Вы с нами?")}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      <div {...part("RSVP","copy")}>{reply}</div>
    </div>,
    FAQ:<>
      <div>
        <h2 {...part("FAQ","title")}>{heading("FAQ","Вопросы и ответы")}</h2>
        {d.faq.map((q,i)=><details key={i} open={demo && i===0}>
          <summary {...part("FAQ","caption")}><span>{q.question}</span></summary>
          <p {...part("FAQ","copy")}>{q.answer}</p>
        </details>)}
      </div>
      {picture("tea","",s.tea)}
    </>,
    COUNTDOWN:<>
      <Countdown fitDigits s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До свадьбы осталось")}
        headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>
      <div className={s.stitch} aria-hidden="true"/>
    </>,
  };

  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="terem" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        <div className={s.note}>
          {portrait && <figure {...part("POST_WEDDING","picture")}>
            <Image unoptimized loading="eager" src={portrait.url} width={850} height={850} alt="Свадебная фотография"/>
          </figure>}
          <h1 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}</h1>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a className={s.action} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
          {portrait && demo && <DemoAlbum photos={exampleAlbum}/>}
        </div>{extras("POST_WEDDING")}
      </section> :
      <section className={s.cover} {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"}>
        <CarvedWindow couple={couple} photo={portrait} phone={d.mobilePortrait} layout={layout}/>{edit?.("HERO")}
      </section>)}
    {order.map(code=><section key={code} {...sheet(code)} className={styles[code]} data-vowly-block={code} id={prefix+code}>
      {chapters[code]}{extras(code)}{edit?.(code)}
    </section>)}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.last} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <div>
        <h2 {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>
        <Names fluid s={s} layer={part("FOOTER","caption")} couple={couple}/>
      </div>
      {picture("village","",s.village)}{extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
