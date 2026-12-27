"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { blockSpacing } from "../block-spacing";
import { ContactActions } from "../contact-actions";
import type { StudioChapter as Chapter, StudioPresentation as Presentation } from "../contract";
import { useGalleryFrame } from "../gallery-frame";
import { Calendar, Countdown, DemoAlbum, Names } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { StoryGallery } from "../story-gallery";
import { CoverArt, PortraitWindow } from "./cover";
import s from "./iris.module.css";

const glass = {
  bud:[696,636],
  casement:[840,1530],
  dawn:[1536,702],
  fold:[1275,425],
  round:[775,800],
  sill:[1260,354],
  stamen:[462,317],
  stand:[970,1315],
  evening:[1536,1024],
};
const botanical = {
  garden:[1536,1024],
  bell:[481,124],
  bloom:[324,488],
  petal:[202,423],
  curl:[533,69],
  window:[627,565],
  travel:[288,195],
  letter:[288,190],
  leaves:[489,104],
  flowers:[243,288],
  fan:[560,200],
  pavilion:[629,595],
};
function art(name:keyof typeof glass | keyof typeof botanical, className?:string) {
  const [width,height]={...glass,...botanical}[name];
  const folder=name in glass?"iris":"orangerie";
  return <Image alt="" unoptimized src={"/invitations/"+folder+"/"+name+".webp"} width={width} height={height} className={className}/>;
}

function Palette({colors}:{colors:string[]}) {
  const count=colors.length;
  const step=Math.min(35,154/Math.max(1,count-1));
  return <div className={s.palette} data-size={count}>
    {colors.map((color,i)=><div key={i} role="img" aria-label={"Оттенок "+(i+1)} className={s.glass}
      style={{"--tone":color,"--deg":(i-(count-1)/2)*step+"deg"} as CSSProperties}>{art("petal")}</div>)}
    {art("stamen",s.jewel)}
  </div>;
}

function Album({invitation:{gallery:photos,storyText},layout}:Pick<Presentation,"invitation"|"layout">) {
  const {part}=designLayers(layout);
  const {index,select,frame}=useGalleryFrame(photos.length);
  const start=useRef<[number,number] | null>(null);
  const step=(by:number)=>select((index+by+photos.length)%photos.length);
  const label=(n:number)=>String(n).padStart(2,"0");
  return <div className={s.storybody} data-single={!photos.length || !storyText || undefined}>
    {!!photos.length && <div className={s.album} {...part("GALLERY","picture")}>
      <div className={s.front} onTouchStart={e=>{start.current=[e.touches[0].clientX,e.touches[0].clientY]}}
        onTouchCancel={()=>{start.current=null}}
        onTouchEnd={e=>{
          if (!start.current) return;
          const dx=start.current[0]-e.changedTouches[0].clientX;
          if (Math.abs(dx)>Math.max(38,Math.abs(start.current[1]-e.changedTouches[0].clientY))) step(Math.sign(dx));
          start.current=null;
        }}>
        <Image data-story-frame="" unoptimized src={photos[index]} width={900} height={900} alt={"Кадр "+(index+1)} style={frame(index)}/>
        {art("bud",s.corner)}
      </div>
      {photos.length>1 && <>
        <div className={s.folio}>
          <button type="button" aria-label="Предыдущий кадр" onClick={()=>step(-1)}><ArrowLeft/></button>
          <span aria-live="polite">{label(index+1)} / {label(photos.length)}</span>
          <button type="button" aria-label="Следующий кадр" onClick={()=>step(1)}><ArrowRight/></button>
        </div>
        <div className={s.thumbnails}>{photos.map((src,i)=>
          <button type="button" key={i} aria-pressed={i===index} onClick={()=>select(i)}>
            <Image unoptimized width={100} height={100} style={frame(i)} src={src} alt={"Кадр "+(i+1)}/>
          </button>)}</div>
      </>}
    </div>}
    {storyText && <div className={s.storytext}><p data-story="" {...part("GALLERY","copy")}>{storyText}</p>{art("flowers",s.bunch)}</div>}
  </div>;
}

