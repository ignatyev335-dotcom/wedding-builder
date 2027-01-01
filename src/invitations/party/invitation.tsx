"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { blockSpacing } from "../block-spacing";
import { ContactActions, ContactName } from "../contact-actions";
import type { StudioChapter as Chapter, StudioPresentation as Presentation } from "../contract";
import { Calendar, Countdown } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { StoryGallery } from "../story-gallery";
import { PartyCover } from "./card";
import s from "./party.module.css";

// Match the 10 x 2.4 Blender strand: y = -0.67 + 1.41 * (x / 4.53)^2.
function pendant(color:string,index:number,total:number):CSSProperties {
  const pitch=Math.min(20.13,80.54/Math.max(1,total-1));
  const x=(index-(total-1)/2)*pitch;
  const depth=18.7-14.1*(x/45.3)**2;
  return {
    "--sample":color,
    width:pitch*.95+"%",left:(50+x)+"%",top:depth/.44+"%",
    transform:"translate(-50%, -12.8%)",
  } as CSSProperties;
}

export function PartyInvitation({invitation:d,edit,prefix,demo,reply,map,rehearsal,exampleAlbum,layout}:
  Presentation & {exampleAlbum?:string[]}) {
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const {part,sheet,words,extras,root}=designLayers(layout,portrait ? 1 : 0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN"|"CALENDAR">|"FOOTER"|"POST_WEDDING",fallback:string) {
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }
  // One 8 x 4 sheet holds all 31 numbered glass hearts, in date order.
  const day = Number(d.date.slice(8,10)) - 1;
  const marker = {"--day-x":(day % 8) * 100 / 7 + "%","--day-y":Math.floor(day / 8) * 100 / 3 + "%"} as CSSProperties;
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.welcome}>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
    </div>,
    CALENDAR:<div className={s.date} style={marker}>
      <Calendar date={d.date} layer={part("CALENDAR","picture")} s={s}/>
    </div>,
    COUNTDOWN:<Countdown s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo)}
      headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>,
    GALLERY:<div className={s.album}>
      <StoryGallery invitation={d} layout={layout} demo={demo} defaultMode="pair">
        <h2 {...part("GALLERY","title")}>{heading("GALLERY","Наша история")}</h2>
        {d.storyText && <p data-story="" {...part("GALLERY","copy")}>{d.storyText}</p>}
      </StoryGallery>
    </div>,
    TIMELINE:<div className={s.schedule}>
      <h2 {...part("TIMELINE","title")}>{heading("TIMELINE","Программа дня")}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=><li key={i}>
        {icon!=="none" && <span className={s.icon}><ProgramIcon theme="party" size={98} layout={layout} title={title} icon={icon}/></span>}
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}</ol>
    </div>,
    MAP:<div className={s.venue}>
      <h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>
      {venue.photo && <div className={s.loft} {...part("MAP","picture")}>
        <Image data-venue-photo="" unoptimized src={venue.photo} width={760} height={442} alt="Место встречи"/>
      </div>}
      <div className={s.address}>
        <h3 {...part("MAP","caption")}>{venue.name}</h3>
        <p {...part("MAP","copy")}>{venue.address}</p>
        {map && <div {...part("MAP","action")}>{map}</div>}
      </div>
    </div>,
    TRANSFER:<div className={s.transfer}>
      <div className={s.stub} aria-hidden="true"/>
      <div className={s.ride}>
        <h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>
        <div {...part("TRANSFER","copy")}>
          {travel.time && <time>{travel.time}</time>}{travel.from}{travel.details && <p>{travel.details}</p>}
        </div>
      </div>
    </div>,
    DRESS_CODE:<div className={s.dress}>
      {!!dress.colors.length && <div className={s.jewels} {...part("DRESS_CODE","picture")}>
        {dress.colors.map((color,i)=><span key={i} style={pendant(color,i,dress.colors.length)}/>)}
      </div>}
      <h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}</h2>
      {!!dress.colors.length && <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>}
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i)=>
        <span key={i}><Image unoptimized src={src} width={480} height={640} alt={"Образ "+(i+1)}/></span>)}</div>}
    </div>,
    WISHLIST:<div className={s.wishes}>
      <h2 {...part("WISHLIST","title")}>{heading("WISHLIST","Пожелания")}</h2>
      <div {...part("WISHLIST","copy")}>
        {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
        {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
      </div>
    </div>,
    COORDINATOR:<div className={s.host}>
      <h2 {...part("COORDINATOR","title")}>{heading("COORDINATOR",c.role||"Координатор")}</h2>
      <div className={s.badge} {...part("COORDINATOR","picture")}>
        {c.photo && <Image unoptimized width={420} height={420} src={c.photo} alt=""/>}
      </div>
      <div>
        {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
        <h3 {...part("COORDINATOR","caption")}><ContactName>{c.name}</ContactName></h3>
        <ContactActions className={s.contacts} demo={demo} contact={c}
          call={<Image unoptimized width={42} height={42} src="/invitations/party/receiver.webp" alt=""/>}
          message={<Image unoptimized width={42} height={42} src="/invitations/party/letter.webp" alt=""/>}/>
      </div>
    </div>,
    FAQ:<div className={s.faq}>
      <h2 {...part("FAQ","title")}>{heading("FAQ","Вопросы и ответы")}</h2>
      {d.faq.map((q,i)=><details key={i}>
        <summary {...part("FAQ","caption")}>{q.question}</summary><p {...part("FAQ","copy")}>{q.answer}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.reply}>
      <h2 {...part("RSVP","title")}>{heading("RSVP","Вы с нами?")}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      <div {...part("RSVP","copy")}>{reply}</div>
    </div>,
  };

  function chapter(code:Chapter) {
    return <section key={code} {...sheet(code)} className={s.chapter} data-vowly-block={code} id={prefix+code}>
      {chapters[code]}{extras(code)}{edit?.(code)}
    </section>;
  }
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="party" data-portrait={!!portrait} data-color={d.colorPhotos || undefined} lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        {portrait && <div className={s.book} {...part("POST_WEDDING","picture")}>
          <Image unoptimized loading="eager" src={portrait.url} width={850} height={850} alt="Свадебная фотография"/>
        </div>}
        <div className={s.note}>
          <h1 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}</h1>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом ↗</a>}
          {portrait && demo && exampleAlbum && <details><summary>Смотреть альбом</summary><div className={s.looks}>{exampleAlbum.map((url,i)=>
            <Image key={i} src={url} alt={"Фото "+(i+1)} width={700} height={700} unoptimized/>)}</div></details>}
        </div>{extras("POST_WEDDING")}
      </section> :
      <section className={s.hero} {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"}>
        <PartyCover couple={couple} photo={portrait} phone={d.mobilePortrait} layout={layout}/>{edit?.("HERO")}
      </section>)}
    {order.map(chapter)}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.final} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <h2 {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
