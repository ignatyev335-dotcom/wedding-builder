"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { blockSpacing } from "../block-spacing";
import type { StudioChapter as Chapter, StudioPresentation as Presentation } from "../contract";
import { Calendar, Countdown, DemoAlbum, Names } from "../interactive-scenes";
import { StoryGallery } from "../story-gallery";
import { designLayers } from "../layout-layers";
import { eventArt } from "../program-art";
import { ContactActions } from "../contact-actions";
import { Art, Icon, Stars, TourBus, Underline, Wake, type Artwork } from "./art";
import { CoverArt } from "./cover";
import s from "./keepsakes.module.css";
import { Corners, PhotoStory, Swatch } from "./gallery";

export function KeepsakeInvitation({theme,invitation:d,edit,prefix,demo,reply,map,rehearsal,exampleAlbum,layout}:
  Presentation & {theme:Artwork;exampleAlbum?:string[]}) {
  const vinyl=theme==="record";
  const {headings:h,contact:c,travel,venue,wishes,dress,thanks,portrait,couple}=d;
  const {part,sheet,words,extras,root}=designLayers(layout,portrait ? 1 : 0);
  function heading(code:Exclude<Chapter,"WELCOME"|"COUNTDOWN"|"CALENDAR">|"FOOTER"|"POST_WEDDING",fallback:string) {
    return words(code,"title",h?.[code]||fallback,!demo && !!h?.[code]);
  }

  const greeting=d.greeting.replace(/^(Дорогие|Уважаемые) (?=.{1,18}$)/u,"$1\n");
  const welcome=<><h2 {...part("WELCOME","title")}>{words("WELCOME","title",greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
    {vinyl && <Underline className={s.under}/>}<p {...part("WELCOME","copy")}>{d.message}</p></>;
  const calendar=<Calendar s={s} date={d.date} layer={part("CALENDAR","picture")}/>;
  const program=<h2 {...part("TIMELINE","title")}>{heading("TIMELINE","Программа дня")}</h2>;
  const dressTitle=<><h2 {...part("DRESS_CODE","title")}>{heading("DRESS_CODE","Дресс-код")}</h2>
    {!!dress.colors.length && <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>}</>;
  const palette=!!dress.colors.length && <div className={s.samples} {...part("DRESS_CODE","picture")}>
    {dress.colors.map((color,i)=><Swatch key={i} theme={theme} color={color}/>)}
  </div>;
  const mapTitle=<h2 {...part("MAP","title")}>{heading("MAP","Место встречи")}</h2>;
  const facade=venue.photo && <div className={s.facade}>
    <Image {...part("MAP","picture")} data-venue-photo="" unoptimized src={venue.photo} width={920} height={680} alt="Место встречи"/>
  </div>;
  const address=<><h3 {...part("MAP","caption")}>{venue.name}</h3>
    <p {...part("MAP","copy")}>{venue.address}</p>
    {map && <div className={s.action} {...part("MAP","action")}>{map}</div>}</>;
  const ride=<h2 {...part("TRANSFER","title")}>{heading("TRANSFER","Трансфер")}</h2>;
  const gifts=<><h2 {...part("WISHLIST","title")}>{heading("WISHLIST","Пожелания")}</h2>
    <div {...part("WISHLIST","copy")}>
      {wishes.text && <p>{wishes.text}</p>}{wishes.flowers && <p>{wishes.flowers}</p>}
      {wishes.gifts.map((gift,i)=><p key={i}>{gift.href?<a href={gift.href} target="_blank" rel="noopener noreferrer">{gift.title} ↗</a>:gift.title}</p>)}
    </div></>;
  const face=c.photo && <Image {...part("COORDINATOR","picture")} className={vinyl?s.portrait:s.face}
    unoptimized width={420} height={420} src={c.photo} alt=""/>;
  const questions=<h2 {...part("FAQ","title")}>{heading("FAQ","Вопросы и ответы")}</h2>;

  const chapters:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.welcome,vinyl ? <>
      <div className={s.pocket}/><div className={s.sleeve}><Art src="record/enamel" className={s.pin}/>{welcome}
        <div className={s.lines}><svg className={s.star} viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M20 0Q20 20 40 20Q20 20 20 40Q20 20 0 20Q20 20 20 0"/></svg></div>
      </div>
    </>:<>
      <Art src="volga/river" className={s.river}/><div className={s.greeting}>
        <Art src="volga/pin" className={s.pin}/>{welcome}<Wake className={s.wake}/>
      </div>
    </>],
    CALENDAR:[s.date,vinyl?<div className={s.deck}>
      <div className={s.console} aria-hidden="true"><Icon theme={theme} className={s.icon} name="dance"/>
        <i/><i/><i/><div className={s.dial}><Art src="record/knob"/></div>
      </div>
      <div className={s.turn}><Art src="record/wheel" className={s.wheel}/>{calendar}<Art src="record/arm" className={s.arm}/></div>
    </div>:<><Stars s={s}/><div className={s.watch}><Art src="volga/calendar"/>{calendar}</div></>],
    COUNTDOWN:[s.countdown,<Countdown key="countdown" s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown,!demo)}
      headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>],
    GALLERY:[s.story+(!d.gallery.length?" "+s.solo:!d.storyText?" "+s.photoonly:""),
      <StoryGallery key="story" invitation={d} layout={layout} demo={demo}>
        <PhotoStory theme={theme} layout={layout} invitation={d} title={heading("GALLERY","Наша история")}/>
      </StoryGallery>],
    TIMELINE:[s.program,<>
      {vinyl?<div className={s.title}><Art src="record/mic" className={s.mic}/>{program}<Underline className={s.under}/></div>:
        <div className={s.head}><Art src="volga/dawn" className={s.dawn}/>{program}</div>}
      <div className={s.tracks}>{d.schedule.map(({title,time,icon},i)=>{
        const kind=icon??eventArt(title);
        const symbol=kind!=="none" && <i {...part("TIMELINE",kind)}><Icon theme={theme} name={kind} className={s.icon}/></i>;
        const hour=<strong {...part("TIMELINE","caption",i)}>{time}</strong>;
        return <div key={i} className={s.track}>
          {vinyl?symbol:<>{hour}<div>{symbol}</div></>}<span {...part("TIMELINE","copy",i)}>{title}</span>{vinyl && hour}
        </div>;
      })}</div>
      {!vinyl && <Art src="volga/station" className={s.engraving}/>}
    </>],
    DRESS_CODE:[s.style,<>
      {vinyl?<><div>{dressTitle}</div>{palette}</>:<div className={s.palette}>{dressTitle}{palette}</div>}
      {!!dress.photos.length && <div className={s.outfits}>{dress.photos.map((src,i)=>
        <figure key={i}><Image unoptimized src={src} width={640} height={950} alt={"Образ "+(i+1)}/></figure>)}
        {!vinyl && <Art src="volga/filigree" className={s.chain}/>}
      </div>}
    </>],
    MAP:[s.venue,vinyl?<>{mapTitle}<div className={s.ticket}>{facade}<div className={s.stub}>{address}</div></div></>:
      <>{facade}<div className={s.address}><Art src="volga/compass" className={s.compass}/>{mapTitle}{address}</div></>],
    TRANSFER:[s.travel,vinyl?<div className={s.tag}>
      <TourBus className={s.bus}/>
      <div className={s.departure}>{ride}{travel.time && <strong>{travel.time}</strong>}</div>
      <div className={s.pickup} {...part("TRANSFER","copy")}>
        {travel.from && <b>{travel.from}</b>}{travel.details && <p>{travel.details}</p>}
      </div>
    </div>:<div className={s.ticket}>
      <div className={s.stub}><Art src="volga/eyelet" className={s.eye}/><Icon theme={theme} name="travel" className={s.icon}/></div>
      <div className={s.trip}>{ride}<strong>{travel.time}</strong><span {...part("TRANSFER","copy")}>
        {[travel.from,travel.details].filter(Boolean).join("\n")}</span></div>
    </div>],
    WISHLIST:[s.wish,vinyl?<div className={s.letter}>{gifts}<Art src="record/pen" className={s.pen}/></div>:
      <><div className={s.knot}><Art src="volga/book"/></div><div>{gifts}</div></>],
    COORDINATOR:[vinyl?s.sonya:s.coordinator,<>
      {face && (vinyl?<div className={s.dj}>{face}<Art src="record/headset" className={s.headset}/></div>:
        <div className={s.badge}><Art src="volga/silk" className={s.silk}/>{face}<Art src="volga/portrait" className={s.gold}/></div>)}
      <div><h2 {...part("COORDINATOR","title")}>{heading("COORDINATOR",c.role||"Координатор")}</h2>
        {h?.COORDINATOR && h.COORDINATOR!==c.role && <p>{c.role}</p>}
        <h3 {...part("COORDINATOR","caption")}>{c.name}</h3>
        <ContactActions className={s.buttons} demo={demo} contact={c}/>
      </div>
    </>],
    FAQ:[s.faq,<>
      {vinyl?<div>{questions}<div className={s.wave} aria-hidden="true">{Array.from({length:104},(_,i)=>
        <i key={i} style={{height:(8+Math.abs(Math.cos(i*.35)*Math.sin(i*.142))*92)+"%"}}/>)}</div></div>:
        <div className={s.qhead}><Wake className={s.wake}/>{questions}</div>}
      <div className={s.faqtext}>{d.faq.map((q,i)=><details key={i} open={demo && i===0}>
        <summary {...part("FAQ","caption")}>{q.question}<i aria-hidden="true"/></summary><p {...part("FAQ","copy")}>{q.answer}</p>
      </details>)}</div>
    </>],
    RSVP:[s.reply,<div key="answer" className={s.form}>
      {vinyl?<><Art src="record/grommet" className={s.bolt}/><Art src="record/grommet" className={s.bolt}/></>:<Art src="volga/wax" className={s.seal}/>}
      <h2 {...part("RSVP","title")}>{heading("RSVP","Вы с нами?")}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      <div className={s.answers} {...part("RSVP","copy")}>{reply}</div>
      {!vinyl && <Art src="volga/pen" className={s.fountain}/>}
    </div>],
  };
  const order:Chapter[]=rehearsal?["RSVP"]:thanks?[]:d.chapters;
  const farewell=<h2 data-long={(h?.FOOTER?.length??0)>14 || undefined} {...part("FOOTER","title")}>{heading("FOOTER","До встречи!")}</h2>;
  const lastPhoto=portrait && <Image {...part("POST_WEDDING","picture")} unoptimized loading="eager"
    src={portrait.url} width={900} height={vinyl?900:710} alt="Свадебная фотография"/>;
  return <article ref={blockSpacing(layout)} className={s.page+" "+s[theme]+" "+root} data-edition={vinyl?"vinyl":"blue"} data-artwork={theme} lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.post+(portrait?"":" "+s.alone)} {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        {lastPhoto && (vinyl?<div className={s.live}><figure>{lastPhoto}</figure><Art src="record/enamel" className={s.stamp}/></div>:
          <div className={s.night}><figure className={s.frame}>{lastPhoto}<Corners/></figure></div>)}
        <div><h2 {...part("POST_WEDDING","title")}>{heading("POST_WEDDING","Спасибо!")}</h2>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a className={s.cta} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}
          {portrait && demo && <DemoAlbum photos={exampleAlbum}/>}
        </div>{extras("POST_WEDDING")}
      </section> :
      <section className={s.hero+(portrait?"":" "+s.empty)} {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"}>
        <CoverArt theme={theme} couple={couple} photo={portrait} phone={d.mobilePortrait} layout={layout}/>{edit?.("HERO")}
      </section>)}
    {order.map(code=><section key={code} {...sheet(code)} className={chapters[code][0]} data-vowly-block={code} id={prefix+code}>
      {chapters[code][1]}{extras(code)}{edit?.(code)}
    </section>)}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.end} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      {vinyl?<div><Art src="record/cable" className={s.cable}/>{farewell}</div>:<><Stars s={s}/>{farewell}</>}
      <Names layer={part("FOOTER","caption")} s={s} couple={couple}/>
      {!vinyl && <Image unoptimized width={1536} height={509} src="/invitations/blue/evening.webp" alt="" className={s.bank}/>}
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && d.signature!==undefined && <Link prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
