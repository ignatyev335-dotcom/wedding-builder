"use client";

import Image from "next/image";
import { Mail } from "lucide-react";
import Link from "next/link";
import { useId, type CSSProperties, type ReactNode } from "react";
import { blockSpacing } from "../block-spacing";
import type { Chapter, Presentation } from "../contract";
import { Calendar, Countdown } from "../interactive-scenes";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
import { ProgramIcon } from "../program-icon";
import { LilacCover } from "./card";
import { ContactActions } from "../contact-actions";
import s from "./lilac.module.css";


export function LilacInvitation({invitation:d,edit,prefix,demo,reply,map,rehearsal,exampleAlbum,layout}:
  Presentation & {exampleAlbum?:string[]}) {
  const ink = useId();
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const {part,sheet,words,extras,root}=designLayers(layout,portrait ? 1 : 0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN">|"FOOTER"|"POST_WEDDING",fallback:string) {
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }
  const chapters:Record<Chapter,ReactNode>={
    WELCOME:<div className={s.welcome}>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
    </div>,
    GALLERY:<div className={s.album}><StoryGallery invitation={d} layout={layout} demo={demo} defaultMode="pair">
      <div className={s.story}>
        <h2 {...part("GALLERY","title")}>{heading("GALLERY","Наша история")}</h2>
        {d.storyText && <p data-story="" {...part("GALLERY","copy")}>{d.storyText}</p>}
      </div>
    </StoryGallery></div>,
    COUNTDOWN:<div className={s.date}>
      <Calendar date={d.date} layer={part("COUNTDOWN","picture")} s={s}/>
      <Countdown s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown || "До свадьбы",!demo && !!d.countdown && d.countdown!=="До нашей встречи")}
        headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>
    </div>,
    TIMELINE:<div className={s.program}>
      <h2 {...part("TIMELINE","title")}>{heading("TIMELINE","Программа дня")}</h2>
      <ol>{d.schedule.map(({title,time,icon},i)=><li key={i}>
        {icon!=="none" && <span className={s.symbol}><ProgramIcon theme="lilac" size={23} layout={layout} title={title} icon={icon}/></span>}
        <time {...part("TIMELINE","caption",i)}>{time}</time>
        <span {...part("TIMELINE","copy",i)}>{title}</span>
      </li>)}</ol>
    </div>,
    DRESS_CODE:<div className={s.dress}>
      <h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}</h2>
      {!!dress.colors.length && <>
        <div className={s.fabrics} {...part("DRESS_CODE","picture")}>
          {dress.colors.map((color,i)=><span key={i} style={{"--sample":color,"--angle":(i-(dress.colors.length-1)/2)*Math.min(24,100/Math.max(1,dress.colors.length-1))+"deg"} as CSSProperties}/>)}
        </div>
        <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p></>}
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i)=>
        <Image key={i} unoptimized src={src} width={480} height={640} alt={"Образ "+(i+1)}/>)}</div>}
    </div>,
    MAP:<div className={s.venue}>
      <h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>
      <div className={s.manor} {...part("MAP","picture")}>
        {venue.photo && <Image data-venue-photo="" unoptimized src={venue.photo} width={800} height={620} alt="Место встречи"/>}
      </div>
      <div className={s.address}>
        <h3 {...part("MAP","caption")}>{venue.name}</h3>
        <p {...part("MAP","copy")}>{venue.address}</p>
        {map && <div {...part("MAP","action")}>{map}</div>}
      </div>
    </div>,
    TRANSFER:<div className={s.transfer}>
      <h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>
      <div {...part("TRANSFER","copy")}>
        {travel.time && <time>{travel.time}</time>}{travel.from}{travel.details && <p>{travel.details}</p>}
      </div>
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
      <div className={s.locket} {...part("COORDINATOR","picture")}>
        {c.photo && <Image unoptimized width={320} height={410} src={c.photo} alt=""/>}
      </div>
      <div className={s.person}>
        {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
        <h3 {...part("COORDINATOR","caption")}>{c.name}</h3>
        <ContactActions className={s.contacts} message={<Mail size={24} strokeWidth={1.5} aria-hidden/>} demo={demo} phone={c.phone}/>
      </div>
    </div>,
    FAQ:<div className={s.faq}>
      <h2 {...part("FAQ","title")}>{heading("FAQ","Вопросы и ответы")}</h2>
      {d.faq.map((q,i)=><details key={i}>
        <summary {...part("FAQ","caption")}>{q.question}</summary><p {...part("FAQ","copy")}>{q.answer}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.reply}>
      <h2 {...part("RSVP","title")}>{heading("RSVP","Вы будете с нами?")}</h2>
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
  // The introduction shares a paper backdrop but retains both editor targets.
  const [first, ...rest] = order;
  const rows = first === "WELCOME" ? rest : order;
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="lilac" data-portrait={!!portrait} lang="ru"
    style={{"--paper-ink":`url("#${ink}")`} as CSSProperties}>
    {/* Drop the white of the printed illustrations even inside isolated, animated editor layers. */}
    <svg aria-hidden="true" width="0" height="0" style={{position:"absolute"}}>
      <defs><filter id={ink} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -2 -2 -2 6 0"/>
      </filter></defs>
    </svg>
    {!rehearsal && (thanks ?
      <section className={s.after} {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        {portrait && <Image {...part("POST_WEDDING","picture")} unoptimized loading="eager" src={portrait.url} width={850} height={850} alt="Свадебная фотография"/>}
        <div className={s.note}><h1 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}</h1>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом ↗</a>}
          {portrait && demo && exampleAlbum && <details><summary>Смотреть альбом</summary><div className={s.looks}>{exampleAlbum.map((url,i)=>
            <Image key={i} src={url} alt={"Фото "+(i+1)} width={700} height={700} unoptimized/>)}</div></details>}
        </div>{extras("POST_WEDDING")}
      </section> :
      <div className={s.opening}>
        <section className={s.hero} {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"}>
          <LilacCover couple={couple} photo={portrait} phone={d.mobilePortrait} layout={layout}/>{edit?.("HERO")}
        </section>
        {first === "WELCOME" && chapter(first)}
      </div>)}
    {rows.map(chapter)}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.final} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <h2 {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
