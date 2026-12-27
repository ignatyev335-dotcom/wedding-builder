"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { blockSpacing } from "../block-spacing";
import { ContactActions } from "../contact-actions";
import type { StudioChapter as Chapter, Portrait, StudioPresentation as Presentation } from "../contract";
import { useGalleryFrame } from "../gallery-frame";
import { Calendar, Countdown, DemoAlbum, Names } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { StoryGallery } from "../story-gallery";
import s from "./lab.module.css";

const dimensions = {
  "art-camera":[1260,920], "art-counter":[1610,597], "art-ride":[850,390], "art-pair":[710,760],
  "art-heart":[650,605], "art-bind":[182,266], "art-flash":[550,550], "art-bolt":[190,190],
  lip:[502,502], clip:[502,502], star:[502,502], pin:[502,502], lily:[502,502],
};

function art(name:keyof typeof dimensions, className?:string) {
  const [width,height]=dimensions[name];
  return <Image alt="" className={className} unoptimized src={"/invitations/flash/"+name+".webp"} width={width} height={height}/>;
}

function stroke(className:string, path:string) {
  return <svg viewBox="0 0 200 100" className={s.sketch+" "+className} aria-hidden="true"><path d={path}/></svg>;
}

const underline=stroke(s.underline,"M7 68Q78 48 190 58 M15 71Q97 55 179 56 M60 70Q111 60 162 65");
const pointer=stroke(s.pointer,"M10 19C55 92 126 80 188 41M158 36 189 40 177 68");
const cross=stroke(s.cross,"M37 9Q30 56 4 57Q31 54 36 94Q36 55 68 55Q36 51 37 9M96 4L94 39M78 20L110 22M74 63L71 88M57 75L85 74");
const heart=stroke(s.scribble,"M101 93Q32 37 49 16Q63 0 98 32 Q127 -2 142 16 Q163 39 104 90L88 73");

function Film({invitation:{gallery:photos},layout}:Pick<Presentation,"invitation"|"layout">) {
  const {part}=designLayers(layout);
  const {index,select,frame}=useGalleryFrame(photos.length);
  const start=useRef<[number,number] | null>(null);
  const strip=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const rail=strip.current;
    const target=rail?.children[index] as HTMLElement | undefined;
    if(rail && target) rail.scrollTop=target.offsetTop+(target.clientHeight-rail.clientHeight)/2;
  },[index,photos]);
  if(!photos.length)return null;
  const step=(by:number)=>select((index+by+photos.length)%photos.length);
  const label=(n:number)=>String(n).padStart(2,"0");
  return <div className={s.shots} {...part("GALLERY","picture")}>
    <div className={s.album}>
      <div className={s.print} onTouchStart={e=>{start.current=[e.touches[0].clientX,e.touches[0].clientY]}}
        onTouchCancel={()=>{start.current=null}}
        onTouchEnd={e=>{
          if (!start.current) return;
          const dx=start.current[0]-e.changedTouches[0].clientX;
          if (Math.abs(dx)>Math.max(38,Math.abs(start.current[1]-e.changedTouches[0].clientY))) step(Math.sign(dx));
          start.current=null;
        }}>
        <Image data-story-frame="" className={s.active} unoptimized src={photos[index]} width={800} height={1000} alt={"Кадр "+(index+1)} style={frame(index)}/>
        {art("clip",s.clip)}
      </div>
      {photos.length>1 && <div className={s.strip} ref={strip}>
        {photos.map((src,i)=><button type="button" aria-label={"Снимок "+(i+1)} key={i} aria-pressed={i===index} onClick={()=>select(i)}>
          <Image unoptimized width={120} height={120} style={frame(i)} src={src} alt=""/>
        </button>)}
      </div>}
    </div>
    {photos.length>1 && <div className={s.step}>
      <button type="button" aria-label="Предыдущий кадр" onClick={()=>step(-1)}><ArrowLeft/></button>
      <span aria-live="polite">{label(index+1)} / {label(photos.length)}</span>
      <button type="button" aria-label="Следующий кадр" onClick={()=>step(1)}><ArrowRight/></button>
    </div>}
  </div>;
}

