import Image from "next/image";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { ContactActions, ContactName } from "../contact-actions";
import type { StudioChapter, StudioPresentation } from "../contract";
import { Countdown, DemoAlbum } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { StoryGallery } from "../story-gallery";
import { Prints } from "./prints";
import s from "./chapters.module.css";

const chapters: Partial<Record<StudioChapter | "POST_WEDDING", string>> = {
  MAP: s.venue, TRANSFER: s.departure, DRESS_CODE: s.fabric, GALLERY: s.album,
  WISHLIST: s.toast, COORDINATOR: s.host, FAQ: s.folds, COUNTDOWN: s.dusk, POST_WEDDING: s.after,
};
export function tableChapterClass(code: StudioChapter | "POST_WEDDING") {
  return [s.chapter, chapters[code]].filter(Boolean).join(" ");
}

function Glasses() {
  // Two engraved coupes at the first toast, worked in the colour of the wine.
  return <svg className={s.coupes} viewBox="0 0 128 90" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
    {[-1, 1].map(side => <g key={side} transform={`translate(64 0) scale(${side} 1) translate(29 30) rotate(-17)`}>
      <ellipse cx="0" cy="-7" rx="26" ry="3.3"/>
      <path d="M-26-7C-24 2-17 11-5 12q5 1 5 5 0-4 5-5C17 11 24 2 26-7"/>
      <path d="M-24-1q12 4 35 1l14-4M-18 2q3 5 10 7m-6-6 3 3m31-7q-2 5-6 7"/>
      <path d="M-1 16q-2 2 0 4c1 6 1 15-1 20-1 2-7 3-13 4-1 3 31 3 30 0-8-1-12-2-13-4-2-5-2-14-1-20q2-2 0-4Z"/>
    </g>)}
    <path d="M64 9V2m-5 9-4-6m14 6 4-6"/>
  </svg>;
}

export function TableChapter({ code, invitation: d, layout, demo, map }: StudioPresentation & { code: StudioChapter }) {
  const { part, words } = designLayers(layout);
  const { venue, travel, dress, wishes, contact } = d;
  function heading(fallback: string) {
    const title = code !== "COUNTDOWN" && code !== "CALENDAR" && d.headings?.[code];
    return <h2 {...part(code, "title")}>{words(code, "title", title || fallback, !demo && !!title)}</h2>;
  }

  switch (code) {
    case "MAP":
      return <div className={s.postcard}>
        {venue.photo && <div className={s.view} data-venue-photo="" {...part(code, "picture")}>
          <Image unoptimized src={venue.photo} width={1200} height={780} alt="Фото площадки"/>
        </div>}
        <div className={s.address}>
          {heading("Место встречи")}
          {venue.name && <h3 {...part(code, "caption")}>{venue.name}</h3>}
          {venue.address && <p {...part(code, "copy")}>{venue.address}</p>}
          {map && <div {...part(code, "action")}>{map}</div>}
        </div>
      </div>;

    case "TRANSFER":
      return <div className={s.ticket}>
        <div className={s.stub}>
          {heading("Трансфер")}
          {travel.time && <time {...part(code, "caption")}>{travel.time}</time>}
        </div>
        {(travel.from || travel.details) && <div className={s.pickup} {...part(code, "copy")}>
          {travel.from && <p className={s.station}>{travel.from}</p>}
          {travel.details && <p>{travel.details}</p>}
        </div>}
      </div>;

    case "DRESS_CODE":
      return <div className={s.wardrobe}>
        <div className={s.palette}>
          {heading("Дресс-код")}
          {dress.colors.length > 0 && <>
            <p {...part(code, "copy")}>{words(code, "copy", "Будем рады видеть вас в этих оттенках.")}</p>
            <div className={s.silks} {...part(code, "picture")} aria-hidden="true">
              {dress.colors.map((color, i) => <span key={i}><i style={{ backgroundColor: color }}/></span>)}
            </div>
          </>}
        </div>
        {dress.photos.length > 0 && <div className={s.outfits} {...part(code, "action")}>
          {dress.photos.map((src, i) => <figure key={i}>
            <Image unoptimized src={src} width={540} height={720} alt={"Образ " + (i + 1)}/>
          </figure>)}
        </div>}
      </div>;

    case "GALLERY":
      return <StoryGallery invitation={d} layout={layout} demo={demo}>
        <div className={s.memories}>
          {heading("Наша история")}
          {d.gallery.length > 0 && <div {...part(code, "picture")} className={s.stack}>
            <Prints photos={d.gallery}/>
          </div>}
          {d.storyText?.trim() && <p data-story="" {...part(code, "copy")}>{d.storyText.trim()}</p>}
        </div>
      </StoryGallery>;

    case "WISHLIST":
      return <div className={s.wishes}>
        <div><Glasses/>{heading("Наши пожелания")}</div>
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
      return <div className={s.callingCard}>
        {contact.photo && <div className={s.portrait} {...part(code, "picture")}>
          <Image unoptimized src={contact.photo} width={440} height={530} alt=""/>
        </div>}
        <div>
          {heading(contact.role || "Координатор свадьбы")}
          <h3 {...part(code, "caption")}><ContactName>{contact.name}</ContactName></h3>
          {d.headings?.COORDINATOR && contact.role && d.headings.COORDINATOR !== contact.role && <p>{contact.role}</p>}
          <div {...part(code, "copy")}>
            <ContactActions contact={contact} className={s.contact} demo={demo}
              call={<Phone aria-hidden strokeWidth={1.4}/>} message={<Mail aria-hidden strokeWidth={1.4}/>}/>
          </div>
        </div>
      </div>;

    case "FAQ":
      return <div className={s.accordion}>
        {heading("Вопросы и ответы")}
        <div className={s.paper}>{d.faq.map(({question, answer}, i) =>
          <details key={i}>
            <summary {...part(code, "caption")}>{question}</summary>
            <p {...part(code, "copy")}>{answer}</p>
          </details>)}
        </div>
      </div>;

    case "COUNTDOWN":
      return <Countdown s={s} start={d.startsAt} fitDigits
        headingProps={part(code, "title")} timerProps={part(code, "copy")}
        title={words(code, "title", d.countdown || "До свадьбы осталось", !demo && !!d.countdown)}/>;
    default:
      return null;
  }
}

export function TableAfter({ invitation: d, layout, demo, exampleAlbum }: StudioPresentation & { exampleAlbum?: string[] }) {
  const { thanks, portrait } = d;
  if (!thanks) return null;
  const { part, words } = designLayers(layout);
  const title = d.headings?.POST_WEDDING;
  return <>
    <div className={s.gratitude}>
      {portrait && <div className={s.wedding} {...part("POST_WEDDING", "picture")}>
        <Image unoptimized loading="eager" src={portrait.url} width={880} height={1100} alt="Свадебная фотография"
          style={{objectPosition:portrait.position, objectFit:portrait.fit}}/>
      </div>}
      <div className={s.note}>
        <Glasses/>
        <h1 {...part("POST_WEDDING", "title")}>{words("POST_WEDDING", "title", title || "Спасибо!", !demo && !!title)}</h1>
        {thanks.text && <p {...part("POST_WEDDING", "copy")}>{thanks.text}</p>}
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
        {portrait && !thanks.url && demo && <DemoAlbum photos={exampleAlbum}/>}
      </div>
    </div>
    {d.signature !== undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
  </>;
}
