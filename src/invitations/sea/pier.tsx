"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef, type CSSProperties, type ReactNode, type TouchEvent } from "react";
import { blockSpacing } from "../block-spacing";
import { ContactActions } from "../contact-actions";
import type { StudioChapter as Chapter, Portrait, StudioPresentation as Presentation } from "../contract";
import { useGalleryFrame } from "../gallery-frame";
import { Calendar, Countdown, DemoAlbum, Names } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { StoryGallery } from "../story-gallery";
import s from "./pier.module.css";

const art = "/invitations/sea/";
const dimensions = {
  canvas:[1980,1300], luff:[1510,2220], port:[1520,1520], compass:[528,650],
  mount:[300,300], veranda:[1550,1550], cabin:[760,1216], pin:[468,631], pier:[880,802], stud:[330,330],
};
function prop(id:keyof typeof dimensions, className?:string) {
  const [width,height]=dimensions[id];
  return <Image alt="" unoptimized src={art+"pier/"+id+".webp"} className={className ?? s[id]} width={width} height={height}
    data-sea-edge={id==="canvas" ? "" : undefined} loading={id==="canvas"||id==="luff"?"eager":"lazy"}/>;
}
function illustration(id:string,className?:string) {
  return <Image alt="" unoptimized src={art+id+".webp"} className={className} width={640} height={640}/>;
}

function PortraitLayer({photo,mobile=false,demo}:{photo:Portrait;mobile?:boolean;demo?:boolean}) {
  const position=demo ? (mobile?"55% 40%":"58% 47%") : photo.position;
  return <Image fill alt="Портрет пары" unoptimized loading="eager" src={photo.url} className={mobile?s.mobile:s.desktop}
    style={{objectPosition:position,objectFit:photo.fit,transformOrigin:position,transform:"scale("+photo.zoom+")"}}/>;
}

const sail=<svg className={s.wake} viewBox="0 0 156 32" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.25" aria-hidden="true"><path d="M1 22q24-2 48 0t34 0 34 0 38 0m-111 5q16-2 29 0t33 0M64 17h30l-5 5H70z" /><path d="M79 1V15H67Q75 8 79 1Zm3 1q7 4 9 13h-9z" fill="currentColor" stroke="none"/></svg>;
const route=<div className={s.route} aria-hidden="true">
  <svg className={s.course} viewBox="0 0 340 144" fill="none" strokeLinecap="round"><g stroke="#19496f" opacity=".53" strokeWidth=".8"><path d="M183 108q6 2 14 0m-16 5q16 4 25 0m-10 5q14 4 32 0m-19 6q23 3 35 0m9 6q32 4 46-3m-31 8q18 1 32-2m-13-11q22 1 34-4m-10 6q10 0 16-4M23 119q14 5 26 0m-22 5q10 3 18 0"/></g><path d="M35 116C62 119 110 89 129 63C150 32 93 47 110 75S179 93 211 93" stroke="#ad3628" strokeWidth="1.7" strokeDasharray="4.3 4.7"/><path d="M163 87l14 5-15 2 5-3z" fill="#ad3628"/></svg>
  {prop("pin",s.flag)}{prop("pier")}
</div>;

const originalKnots=["#f8ecdc","#cdb594","#93b1ce","#15284a","#d96e5c"];
function Knot({tone,index}:{tone:string;index:number}) {
  const match=originalKnots.indexOf(tone.toLowerCase());
  const rgb=parseInt(tone.slice(1),16);
  const dark=.2126*(rgb>>16)+.7152*((rgb>>8)&255)+.0722*(rgb&255)<69;
  return <i style={match<0?{"--tone":tone} as CSSProperties:undefined} data-deep={match<0&&dark||undefined}>
    <Image unoptimized width={197} height={459} src={art+"knot"+Math.max(0,match)+".webp"} alt={"Оттенок "+(index+1)}/>
  </i>;
}

