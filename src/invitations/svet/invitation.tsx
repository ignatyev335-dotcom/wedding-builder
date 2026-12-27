"use client";

import { blockSpacing } from "../block-spacing";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { StudioChapter as Chapter, Portrait, StudioPresentation as Presentation } from "../contract";
import { Album, Calendar, Countdown, Names } from "../interactive-scenes";
import { ProgramIcon } from "../program-icon";
import { SvetDrawing } from "./drawing";
import { Palette } from "./glass";
import { ContactActions } from "../contact-actions";
import s from "./svet.module.css";

function PortraitFrame({photo,phone,layer}:{layer?:React.HTMLAttributes<HTMLDivElement>;photo:Portrait; phone?:Portrait}) {
  const frame=(image:Portrait, className:string)=>
    <div {...layer} className={className}>
      <Image src={image.url} alt="Фото пары" fill unoptimized loading="eager"
        style={{objectFit:image.fit,objectPosition:image.position,transformOrigin:image.position,transform:"scale("+image.zoom+")"}}/>
    </div>;
  return <>{frame(photo,s.wide)}{frame(phone??photo,s.mobile)}</>;
}

function accent(text:string) {
  const match=text.match(/^(.+?)(\s+|(?=-))([^\s]+)$/);
  return match ? <>{match[1]}{match[2]}<i>{match[3]}</i></> : <i>{text}</i>;
}

function salutation(text:string) {
  const match=text.match(/^(Дорогие|Дорогая|Дорогой|Уважаемые|Уважаемая|Уважаемый)\s+(.+)$/i);
  return match ? <>{match[1]} <br/><i>{match[2]}</i></> : accent(text);
}

