"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { blockSpacing } from "../block-spacing";
import type { StudioChapter as Chapter, StudioPresentation as Presentation, Invitation } from "../contract";
import { Calendar, Countdown, Names } from "../interactive-scenes";
import { StoryGallery } from "../story-gallery";
import { useGalleryFrame } from "../gallery-frame";
import { designLayers } from "../layout-layers";
import { eventArt } from "../program-art";
import { ContactActions } from "../contact-actions";
import { Cameo, Monogram } from "./card";
import { motif } from "./motifs";
import { Satin } from "./satin";
import s from "./emboss.module.css";

function ornament(name:string,style:string) {
  return <Image alt="" className={style} unoptimized src={"/invitations/emboss/"+name+".webp"} width={650} height={300}/>;
}

function Prints({photos}:{photos:string[]}) {
  const {index,select,frame,editing}=useGalleryFrame(photos.length);
  const start=useRef<[number,number] | null>(null);
  const move=(by:number)=>select(i=>(i+by+photos.length)%photos.length);
  return <>
    <figure className={s.inset} onTouchStart={e=>{
      start.current=!editing && e.touches.length===1 ? [e.touches[0].clientX,e.touches[0].clientY] : null;
    }} onTouchEnd={e=>{
      if(!start.current)return;
      const dx=start.current[0]-e.changedTouches[0].clientX;
      if(Math.abs(dx)>Math.max(38,Math.abs(start.current[1]-e.changedTouches[0].clientY)))move(Math.sign(dx));
      start.current=null;
    }}>
      <Image data-story-frame="" className={s.album} unoptimized width={760} height={760} alt={"Кадр "+(index+1)} src={photos[index]} style={frame(index)}/>
    </figure>
    {photos.length>1 && <>
      <div className={s.miniatures}>{photos.map((src,i)=>
        <button type="button" key={i} aria-pressed={i===index} onClick={()=>select(i)}>
          <Image unoptimized width={100} height={100} style={frame(i)} src={src} alt={"Кадр "+(i+1)}/>
        </button>)}</div>
      <div className={s.turn}>
        <button type="button" aria-label="Предыдущий кадр" onClick={()=>move(-1)}/>
        <span aria-live="polite">{index+1} / {photos.length}</span>
        <button type="button" aria-label="Следующий кадр" onClick={()=>move(1)}/>
      </div>
    </>}
  </>;
}

function saveDate({startsAt,couple,venue,chapters}:Invitation) {
  const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const escape=(value:string)=>value.replace(/([\\;,])/g,"\\$1").replace(/\r\n?|\n/g,"\\n");
  const event=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Vowly//Wedding Invitation//RU",
    "BEGIN:VEVENT","UID:"+stamp(startsAt)+"-emboss@parazovet.ru","DTSTAMP:"+stamp(Date.now()),
    "DTSTART:"+stamp(startsAt),"SUMMARY:Свадьба: "+escape(couple.join(" и ")),
    ...(chapters.includes("MAP") ? ["LOCATION:"+escape(venue.address)] : []),"END:VEVENT","END:VCALENDAR",""];
  const file=document.createElement("a");
  file.href="data:text/calendar;charset=utf-8,"+encodeURIComponent(event.join("\r\n"));
  file.download="wedding.ics";
  file.click();
}

const styles:Record<Chapter,string>={
  WELCOME:s.letter, GALLERY:s.story, CALENDAR:s.date, COUNTDOWN:s.timer, TIMELINE:s.agenda,
  DRESS_CODE:s.dress, MAP:s.venue, TRANSFER:s.coach, WISHLIST:s.gift, COORDINATOR:s.person, FAQ:s.questions, RSVP:s.reply,
};