function Album({photos,layout}:{photos:string[];layout:Presentation["layout"]}) {
  const {part}=designLayers(layout);
  const {index,select,frame}=useGalleryFrame(photos.length);
  const dialog=useRef<HTMLDialogElement>(null);
  const start=useRef<[number,number] | null>(null);
  const step=(by:number)=>select((index+by+photos.length)%photos.length);
  const first=Math.max(0,Math.min(index-1,photos.length-3));
  const touch={
    onTouchStart(e:TouchEvent){start.current=[e.touches[0].clientX,e.touches[0].clientY]},
    onTouchCancel(){start.current=null},
    onTouchEnd(e:TouchEvent){
      if(!start.current)return;
      const dx=start.current[0]-e.changedTouches[0].clientX;
      if(Math.abs(dx)>Math.max(34,Math.abs(start.current[1]-e.changedTouches[0].clientY)))step(Math.sign(dx));
      start.current=null;
    },
  };
  const nav=(thumbnails:boolean)=>photos.length>1&&<nav aria-label="Листать фотографии">
    <button type="button" aria-label="Предыдущий кадр" onClick={()=>step(-1)}><ChevronLeft/></button>
    {thumbnails&&<div className={s.thumbnails}>
      {photos.slice(first,first+3).map((src,i)=><button type="button" key={first+i} aria-label={"Фото "+(first+i+1)}
        onClick={()=>select(first+i)} aria-pressed={first+i===index}>
        <Image alt="" unoptimized width={120} height={120} src={src} style={frame(first+i)}/>
      </button>)}
    </div>}
    <span aria-live="polite">{String(index+1).padStart(2,"0")} / {String(photos.length).padStart(2,"0")}</span>
    <button type="button" aria-label="Следующий кадр" onClick={()=>step(1)}><ChevronRight/></button>
  </nav>;
  return <div className={s.print} {...part("GALLERY","picture")}>
    <button type="button" className={s.view} aria-label="Рассмотреть фотографию" {...touch} onClick={()=>dialog.current?.showModal()}>
      <Image data-story-frame="" className={s.shot} unoptimized src={photos[index]} width={780} height={750}
        style={frame(index)} alt={"Фотография пары "+(index+1)}/>
      {prop("mount",s.mount+" "+s.bl)}{prop("mount",s.mount+" "+s.tr)}
    </button>
    {nav(true)}
    <dialog ref={dialog} className={s.zoom} {...touch} aria-label="Фотографии пары" onKeyDown={e=>{
      if(e.key==="ArrowLeft")step(-1);
      if(e.key==="ArrowRight")step(1);
    }}>
      <button type="button" aria-label="Закрыть" onClick={()=>dialog.current?.close()}><X/></button>
      <Image unoptimized width={950} height={950} alt={"Снимок "+(index+1)} src={photos[index]}/>{nav(false)}
    </dialog>
  </div>;
}