export function IrisInvitation({invitation:d,layout,edit,prefix,demo,reply,map,rehearsal,exampleAlbum}:
  Presentation & {exampleAlbum?:string[]}) {
  const {headings:h,contact,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const {part,sheet,words,extras,root}=designLayers(layout,portrait?1:0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN"|"CALENDAR">|"FOOTER"|"POST_WEDDING",fallback:string) {
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }
  const greeting=words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!");
  const chapters:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.welcome,<>
      <div className={s.salute} data-long={typeof greeting!=="string" || greeting.length>21 || undefined}>
        <h2 {...part("WELCOME","title")}>{greeting}</h2>{art("dawn",s.dawn)}
      </div>
      <p {...part("WELCOME","copy")}>{d.message}</p>{art("garden",s.panorama)}
    </>],
    CALENDAR:[s.date,<Calendar key="calendar" s={s} date={d.date} layer={part("CALENDAR","picture")}/>],
    COUNTDOWN:[s.chimes,<Countdown key="timer" s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo)}
      headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>],
    TIMELINE:[s.program,<>
      {art("bell",s.bell)}<h2 {...part("TIMELINE","title")}>{heading("TIMELINE","Программа дня")}</h2>
      <div className={s.listing}>{art("stand",s.stand)}
        <ol className={s.schedule}>{d.schedule.map(({title,time,icon},i)=><li className={s.event} key={i}>
          <time {...part("TIMELINE","caption",i)}>{time}</time>
          <div className={s.token}><ProgramIcon theme="iris" layout={layout} title={title} icon={icon}/></div>
          <span {...part("TIMELINE","copy",i)}>{title}</span>
        </li>)}</ol>
      </div>{art("sill",s.sill)}
    </>],
    DRESS_CODE:[s.dress,<>
      <h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}</h2>
      {!!dress.colors.length && <>
        <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>
        <div className={s.prism} {...part("DRESS_CODE","picture")}><Palette colors={dress.colors}/>{art("bloom",s.bloom)}</div>
      </>}
      {!!dress.photos.length && <div className={s.outfits}>{dress.photos.map((src,i)=>
        <div key={i}><Image unoptimized className={s.look} src={src} width={480} height={900} alt={"Пример наряда "+(i+1)}/>
          {art("casement",s.crown)}</div>)}</div>}
    </>],
    GALLERY:[s.story,<StoryGallery key="story" invitation={d} layout={layout} demo={demo}>
      <div className={s.crest}>{art("curl")}</div><h2 {...part("GALLERY","title")}>{heading("GALLERY","Наша история")}</h2>
      <Album invitation={d} layout={layout}/>
    </StoryGallery>],
    MAP:[s.venue,<>
      <div className={s.casement}>{venue.photo ? <>
        <Image {...part("MAP","picture")} data-venue-photo="" className={s.hall} unoptimized src={venue.photo} width={860} height={640} alt="Место встречи"/>
        {art("window",s.window)}
      </>:art("pavilion",s.building)}</div>
      <div className={s.where}><h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>
        {venue.name && <h3 {...part("MAP","caption")}>{venue.name}</h3>}
        {venue.address && <p {...part("MAP","copy")}>{venue.address}</p>}
        {map && <div {...part("MAP","action")}>{map}</div>}
      </div>
    </>],
    TRANSFER:[s.transfer,<>
      <div className={s.trip}>{art("travel",s.bus)}
        {travel.time && <div className={s.line}><i/><time>{travel.time}</time><i/></div>}
      </div>
      <div className={s.route}><h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>
        {travel.from && <h3 {...part("TRANSFER","caption")}>{travel.from}</h3>}
        {travel.details && <p {...part("TRANSFER","copy")}>{travel.details}</p>}
      </div>
    </>],
    WISHLIST:[s.wish,<div key="letter" className={s.station}><div className={s.letter}>
      {art("letter",s.mail)}<h2 {...part("WISHLIST","title")}>{heading("WISHLIST","Пожелания")}</h2>
      <div {...part("WISHLIST","copy")}>
        {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
        {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}
      </div>{art("leaves",s.leafnote)}
    </div></div>],
    COORDINATOR:[s.host,<>
      <h2 {...part("COORDINATOR","title")}>{heading("COORDINATOR",contact.role||"Координатор")}</h2>
      {h?.COORDINATOR && h.COORDINATOR!==contact.role && contact.role && <p>{contact.role}</p>}
      {contact.text && <p data-coordinator-text="" {...part("COORDINATOR","copy")}>{contact.text}</p>}
      <div className={s.call}>
        {contact.photo && <div className={s.cameo}>
          <Image unoptimized className={s.person} {...part("COORDINATOR","picture")} src={contact.photo} alt="" width={400} height={400}/>
          {art("round",s.mount)}
        </div>}
        <div className={s.contact}><h3 {...part("COORDINATOR","caption")}>{contact.name}</h3>
          <ContactActions className={s.actions} contact={{...contact,text:undefined}} demo={demo}/>
        </div>
      </div>
    </>],
    FAQ:[s.faq,<>
      {art("fold",s.fold)}
      <div className={s.faqcontent}><h2 {...part("FAQ","title")}>{heading("FAQ","Вопросы и ответы")}</h2>
        {d.faq.map(({question,answer},i)=><details key={i} open={demo && i===0}>
          <summary className={s.ask} {...part("FAQ","caption")}>{question}</summary><p {...part("FAQ","copy")}>{answer}</p>
        </details>)}
      </div>
    </>],
    RSVP:[s.rsvp,<div key="reply" className={s.answer}>
      {art("fan",s.finial)}<h2 {...part("RSVP","title")}>{heading("RSVP","Вы с нами?")}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      <div className={s.answers} {...part("RSVP","copy")}>{reply}</div>
    </div>],
  };
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="iris" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.post} {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        <PortraitWindow portrait={portrait} mobilePortrait={d.mobilePortrait} after layout={layout}/>
        <div className={s.thanks}>
          <h2 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}</h2>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Посмотреть фотографии ↗</a>}
          {portrait && demo && <DemoAlbum photos={exampleAlbum}/>}
          <div className={s.signature}>{couple.filter(Boolean).join(" и ")}</div>{art("leaves",s.signend)}
        </div>{extras("POST_WEDDING")}
      </section> :
      <section className={s.hero} {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"}>
        <CoverArt couple={couple} portrait={portrait} mobilePortrait={d.mobilePortrait} layout={layout}/>{edit?.("HERO")}
      </section>)}
    {order.map(code=><section key={code} {...sheet(code)} className={chapters[code][0]} data-vowly-block={code} id={prefix+code}>
      {chapters[code][1]}{extras(code)}{edit?.(code)}
    </section>)}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.fin} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <div className={s.farewell}><h2 {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>
        <Names layer={part("FOOTER","caption")} s={s} couple={couple}/></div>
      {art("evening",s.lastview)}{extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