export function EmbossInvitation({invitation:d,edit,prefix,demo,reply,map,rehearsal,exampleAlbum,layout}:
  Presentation & {exampleAlbum?:string[]}) {
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const {part,sheet,words,extras,root}=designLayers(layout,portrait ? 1 : 0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN"|"CALENDAR">|"FOOTER"|"POST_WEDDING",fallback:string) {
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }

  const weekday=new Date(d.date.slice(0,10)+"T12:00:00Z");
  const time=d.startsAt ? new Date(d.startsAt).toLocaleTimeString("ru",{timeZone:"Europe/Moscow",hour:"2-digit",minute:"2-digit"}) : "";
  const paragraphs=d.message.split(/\n\s*\n/);
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
      <div {...part("WELCOME","copy")}>{paragraphs.map((text,i)=><p key={i}>{text}</p>)}</div>
    </>,
    CALENDAR:<>
      <div className={s.dateIntro}>{ornament("garland",s.rings)}
        <h2 {...part("CALENDAR","title")}>{words("CALENDAR","title","День свадьбы")}</h2>
        <p>{weekday.toLocaleDateString("ru",{weekday:"long",timeZone:"UTC"})}{time && time!=="00:00" && ", начало в "+time}</p>
      </div>
      <div className={s.calendar+" "+s.lifted}>
        <Calendar date={d.date} layer={part("CALENDAR","picture")} s={s}/>
        {!!d.startsAt && <button className={s.saveDate} type="button" onClick={()=>saveDate(d)}>Сохранить в календарь</button>}
      </div>
    </>,
    GALLERY:<StoryGallery invitation={d} layout={layout} demo={demo}>
      <div className={s.prose}>
        <h2 {...part("GALLERY","title")}>{heading("GALLERY","Наша история")}</h2>
        {d.storyText && <p data-story="" {...part("GALLERY","copy")}>{d.storyText}</p>}
      </div>
      {!!d.gallery.length && <div className={s.prints} {...part("GALLERY","picture")}><Prints photos={d.gallery}/></div>}
    </StoryGallery>,
    COUNTDOWN:<Countdown fitDigits s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До свадьбы осталось")}
      headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>,
    TIMELINE:<>
      <div>{ornament("chandelier",s.lustre)}<h2 {...part("TIMELINE","title")}>{heading("TIMELINE","Программа дня")}</h2></div>
      <ol>{d.schedule.map(({title,time,icon},i)=>{
        const kind=icon??eventArt(title);
        return <li key={i}>
          {kind!=="none" && <i {...part("TIMELINE",kind)}>{motif(kind)}</i>}
          <time {...part("TIMELINE","caption",i)}>{time}</time>
          <span {...part("TIMELINE","copy",i)}>{title}</span>
        </li>;
      })}</ol>
    </>,
    DRESS_CODE:<>
      <div>
        <h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}</h2>
        {!!dress.colors.length && <>
          <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Собрали оттенки нашего вечера. Выберите тот, который вам к лицу, или любой близкий к нему.")}</p>
          <div className={s.tones} {...part("DRESS_CODE","picture")}>
            {dress.colors.map((color,i)=><Satin key={i} index={i} color={color}/>)}
          </div>
        </>}
      </div>
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i)=>
        <figure className={s.inset} key={i}><Image unoptimized className={s.portrait} src={src} width={480} height={760} alt={"Образ "+(i+1)}/></figure>)}</div>}
    </>,
    MAP:<>
      <div className={s.salon} {...part("MAP","picture")}>
        {venue.photo && <>{ornament("shell",s.pediment)}
          <div className={s.arch+" "+s.inset}>
            <Image className={s.portrait} data-venue-photo="" unoptimized src={venue.photo} width={800} height={748} alt="Место встречи"/>
          </div></>}
      </div>
      <div>
        <h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>
        <h3 {...part("MAP","caption")}>{venue.name}</h3>
        <p {...part("MAP","copy")}>{venue.address}</p>
        {map && <div {...part("MAP","action")}>{map}</div>}
      </div>
    </>,
    TRANSFER:<>
      <div className={s.road} aria-hidden="true"/>
      <div>
        <h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>
        <div {...part("TRANSFER","copy")}>
          {(travel.time || travel.from) && <h3>{[travel.time,travel.from].filter(Boolean).join(" · ")}</h3>}
          {travel.details && <p>{travel.details}</p>}
        </div>
      </div>
    </>,
    WISHLIST:<>
      <div className={s.envelope} aria-hidden="true"><div className={s.seal}><Monogram couple={couple}/></div></div>
      <div>
        <h2 {...part("WISHLIST","title")}>{heading("WISHLIST","Наши пожелания")}</h2>
        <div {...part("WISHLIST","copy")}>
          {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
          {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
        </div>
      </div>
    </>,
    COORDINATOR:<>
      {c.photo && <figure className={s.inset} {...part("COORDINATOR","picture")}>
        <Image className={s.portrait} unoptimized width={420} height={420} src={c.photo} alt=""/>
      </figure>}
      <div>
        <h2 {...part("COORDINATOR","title")}>{heading("COORDINATOR",c.role||"Координатор")}</h2>
        {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
        <h3 {...part("COORDINATOR","caption")}>{c.name}</h3>
        <ContactActions className={s.contact} demo={demo} contact={c} call={motif("call")} message={motif("letter")}/>
      </div>
    </>,
    FAQ:<>
      {ornament("rosette2",s.frieze)}
      <h2 {...part("FAQ","title")}>{heading("FAQ","Вопросы и ответы")}</h2>
      <div className={s.answers}>{d.faq.map((q,i)=><details key={i} open={demo && i===0}>
        <summary {...part("FAQ","caption")}><span>{q.question}</span></summary><p {...part("FAQ","copy")}>{q.answer}</p>
      </details>)}</div>
    </>,
    RSVP:<>
      <div>
        <h2 {...part("RSVP","title")}>{heading("RSVP","Вы с нами?")}</h2>
        {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      </div>
      <div className={s.form+" "+s.lifted} {...part("RSVP","copy")}>{reply}</div>
    </>,
  };

  function chapter(code:Chapter) {
    return <section key={code} {...sheet(code)} className={styles[code]} data-vowly-block={code} id={prefix+code}>
      {chapters[code]}{extras(code)}{edit?.(code)}
    </section>;
  }
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="emboss" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        {portrait && <div className={s.prints} {...part("POST_WEDDING","picture")}><figure className={s.inset}>
          <Image className={s.album} unoptimized loading="eager" src={portrait.url} width={850} height={850} alt="Свадебная фотография"/>
        </figure></div>}
        <div>{ornament("wings",s.flourish)}<h1 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}</h1>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a className={s.ink} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом ↗</a>}
          {portrait && demo && exampleAlbum && <details><summary className={s.ink}>Смотреть альбом</summary><div className={s.grid}>{exampleAlbum.map((url,i)=>
            <Image key={i} src={url} alt={"Фото "+(i+1)} width={700} height={700} unoptimized/>)}</div></details>}
        </div>{extras("POST_WEDDING")}
      </section> :
      <section className={s.cover} {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"}>
        <Cameo couple={couple} photo={portrait} phone={d.mobilePortrait} layout={layout}/>{edit?.("HERO")}
      </section>)}
    {order.map(chapter)}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.last} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      {ornament("doves",s.pair)}
      <h2 {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>
      <Names s={s} layer={part("FOOTER","caption")} couple={couple}/>
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
