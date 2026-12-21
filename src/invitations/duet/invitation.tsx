import { MessageCircle, Phone } from "lucide-react";
import { Calendar, Countdown, Names } from "../interactive-scenes";
import Image from "next/image";
import { ProgramIcon } from "../program-icon";
import { Story } from "../story";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import closing from "../closing.module.css";
import type { Chapter, Presentation } from "../contract";
import s from "./duet.module.css";

type Props = Presentation & {
  cover: ReactNode;
  calendar: ReactNode;
  clock: ReactNode;
  album: ReactNode;
  finish: string;
  palette: CSSProperties;
  ornament: (code: Chapter) => ReactNode;
};

function Monogram({names}:{names:string[]}) {
  return <div className={s.seal} aria-hidden="true">
    <i>{Array.from(names[0] ?? "")[0]}</i><i>{Array.from(names[1] ?? "")[0]}</i>
  </div>;
}

export function Duet({invitation:d, prefix, cover, calendar, clock, album, map, reply, edit,
  rehearsal, demo, palette, finish, ornament}:Props) {
  const {contact, venue, travel, dress, wishes, thanks} = d;
  const chapters:Chapter[] = rehearsal ? ["RSVP"] : d.chapters;
  const h = d.headings ?? {};
  const title = (code:Exclude<Chapter,"COUNTDOWN">, text:string) => <>{ornament(code)}<h2>{h[code] || text}</h2></>;
  const scenes:Record<Chapter,ReactNode> = {
    WELCOME:<div className={s.letter}>
      <Monogram names={d.couple}/><h2>{d.greeting}</h2><p>{d.message}</p>
      {ornament("WELCOME")}
    </div>,
    COUNTDOWN:finish==="MINIMAL" ? <div className={s.date}>
      <Calendar s={s} date={d.date}/>
      <Countdown s={s} start={d.startsAt} title={d.countdown.trim() || "До свадьбы осталось"}/>
    </div> : <div className={s.date}>
      {calendar}
      <div className={s.timer}>{ornament("COUNTDOWN")}<h2>{d.countdown.trim() || "До свадьбы осталось"}</h2>{clock}</div>
    </div>,
    GALLERY:<div className={s.album}>{title("GALLERY","Наша история")}<Story text={d.storyText}/>{d.gallery.length>0 && album}</div>,
    TIMELINE:<div className={s.program}>
      <div>{title("TIMELINE","Программа дня")}</div>
      <ol>{d.schedule.map(({time,title,icon},index)=>
        <li key={index}><time>{time}</time><span><ProgramIcon theme="duet" icon={icon} title={title} size={24}/>{title}</span></li>)}</ol>
    </div>,
    MAP:<div className={s.venue}>
      {venue.photo && <Image data-venue-photo="" src={venue.photo} width={1100} height={780} alt="Фото площадки" unoptimized/>}
      <div>{ornament("MAP")}<small>{h.MAP || "Место встречи"}</small><h2>{venue.name || "Место уточняется"}</h2>
        <p>{venue.address || "Адрес сообщим позже"}</p>{map}</div>
    </div>,
    TRANSFER:<div>{title("TRANSFER","Трансфер")}
      <p className={s.route}>{[travel.time,travel.from].filter(Boolean).join(" · ")}</p>
      <p>{travel.details}</p>
    </div>,
    DRESS_CODE:<div>{title("DRESS_CODE","Дресс-код")}
      {dress.colors.length>0 && <>
        <p>Будем рады видеть вас в этих оттенках.</p>
        <div className={s.ribbon}>{dress.colors.map((color,i)=>
          <span key={i} style={{backgroundColor:color}} role="img" aria-label={"Оттенок "+(i+1)}/>)}</div>
      </>}
      {dress.photos.length>0 && <div className={s.outfits}>{dress.photos.map((src,i)=>
        <Image key={i} src={src} width={320} height={420} alt={"Образ "+(i+1)} unoptimized/>)}</div>}
    </div>,
    WISHLIST:<div>{title("WISHLIST","Наши пожелания")}
      <p>{wishes.text}</p>{wishes.flowers && <p>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=>href
        ? <a className={s.link} key={i} href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>
        : <p key={i}>{title}</p>)}
    </div>,
    COORDINATOR:<div>
      {contact.photo ? <Image className={s.contact} src={contact.photo} alt="" width={160} height={160} unoptimized/> : ornament("COORDINATOR")}
      {h.COORDINATOR ? <><small>{h.COORDINATOR}</small><h2>{contact.name}</h2>
        {contact.role && contact.role !== h.COORDINATOR && <p>{contact.role}</p>}</> :
        <><small>{contact.role || "Координатор свадьбы"}</small><h2>{contact.name}</h2></>}
      {contact.phone && <><a className={s.link} href={"tel:"+contact.phone}><Phone size={17} aria-hidden/>Позвонить</a>
        <a className={s.link} href={"sms:"+contact.phone}><MessageCircle size={17} aria-hidden/>Написать</a></>}
      {demo && <p>Здесь появятся контакты координатора.</p>}
    </div>,
    FAQ:<div className={s.questions}>{title("FAQ","Вопросы и ответы")}
      {d.faq.map(({question,answer},i)=><details key={i}>
        <summary>{question || "Вопрос"}</summary><p>{answer || "Ответ появится позже"}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.answer}>
      {title("RSVP",d.question)}
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {reply}
    </div>,
  };
  return <article className={s.page} data-invitation-theme="EDITORIAL" data-edition="duet"
      data-finish={finish} style={palette} lang="ru">
    {!rehearsal && (!thanks || d.portrait) && <section className={s.hero} data-vowly-block="HERO" id={prefix+"HERO"}>{cover}{edit?.("HERO")}</section>}
    {!rehearsal && thanks && <section className={s.scene} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
      <div><Monogram names={d.couple}/><h2>{h.POST_WEDDING || "Спасибо, что были рядом"}</h2><p>{thanks.text}</p>
        {thanks.url && <a className={s.link} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}
        {d.signature !== undefined && <p><Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link></p>}
      </div>
    </section>}
    {chapters.map(code=><section className={s.scene} data-vowly-block={code} key={code} id={prefix+code}>
      {scenes[code]}{edit?.(code)}
    </section>)}
    {!rehearsal && !thanks && <footer className={s.signoff} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <small className={h.FOOTER ? closing.line : undefined}>{h.FOOTER || "До встречи!"}</small><p><Names s={s} couple={d.couple}/></p>
      {d.signature !== undefined && <Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
      {edit?.("FOOTER")}
    </footer>}
  </article>;
}