export function SvetInvitation({invitation:d,layout,edit,prefix,demo,reply,map,rehearsal,exampleAlbum}:Presentation & {exampleAlbum?:string[]}) {
  const {part,words,sheet,extras,root}=designLayers(layout,d.portrait?1:0);
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  const title=(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN"|"CALENDAR">,fallback:string)=>
    words(code,"title",accent(h?.[code]||fallback),!demo && !!h?.[code]);
  const back=travel.time && travel.details.match(/^((?:[01]\d|2[0-3]):[0-5]\d)\s*[·-]\s*(.+)$/);
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.hi}>
      <div>
        <h2 {...part("WELCOME","title")}>{words("WELCOME","title",salutation(d.greeting),!demo && d.greeting!=="Дорогие гости!")}</h2>
        <p {...part("WELCOME","copy")}>{d.message}</p>
      </div>
    </div>,
    CALENDAR:<div className={s.dates}>
      <Calendar layer={part("CALENDAR","picture")} date={d.date} s={s}/>
    </div>,
    COUNTDOWN:<div className={s.evening}>
      <Countdown headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")} start={d.startsAt} title={words("COUNTDOWN","title",accent(d.countdown),!demo && d.countdown!=="До нашей встречи")} s={s}/>
    </div>,
    GALLERY:<div className={s.story} data-photos={d.gallery.length>0}>
      <Album layout={layout} photos={d.gallery} text={d.storyText} title={title("GALLERY","Наша история")} s={s}/>
    </div>,
    TIMELINE:<div className={s.plan}>
      <div>
        <h2 {...part("TIMELINE","title")}>{title("TIMELINE","Программа дня")}</h2>
        <ol className={s.line}>{d.schedule.map(({title,time,icon},i)=><li className={s.row} key={i}>
          <time {...part("TIMELINE","caption",i)}>{time}</time>
          <b aria-hidden="true"/>
          <ProgramIcon layout={layout} theme="svet" title={title} icon={icon} size={24}/>
          <span {...part("TIMELINE","copy",i)}>{title}</span>
        </li>)}</ol>
      </div>
    </div>,
    MAP:<div className={s.hall}>
      {venue.photo && <div className={s.arch} {...part("MAP","picture")}>
        <Image data-venue-photo="" unoptimized src={venue.photo} width={760} height={780} alt="Место встречи"/>
      </div>}
      <div>
        <h2 {...part("MAP","title")}>{title("MAP","Место встречи")}</h2>
        {venue.name && <h3 {...part("MAP","caption")}>{venue.name}</h3>}
        <p {...part("MAP","copy")}>{venue.address}</p>
        {map && <div {...part("MAP","action")}>{map}</div>}
      </div>
    </div>,
    TRANSFER:<div className={s.transfer}>
      <div className={s.drive} aria-hidden="true"/>
      <div>
        <h2 {...part("TRANSFER","title")}>{title("TRANSFER","Трансфер")}</h2>
        <div {...part("TRANSFER","copy")}>
          <div className={s.route}>
            {travel.time && <b>{travel.time}</b>}
            {back && <><em/><b>{back[1]}</b></>}
          </div>
          <div className={s.explain}>
            <p>{travel.from}</p>{back && <p>{back[2]}</p>}
          </div>
          {!back && travel.details && <p>{travel.details}</p>}
        </div>
      </div>
    </div>,
    DRESS_CODE:<div className={s.dress}>
      <h2 {...part("DRESS_CODE","title")}>{title("DRESS_CODE","Дресс-код")}</h2>
      {!!dress.colors.length && <>
        <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>
        <Palette colors={dress.colors} layer={part("DRESS_CODE","picture")}/>
      </>}
      <div className={s.looks}>
        {dress.photos.map((src,i)=><figure key={i}>
          <Image unoptimized src={src} width={880} height={880} alt={"Пример наряда "+(i+1)}/>
        </figure>)}
      </div>
    </div>,
    WISHLIST:<div className={s.note}>
      <div className={s.post}>
        <h2 {...part("WISHLIST","title")}>{title("WISHLIST","Пожелания")}</h2>
        <div {...part("WISHLIST","copy")}>
          {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
          {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
        </div>
      </div>
    </div>,
    COORDINATOR:<div className={s.contact}>
      {c.photo && <div {...part("COORDINATOR","picture")} className={s.frame}>
        <Image className={s.person} unoptimized src={c.photo} width={433} height={375} alt=""/>
      </div>}
      <div>
        <h2 {...part("COORDINATOR","title")}>{words("COORDINATOR","title",h?.COORDINATOR||c.role||"Координатор",!demo && !!h?.COORDINATOR)}</h2>
        {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
        <h3 {...part("COORDINATOR","caption")}>{c.name}</h3>
        <ContactActions className={s.action} call={<SvetDrawing icon="phone" size={24}/>} message={<SvetDrawing icon="message" size={24}/>} demo={demo} contact={c}/>
      </div>
    </div>,
    FAQ:<div className={s.faq}><div>
      <h2 {...part("FAQ","title")}>{title("FAQ","Вопросы и ответы")}</h2>
      {d.faq.map((q,i)=><details key={i} open={demo && i===0}>
        <summary {...part("FAQ","caption")}>{q.question}</summary><p {...part("FAQ","copy")}>{q.answer}</p>
      </details>)}
    </div></div>,
    RSVP:<div className={s.reply}><div className={s.paper}>
      <h2 {...part("RSVP","title")}>{title("RSVP","Вы будете с нами?")}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {layout ? <div {...part("RSVP","copy")}>{reply}</div> : reply}
    </div></div>,
  };
  const page=(code:Chapter)=><section key={code} className={s.chapter} data-vowly-block={code} {...sheet(code)} id={prefix+code}>
    {code==="GALLERY" ? <StoryGallery invitation={d} layout={layout} demo={demo}>{chapters[code]}</StoryGallery> : chapters[code]}{extras(code)}{edit?.(code)}
  </section>;
  const rows=order.map(page);
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="svet" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} data-photo={!!portrait} id={prefix+"POST_WEDDING"}>
        {portrait && <Image {...part("POST_WEDDING","picture")} unoptimized loading="eager" src={portrait.url} width={1100} height={600} alt="Свадебная фотография"/>}
        <div><h1 {...part("POST_WEDDING","title")}>{words("POST_WEDDING","title",h?.POST_WEDDING||<>Спасибо,<br/><i>что были рядом!</i></>,!demo && !!h?.POST_WEDDING)}</h1><p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом ↗</a>}
        {portrait && demo && exampleAlbum && <details>
          <summary>Смотреть альбом</summary><div className={s.examples}>
            {exampleAlbum.map((url,i)=><Image key={i} src={url} alt={"Фото "+(i+1)} width={700} height={700} unoptimized/>)}
          </div>
        </details>}</div>{extras("POST_WEDDING")}
      </section> :
      <section className={s.intro} data-vowly-block="HERO" {...sheet("HERO")} data-photo={!!portrait} id={prefix+"HERO"}>
        {portrait && <PortraitFrame layer={part("HERO","strip")} photo={portrait} phone={d.mobilePortrait}/>}
        <div className={s.titles}><p {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</p><h1 {...part("HERO","names")}><Names s={s} couple={couple}/></h1></div>
        {extras("HERO")}{edit?.("HERO")}
      </section>)}
    {rows}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.night} data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"}>
      <div className={s.goodbye}><h2 {...part("FOOTER","title")}>{words("FOOTER","title",<i>{h?.FOOTER||"До встречи!"}</i>,!demo && !!h?.FOOTER)}</h2><Names layer={part("FOOTER","caption")} s={s} couple={couple}/></div>
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