export function PierInvitation({invitation:d,layout,prefix,map,reply,edit,rehearsal,demo,exampleAlbum,choose}:
  Presentation & {choose?:()=>void;exampleAlbum?:string[]}) {
  const {headings:h,contact,venue,travel,dress,wishes,thanks,couple,portrait,gallery,storyText}=d;
  const {part,words,sheet,extras,root}=designLayers(layout,portrait?1:0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN"|"CALENDAR">|"FOOTER"|"POST_WEDDING",fallback:ReactNode){
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }
  const wideName=(couple[1]||couple[0]).length>=5 || undefined;
  const spread=gallery.length>0&&storyText;
  const long=storyText&&(storyText.length>335 || storyText.split("\n").length>5);
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  const chapters:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.hello,<><div>
      <div className={s.rose} aria-hidden="true"><svg className={s.star} viewBox="-25 -25 50 50">
        {Array.from({length:8},(_,i)=><g key={i} transform={"rotate("+45*i+") scale("+(i%2?.54:1)+")"}>
          <path d="M0 -25L5 0H0Z" fill="#ad3531"/><path d="M0 -25L-5 0H0Z" fill="#e1ae6e"/>
        </g>)}<circle r="3" fill="#8f3823"/>
      </svg></div>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo&&d.greeting!=="Дорогие гости!")}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
    </div>{illustration("gulls",s.birds)}</>],
    CALENDAR:[s.date,<div key="calendar" className={s.chart}>
      <div className={s.dial} {...part("CALENDAR","picture")}>
        {prop("port")}<Calendar s={s} date={d.date} accentYear/>
      </div>{prop("compass")}
    </div>],
    COUNTDOWN:[s.clock,<Countdown key="countdown" s={s} fitDigits start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo&&d.countdown!=="До нашей встречи")}
      background={i=>"url("+art+"pier/flag"+i+".webp)"} headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>],
    TIMELINE:[s.program,<><h2 {...part("TIMELINE","title")}>{heading("TIMELINE","Программа дня")}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <div><ProgramIcon theme="sea" layout={layout} icon={icon} title={title}/></div>
        <span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}</ol>
    </>],
    DRESS_CODE:[s.dress,<>{illustration("ribbon",s.ribbon)}
      <div className={s.samples}>
        <h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}</h2>
        {!!dress.colors.length&&<>
          <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>
          <div {...part("DRESS_CODE","picture")}><div className={s.knots} style={{"--n":dress.colors.length} as CSSProperties}>
            {dress.colors.map((tone,i)=><Knot key={i} tone={tone} index={i}/>)}
          </div></div>
        </>}
      </div>
      {dress.photos.map((src,i)=><figure key={i}><Image className={s.look} unoptimized width={540} height={860} src={src} alt={"Пример образа "+(i+1)}/>{prop("cabin",s.brass)}</figure>)}
    </>],
    GALLERY:[s.story,<StoryGallery key="story" invitation={d} layout={layout} demo={demo}>
      <div className={s.book+" "+(spread?s.spread:s.page)+(long?" "+s.long:"")}>
        <div className={s.storyCopy}><h2 {...part("GALLERY","title")}>{heading("GALLERY","Наша история")}</h2>
          {storyText&&<>{sail}<p data-story="" {...part("GALLERY","copy")}>{storyText}</p></>}
        </div>
        {!!gallery.length&&<Album photos={gallery} layout={layout}/>}
      </div>
    </StoryGallery>],
    MAP:[s.place,<>{venue.photo&&<div className={s.venue} {...part("MAP","picture")}>
      <Image data-venue-photo="" unoptimized className={s.deck} src={venue.photo} width={878} height={720} alt="Фото площадки"/>
      {prop("veranda")}</div>}
      <div className={s.address}>{!venue.photo&&illustration("wheel",s.wheel)}
        <h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>
        <h3 {...part("MAP","caption")}>{venue.name||"Место уточняется"}</h3>
        <p {...part("MAP","copy")}>{venue.address||"Адрес сообщим позже"}</p>
        <div {...part("MAP","action")}>{map}</div>
      </div>
    </>],
    TRANSFER:[s.transfer,<><div className={s.meet}>
      <h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>
      {travel.time&&<time {...part("TRANSFER","caption")}>{travel.time}</time>}
      <div {...part("TRANSFER","copy")}>{travel.from&&<strong>{travel.from}</strong>}{travel.details&&<p>{travel.details}</p>}</div>
    </div>{route}</>],
    WISHLIST:[s.wish,<div className={s.post} key="post">
      <div className={s.stamp}>{illustration("boat")}<svg viewBox="0 0 140 70" aria-hidden="true">
        {[10,20,30,40].map(y=><path key={y} d={"M3 "+y+"q18 -8 34 0t34 0t34 0t31 0"} fill="none" stroke="currentColor"/>)}
      </svg></div>
      <h2 {...part("WISHLIST","title")}>{heading("WISHLIST","Наши пожелания")}</h2>
      <div {...part("WISHLIST","copy")}>{wishes.text&&<p>{wishes.text}</p>}{wishes.flowers&&<p>{wishes.flowers}</p>}
        {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}
      </div>{illustration("letter",s.letter)}
    </div>],
    COORDINATOR:[s.host,<>{contact.photo&&<div className={s.buoy} {...part("COORDINATOR","picture")}>
      <Image className={s.face} src={contact.photo} alt={contact.name} width={300} height={300} unoptimized/>{illustration("buoy")}
    </div>}
      <div className={s.contact}><small {...part("COORDINATOR","title")}>{heading("COORDINATOR",contact.role)}</small>
        <h2 {...part("COORDINATOR","caption")}>{contact.name}</h2>
        <ContactActions className={s.actions} contact={contact} demo={demo}/>
      </div>
    </>],
    FAQ:[s.faq,<><div><h2 {...part("FAQ","title")}>{heading("FAQ","Вопросы и ответы")}</h2>
      {d.faq.map(({question,answer},i)=><details key={i} open={demo&&i===0}>
        <summary {...part("FAQ","caption")}>{question||"Вопрос"}</summary>
        <p {...part("FAQ","copy")}>{answer||"Ответ появится позже"}</p>
      </details>)}</div>{illustration("bay")}</>],
    RSVP:[s.reply,<div key="reply" className={s.form}>
      {prop("stud")}<h2 {...part("RSVP","title")}>{heading("RSVP",d.question)}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      <div className={s.answers} {...part("RSVP","copy")}>{reply}</div>
    </div>],
  };
  return <article ref={blockSpacing(layout)} className={s.invite+" "+root} data-invitation-theme="EDITORIAL" data-edition="sea" data-pier="" lang="ru">
    {!rehearsal&&(thanks?
      <section data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} id={prefix+"POST_WEDDING"} className={s.after}>
        {portrait&&<div className={s.mem} {...part("POST_WEDDING","picture")}>
          <Image unoptimized loading="eager" className={s.memory} width={800} height={900} alt="Свадебная фотография" src={portrait.url}/>{prop("stud")}
        </div>}
        <div><h2 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}</h2>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait&&thanks.url&&<a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}
          {portrait&&demo&&<DemoAlbum photos={exampleAlbum}/>}
        </div>{extras("POST_WEDDING")}
      </section>:
      <section data-vowly-block="HERO" {...sheet("HERO")} id={prefix+"HERO"} className={s.hero} data-wide-name={wideName}>
        {portrait?<div className={s.film} {...part("HERO","strip")}>
          <div className={s.photo}><PortraitLayer photo={portrait} demo={demo}/><PortraitLayer photo={d.mobilePortrait??portrait} mobile demo={demo}/></div>
          {prop("canvas")}{prop("luff")}
        </div>:<div className={s.blank}>{illustration("boat")}</div>}
        <div className={s.mast}>
          <small {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</small>
          <h1 {...part("HERO","names")}><Names s={s} couple={couple} fluid/></h1>
        </div>
        <div className={s.shore}>{illustration("boat",s.yacht)}{illustration("beacon",s.light)}</div>
        {choose&&<button type="button" className={s.choose} onClick={choose}>Пример фото</button>}
        {extras("HERO")}{edit?.("HERO")}
      </section>)}
    {order.map(code=><section key={code} {...sheet(code)} className={chapters[code][0]} data-vowly-block={code} id={prefix+code}>
      {chapters[code][1]}{extras(code)}{edit?.(code)}
    </section>)}
    {!rehearsal&&!thanks&&!d.hideFooter&&<footer data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"} className={s.end} data-wide-name={wideName}>
      {d.footerPhoto&&<Image data-footer-photo="" unoptimized className={s.last} {...part("FOOTER","picture")} src={d.footerPhoto} alt="Фото пары" width={880} height={670}/>}
      <h2 {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>
      <p {...part("FOOTER","caption")}><Names s={s} couple={couple} fluid/></p>
      {illustration("gulls",s.flight)}<div className={s.tide}/>
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal&&d.signature!==undefined&&<Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