function Print({photo,mobile}:{photo:Portrait;mobile?:boolean}) {
  return <Image className={s.lead+" "+(mobile?s.mobile:s.wide)} alt="Фото пары" loading="eager" unoptimized
    width={1000} height={1120} src={photo.url} style={{objectFit:photo.fit,objectPosition:photo.position,
      transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

export function LabInvitation({invitation:d,layout,prefix,map,reply,edit,rehearsal,demo,exampleAlbum,choose}:
  Presentation & {choose?:()=>void;exampleAlbum?:string[]}) {
  const {headings:h,contact,venue,travel,dress,wishes,thanks,couple,portrait}=d;
  const {part,words,sheet,extras,root}=designLayers(layout,portrait?1:0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN"|"CALENDAR">|"FOOTER"|"POST_WEDDING",fallback:ReactNode) {
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }
  const greeting=words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!");
  const count=dress.colors.length;
  const step=Math.min(31,157/Math.max(1,count-1));
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  const chapters:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.hello,<div className={s.envelope} key="letter">
      {art(portrait?"art-pair":"art-heart",s.pin)}
      <h2 {...part("WELCOME","title")} className={typeof greeting!=="string"||greeting.length>25?s.long:undefined}>
        {typeof greeting==="string"?greeting.replace(/^(Дорогие|Уважаемые) /,"$1\n"):greeting}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
    </div>],
    CALENDAR:[s.date,<div key="calendar" className={s.calendar} {...part("CALENDAR","picture")}>
        <Calendar accentYear s={s} date={d.date}/>
        <div className={s.bind}>{Array.from({length:9},(_,i)=><span key={i}>{art("art-bind")}</span>)}</div>
        {art("art-heart",s.heart)}
    </div>],
    COUNTDOWN:[s.clock,<Countdown key="countdown" fitDigits s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown!=="До нашей встречи")}
        headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>],
    GALLERY:[s.story,<StoryGallery key="story" invitation={d} layout={layout} demo={demo}>
      <div className={s.history}><h2 {...part("GALLERY","title")}>{heading("GALLERY","Наша история")}{underline}</h2>
        {d.storyText && <p data-story="" {...part("GALLERY","copy")}>{d.storyText}</p>}
      </div>
      <Film invitation={d} layout={layout}/>
    </StoryGallery>],
    TIMELINE:[s.program,<>
      <div className={s.proghead}><h2 {...part("TIMELINE","title")}>{heading("TIMELINE",<>Программа<br/>дня</>)}</h2>
        {!h?.TIMELINE && art("art-flash",s.bolt)}</div>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <div><ProgramIcon layout={layout} title={title} icon={icon} theme="flash"/></div>
        <span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}</ol>
    </>],
    DRESS_CODE:[s.dress,<>
      <div className={s.samples}><h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}{underline}</h2>
        {count>0 && <>
          <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>
          <div {...part("DRESS_CODE","picture")}><div className={s.swatches} style={{"--qty":count} as CSSProperties}>
            {dress.colors.map((tone,i)=><i key={i} role="img" aria-label={"Оттенок "+(i+1)}
              style={{"--tone":tone,"--deg":((i-(count-1)/2)*step)+"deg"} as CSSProperties}/>)}
            {art("art-bolt")}
          </div></div>
        </>}
      </div>
      {!!dress.photos.length && <div className={s.outfits}>{dress.photos.map((src,i)=>
        <figure key={i}><Image unoptimized src={src} width={480} height={900} alt={"Пример наряда "+(i+1)}/></figure>)}</div>}
    </>],
    MAP:[s.place,<>
      {venue.photo && <div className={s.land} {...part("MAP","picture")}>
        <Image unoptimized data-venue-photo="" src={venue.photo} width={868} height={700} alt="Фото площадки"/>{art("pin",s.safety)}
      </div>}
      <div className={s.map}><h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>
        <h3 {...part("MAP","caption")}>{venue.name||"Место уточняется"}</h3>
        <p {...part("MAP","copy")}>{venue.address||"Адрес сообщим позже"}</p><div {...part("MAP","action")}>{map}</div>
      </div>
    </>],
    TRANSFER:[s.transfer,<div key="ride" className={s.stub}>
      <div className={s.ride}>{art("art-ride")}{travel.time && <time {...part("TRANSFER","caption")}>{travel.time}</time>}</div>
      <div className={s.meet}><h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>
        <div {...part("TRANSFER","copy")}>{travel.from && <h3>{travel.from}</h3>}{travel.details && <p>{travel.details}</p>}</div>
      </div>
    </div>],
    WISHLIST:[s.wish,<>
      <div className={s.snap}>{art("art-camera",s.cam)}{pointer}</div>
      <div className={s.wishes}><h2 {...part("WISHLIST","title")}>{heading("WISHLIST","Наши пожелания")}{underline}</h2>
        <div {...part("WISHLIST","copy")}>{wishes.text && <p>{wishes.text}</p>}{wishes.flowers&&<p>{wishes.flowers}</p>}
          {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}
        </div>
      </div>
    </>],
    COORDINATOR:[s.host,<>
      {contact.photo && <figure className={s.cameo} {...part("COORDINATOR","picture")}>
        <Image className={s.portrait} unoptimized src={contact.photo} alt="" width={400} height={500}/>{art("star",s.star)}
      </figure>}
      <div className={s.contact}><div className={s.sub} {...part("COORDINATOR","title")}>{heading("COORDINATOR",contact.role||"Координатор")}</div>
        <h2 {...part("COORDINATOR","caption")}>{contact.name}</h2>
        {contact.text && <p data-coordinator-text="" {...part("COORDINATOR","copy")}>{contact.text}</p>}
        <ContactActions className={s.acts} contact={{...contact,text:undefined}} demo={demo}/>
      </div>
    </>],
    FAQ:[s.faq,<>
      <div><h2 {...part("FAQ","title")}>{heading("FAQ",<>Вопросы<br/>и ответы</>)}</h2>{art("lily",s.lily)}</div>
      <div className={s.faqList}>{d.faq.map(({question,answer},i)=><details key={i} open={demo && i===0}>
        <summary {...part("FAQ","caption")}>{question||"Вопрос"}</summary>
        <p {...part("FAQ","copy")}>{answer||"Ответ появится позже"}</p>
      </details>)}</div>
    </>],
    RSVP:[s.answer,<div key="reply" className={s.rsvp}>
      {art("art-pair",s.tab)}<h2 {...part("RSVP","title")}>{heading("RSVP",d.question)}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      <div className={s.answers} {...part("RSVP","copy")}>{reply}</div>
    </div>],
  };
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="flash" data-lab="" data-color={d.colorPhotos||undefined} lang="ru">
    {!rehearsal && (thanks ?
      <section data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} id={prefix+"POST_WEDDING"} className={s.after}>
        {portrait && <div className={s.print} {...part("POST_WEDDING","picture")}>
          <Image unoptimized loading="eager" width={800} height={1000} alt="Свадебная фотография" src={portrait.url}/>{art("clip",s.clip)}
        </div>}
        <div className={s.thanks}><h2 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}{underline}</h2>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a className={s.open} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}
          {portrait && demo && <DemoAlbum photos={exampleAlbum}/>}
        </div>{extras("POST_WEDDING")}
      </section> :
      <section data-vowly-block="HERO" {...sheet("HERO")} id={prefix+"HERO"} className={s.hero+" "+(!portrait?s.plain:"")}>
        {portrait ? <div className={s.scene} {...part("HERO","strip")}>
          <div className={s.crop}><Print photo={portrait}/><Print photo={d.mobilePortrait??portrait} mobile/></div>
          <span className={s.tear}/>{art("lip",s.kiss)}
        </div> : <div className={s.badge}>{art("art-pair")}</div>}
        <div className={s.type}><div className={s.sub} {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</div>
          <h1 {...part("HERO","names")}><Names s={s} couple={couple}/></h1>{cross}{heart}
        </div>
        {choose && <button className={s.choose} type="button" onClick={choose}>Пример фото</button>}
        {extras("HERO")}{edit?.("HERO")}
      </section>)}
    {order.map(code=><section key={code} {...sheet(code)} className={chapters[code][0]} data-vowly-block={code} id={prefix+code}>
      {chapters[code][1]}{extras(code)}{edit?.(code)}
    </section>)}
    {!rehearsal && !thanks && !d.hideFooter && <footer data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"}>
      <div className={s.last}>
        {d.footerPhoto && <Image data-footer-photo="" unoptimized className={s.goodbye} {...part("FOOTER","picture")} src={d.footerPhoto} alt="Фото пары" width={880} height={800}/>}
        <h2 {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>
      </div>
      <div className={s.sign}><Names layer={part("FOOTER","caption")} s={s} couple={couple}/>{art("lip",s.mark)}</div>
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
