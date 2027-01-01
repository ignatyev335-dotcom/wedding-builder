import Image from "next/image";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { ContactActions, ContactName } from "../contact-actions";
import type { StudioChapter, StudioPresentation } from "../contract";
import { Countdown, DemoAlbum } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { StoryGallery } from "../story-gallery";
import s from "./chapters.module.css";

// Padding belongs to the actual section so the workshop can adjust its spacing.
export function vowChapterClass(code: StudioChapter | "POST_WEDDING") {
  switch (code) {
    case "GALLERY": return s.chapter + " " + s.album;
    case "MAP": return s.chapter + " " + s.venue;
    case "DRESS_CODE": return s.chapter + " " + s.attire;
    case "WISHLIST": return s.chapter + " " + s.wishes;
    case "COORDINATOR": return s.chapter + " " + s.host;
    case "TRANSFER": return s.chapter + " " + s.departure;
    case "FAQ": return s.chapter + " " + s.questions;
    case "COUNTDOWN": return s.chapter + " " + s.until;
    case "POST_WEDDING": return s.chapter + " " + s.keepsake;
    default: return "";
  }
}

export function VowChapter({ code, invitation: d, layout, demo, map }: StudioPresentation & { code: StudioChapter }) {
  const { part, words } = designLayers(layout);
  const { venue, dress, contact, wishes, travel } = d;
  function heading(fallback: string) {
    const title = code !== "COUNTDOWN" && code !== "CALENDAR" && d.headings?.[code];
    return <h2 {...part(code, "title")}>{words(code, "title", title || fallback, !demo && !!title)}</h2>;
  }

  switch (code) {
    case "GALLERY":
      return <StoryGallery invitation={d} layout={layout} demo={demo} defaultMode="trio">
        {heading("Наша история")}
        {d.storyText?.trim() && <p data-story="" {...part(code, "copy")}>{d.storyText.trim()}</p>}
      </StoryGallery>;
    case "MAP":
      return <div className={s.destination}>
        {venue.photo && <div className={s.panorama} data-venue-photo="" {...part(code, "picture")}>
          <Image unoptimized src={venue.photo} width={1100} height={640} alt="Фото площадки"/>
        </div>}
        <div className={s.address}>
          {heading("Место встречи")}
          {venue.name && <h3 {...part(code, "caption")}>{venue.name}</h3>}
          {venue.address && <p {...part(code, "copy")}>{venue.address}</p>}
          {map && <div {...part(code, "action")}>{map}</div>}
        </div>
      </div>;
    case "DRESS_CODE":
      return <div className={s.lookbook}>
        <div>
          {heading("Дресс-код")}
          {dress.colors.length > 0 && <>
            <p {...part(code, "copy")}>{words(code, "copy", "Будем рады, если в ваших нарядах найдётся место этим оттенкам.")}</p>
            <div className={s.ribbons} {...part(code, "picture")} aria-hidden="true">
              {dress.colors.map((color, i) => <span key={i} style={{ backgroundColor: color }}/>)}
            </div>
          </>}
        </div>
        {dress.photos.length > 0 && <div className={s.looks}>
          {dress.photos.map((src, i) => <div key={i}>
            <Image unoptimized src={src} width={480} height={640} alt={"Образ " + (i + 1)}/>
          </div>)}
        </div>}
      </div>;
    case "WISHLIST":
      return <div className={s.letter}>
        {heading("Наши пожелания")}
        <div {...part(code, "copy")}>
          {wishes.text && <p>{wishes.text}</p>}
          {wishes.flowers && <p>{wishes.flowers}</p>}
          {wishes.gifts.length > 0 && <ul>
            {wishes.gifts.map(({ title, href }, i) => <li key={i}>
              {href ? <a href={href} target="_blank" rel="noopener noreferrer">{title}</a> : title}
            </li>)}
          </ul>}
        </div>
      </div>;
    case "COORDINATOR":
      return <div className={s.intro}>
        {contact.photo && <div className={s.portrait} {...part(code, "picture")}>
          <Image unoptimized src={contact.photo} width={400} height={520} alt=""/>
        </div>}
        <div>
          {heading(contact.role || "Координатор свадьбы")}
          <h3 {...part(code, "caption")}><ContactName>{contact.name}</ContactName></h3>
          {d.headings?.COORDINATOR && contact.role && d.headings.COORDINATOR !== contact.role && <p>{contact.role}</p>}
          <ContactActions demo={demo} contact={contact} className={s.contact}
            call={<Phone strokeWidth={1.4} aria-hidden/>} message={<Mail strokeWidth={1.4} aria-hidden/>}/>
        </div>
      </div>;
    case "TRANSFER":
      return <div className={s.route}>
        {heading("Трансфер")}
        <svg viewBox="0 0 210 66" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="7" cy="48" r="4"/>
          <path d="M16 48c38-2 42-38 76-32s32 41 2 34c-22-5 5-33 38-15s47 23 62 1" strokeDasharray="3 5"/>
          <path d="M197 31c-4-5-10-12-10-17a10 10 0 1 1 20 0c0 5-6 12-10 17Z"/>
          <circle cx="197" cy="14" r="3.5"/>
        </svg>
        <div {...part(code, "copy")}>
          {travel.time && <time>{travel.time}</time>}
          {travel.from && <p className={s.from}>{travel.from}</p>}
          {travel.details && <p>{travel.details}</p>}
        </div>
      </div>;
    case "FAQ":
      return <div className={s.faq}>
        {heading("Вопросы и ответы")}
        <div>{d.faq.map(({ question, answer }, i) => <details key={i}>
          <summary {...part(code, "caption")}>{question}</summary>
          <p {...part(code, "copy")}>{answer}</p>
        </details>)}</div>
      </div>;
    case "COUNTDOWN":
      return <Countdown s={s} start={d.startsAt} fitDigits
        headingProps={part(code, "title")} timerProps={part(code, "copy")}
        title={words(code, "title", d.countdown || "До свадьбы осталось", !demo && !!d.countdown)}/>;
    default:
      return null;
  }
}

export function VowAfter({ invitation: d, layout, demo, exampleAlbum }: StudioPresentation & { exampleAlbum?: string[] }) {
  const { thanks, portrait } = d;
  if (!thanks) return null;
  const { part, words } = designLayers(layout);
  const title = d.headings?.POST_WEDDING;
  return <>
    <div className={s.memory}>
      {portrait && <div className={s.print} {...part("POST_WEDDING", "picture")}>
        <Image unoptimized loading="eager" src={portrait.url} width={800} height={1000} alt="Свадебная фотография"
          style={{ objectPosition: portrait.position, objectFit: portrait.fit }}/>
      </div>}
      <div className={s.thanks}>
        <h1 {...part("POST_WEDDING", "title")}>{words("POST_WEDDING", "title", title || "Спасибо!", !demo && !!title)}</h1>
        {thanks.text && <p {...part("POST_WEDDING", "copy")}>{thanks.text}</p>}
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
        {portrait && !thanks.url && demo && <DemoAlbum photos={exampleAlbum}/>}
      </div>
    </div>
    {d.signature !== undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
  </>;
}
