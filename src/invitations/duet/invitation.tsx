import { blockSpacing } from "../block-spacing";
import { StoryGallery } from "../story-gallery";
import { Calendar, Countdown, DemoAlbum, Names } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import Image from "next/image";
import { ProgramIcon } from "../program-icon";
import { Story } from "../story";
import Link from "next/link";
import { type CSSProperties, type ReactNode } from "react";
import closing from "../closing.module.css";
import type { StudioChapter as Chapter, StudioPresentation as Presentation } from "../contract";
import { ContactActions } from "../contact-actions";
import s from "./duet.module.css";

type Props = Presentation & {
  cover: ReactNode;
  calendar: ReactNode;
  clock: ReactNode;
  album: ReactNode;
  exampleAlbum?: string[];
  finish: string;
  palette: CSSProperties;
  ornament: (code: Exclude<Chapter,"CALENDAR">) => ReactNode;
};

function Monogram({names}:{names:string[]}) {
  return <div className={s.seal} aria-hidden="true">
    <i>{Array.from(names[0] ?? "")[0]}</i><i>{Array.from(names[1] ?? "")[0]}</i>
  </div>;
}

export function Duet({invitation:d,layout, prefix, cover, calendar, clock, album, map, reply, edit,
  rehearsal, demo, exampleAlbum, palette, finish, ornament}:Props) {
  const {part,words,sheet,extras,root}=designLayers(layout);
  const {contact, venue, travel, dress, wishes, thanks} = d;
  const chapters:Chapter[] = rehearsal ? ["RSVP"] : d.chapters;
  const h = d.headings ?? {};
  const title = (code:Exclude<Chapter,"COUNTDOWN"|"CALENDAR">, text:string) => <>{ornament(code)}<h2 {...part(code,"title")}>{words(code,"title",h[code] || text,!demo && !!h[code])}</h2></>;
  const scenes:Record<Chapter,ReactNode> = {
    WELCOME:<div className={s.letter}>
      <Monogram names={d.couple}/><h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2><p {...part("WELCOME","copy")}>{d.message}</p>
      {ornament("WELCOME")}
    </div>,
    CALENDAR:<div className={s.date}>
      <Calendar layer={part("CALENDAR","picture")} s={s} date={d.date}/>
    </div>,
    COUNTDOWN:finish==="MINIMAL" ? <div className={s.date}>
      <Countdown headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")} s={s} start={d.startsAt} title={words("COUNTDOWN","title",d.countdown.trim() || "До свадьбы осталось",!demo && d.countdown!=="До нашей встречи")}/>
    </div> : <div className={s.date}>
      {calendar}
      <div className={s.timer}>{ornament("COUNTDOWN")}<h2>{d.countdown.trim() || "До свадьбы осталось"}</h2>{clock}</div>
    </div>,
    GALLERY:<div className={s.album}>{title("GALLERY","Наша история")}<Story text={d.storyText} layer={part("GALLERY","copy")}/>{d.gallery.length>0 && (layout ? <div {...part("GALLERY","picture")}>{album}</div> : album)}</div>,
    TIMELINE:<div className={s.program}>
      <div>{title("TIMELINE","Программа дня")}</div>
      <ol>{d.schedule.map(({time,title,icon},index)=>
        <li key={index}><time {...part("TIMELINE","caption",index)}>{time}</time><span><ProgramIcon layout={layout} theme="duet" icon={icon} title={title} size={24}/>{layout ? <bdi {...part("TIMELINE","copy",index)}>{title}</bdi> : title}</span></li>)}</ol>
    </div>,
    MAP:<div className={s.venue}>
      {venue.photo && <Image {...part("MAP","picture")} data-venue-photo="" src={venue.photo} width={1100} height={780} alt="Фото площадки" unoptimized/>}
      <div>{ornament("MAP")}<small {...part("MAP","title")}>{words("MAP","title",h.MAP || "Место встречи",!demo && !!h.MAP)}</small><h2 {...part("MAP","caption")}>{venue.name || "Место уточняется"}</h2>
        <p {...part("MAP","copy")}>{venue.address || "Адрес сообщим позже"}</p>{layout && map ? <div {...part("MAP","action")}>{map}</div> : map}</div>
    </div>,
    TRANSFER:<div>{title("TRANSFER","Трансфер")}
      <p className={s.route} {...part("TRANSFER","copy")}>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p>
      <p {...part("TRANSFER","copy")}>{travel.details}</p>
    </div>,
    DRESS_CODE:<div>{title("DRESS_CODE","Дресс-код")}
      {dress.colors.length>0 && <>
        <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Будем рады видеть вас в этих оттенках.")}</p>
        <div className={s.ribbon} {...part("DRESS_CODE","picture")}>{dress.colors.map((color,i)=>
          <span key={i} style={{backgroundColor:color}} role="img" aria-label={"Оттенок "+(i+1)}/>)}</div>
      </>}
      {dress.photos.length>0 && <div className={s.outfits}>{dress.photos.map((src,i)=>
        <Image key={i} src={src} width={320} height={420} alt={"Образ "+(i+1)} unoptimized/>)}</div>}
    </div>,
    WISHLIST:<div>{title("WISHLIST","Наши пожелания")}
      <p {...part("WISHLIST","copy")}>{wishes.text}</p>{wishes.flowers && <p {...part("WISHLIST","copy")}>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=>href
        ? <a className={s.link} key={i} href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>
        : <p key={i}>{title}</p>)}
    </div>,
    COORDINATOR:<div>
      {contact.photo ? <Image {...part("COORDINATOR","picture")} className={s.contact} src={contact.photo} alt="" width={160} height={160} unoptimized/> : ornament("COORDINATOR")}
      {h.COORDINATOR ? <><small {...part("COORDINATOR","title")}>{words("COORDINATOR","title",h.COORDINATOR,!demo)}</small><h2 {...part("COORDINATOR","caption")}>{contact.name}</h2>
        {contact.role && contact.role !== h.COORDINATOR && <p>{contact.role}</p>}</> :
        <><small {...part("COORDINATOR","title")}>{words("COORDINATOR","title",contact.role || "Координатор свадьбы")}</small><h2 {...part("COORDINATOR","caption")}>{contact.name}</h2></>}
      <ContactActions demo={demo} contact={contact}/>
    </div>,
    FAQ:<div className={s.questions}>{title("FAQ","Вопросы и ответы")}
      {d.faq.map(({question,answer},i)=><details key={i}>
        <summary {...part("FAQ","caption")}>{question || "Вопрос"}</summary><p {...part("FAQ","copy")}>{answer || "Ответ появится позже"}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.answer}>
      {title("RSVP",d.question)}
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {layout ? <div {...part("RSVP","copy")}>{reply}</div> : reply}
    </div>,
  };
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-invitation-theme="EDITORIAL" data-edition="duet"
      data-finish={finish} style={palette} lang="ru">
    {!rehearsal && (!thanks || (finish!=="MINIMAL" && d.portrait)) && <section className={s.hero} data-vowly-block="HERO" {...sheet("HERO")} id={prefix+"HERO"}>{cover}{extras("HERO")}{edit?.("HERO")}</section>}
    {!rehearsal && thanks && <section className={s.scene} data-vowly-block="POST_WEDDING" {...sheet("POST_WEDDING")} id={prefix+"POST_WEDDING"}>
      {finish==="MINIMAL" && d.portrait && <div {...part("POST_WEDDING","picture")}>{cover}</div>}
      <div><Monogram names={d.couple}/><h2 {...part("POST_WEDDING","title")}>{words("POST_WEDDING","title",h.POST_WEDDING || "Спасибо, что были рядом",!demo && !!h?.POST_WEDDING)}</h2><p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
        {thanks.url && <a className={s.link} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}
        {demo && <DemoAlbum photos={exampleAlbum}/>}
        {d.signature !== undefined && <p><Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link></p>}
      </div>{extras("POST_WEDDING")}
    </section>}
    {chapters.map(code=><section className={s.scene} data-vowly-block={code} key={code} {...sheet(code)} id={prefix+code}>
      {code==="GALLERY" ? <StoryGallery invitation={d} layout={layout} demo={demo}>{scenes[code]}</StoryGallery> : scenes[code]}{extras(code)}{edit?.(code)}
    </section>)}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.signoff} data-vowly-block="FOOTER" {...sheet("FOOTER")} id={prefix+"FOOTER"}>
      <small {...part("FOOTER","title")} className={h.FOOTER ? closing.line : undefined}>{words("FOOTER","title",h.FOOTER || "До встречи!",!demo && !!h?.FOOTER)}</small><p><Names layer={part("FOOTER","caption")} s={s} couple={d.couple}/></p>
      {d.signature !== undefined && <Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
      {extras("FOOTER")}{edit?.("FOOTER")}
    </footer>}
    {!rehearsal && !thanks && d.hideFooter && d.signature !== undefined && <Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
  </article>;
}
