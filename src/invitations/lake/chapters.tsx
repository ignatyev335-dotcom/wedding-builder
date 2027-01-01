import Image from "next/image";
import Link from "next/link";
import { ContactActions, ContactName } from "../contact-actions";
import type { StudioChapter, StudioPresentation } from "../contract";
import { DemoAlbum } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { StoryGallery } from "../story-gallery";
import { LakePhotos } from "./photos";
import s from "./chapters.module.css";

function Plumage({ colors }: { colors: string[] }) {
  const turn = Math.min(28, 140 / Math.max(1, colors.length - 1));
  return <div className={s.plumage} aria-hidden="true">
    {colors.map((color, i) =>
      <svg key={i} viewBox="0 0 52 166" style={{transform:"rotate(" + (i - (colors.length - 1) / 2) * turn + "deg)"}}>
        <path fill={color} stroke="var(--ink)" strokeOpacity=".22" strokeWidth=".7"
          d="M25 150C18 135 9 127 5 103L12 111L4 98Q2 91 2 76L7 81L2 71C1 52 9 20 26 2Q47 27 49 67L41 80L49 72Q50 91 47 102L41 110L47 106Q44 124 25 150Z"/>
        <path fill="none" stroke="var(--ink)" strokeOpacity=".32" d="M25 165Q21 110 26 16"/>
        <path fill="none" stroke="white" strokeOpacity=".55" strokeWidth="1.3"
          d="M26 160Q20 118 26 29M25 140L10 116M25 133L38 116M25 119L32 109"/>
      </svg>)}
    <i/>
  </div>;
}

function Crossing() {
  return <svg className={s.trace} aria-hidden="true" viewBox="0 0 256 50" fill="none" stroke="currentColor">
    <circle cx="9" cy="27" r="6"/>
    <circle cx="9" cy="27" r="2" fill="currentColor"/>
    <path d="M16 27C57 -8 146 66 137 22C132 -4 88 20 125 35Q164 56 231 17" strokeDasharray="3 4"/>
    <path d="M240 4Q241 15 252 16Q241 17 240 28Q239 17 228 16Q239 15 240 4Z" fill="currentColor"/>
  </svg>;
}

function Call() {
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path strokeLinejoin="round" d="M12 5Q15 6 16 15L12 18Q15 25 22 28L25 24Q34 25 35 28C34 41 18 33 12 27C6 21 -1 5 12 5Z"/>
    <path d="M22 6A12 12 0 0 1 34 18M22 11A7 7 0 0 1 29 18"/>
  </svg>;
}

function Message() {
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M6 9Q4 9 4 11V29Q4 31 6 31H34Q36 31 36 29V11Q36 9 34 9ZM5 11L20 22L35 11M5 30L15 19M35 30L25 19"/>
  </svg>;
}

export function LakeChapter({ code, invitation: d, layout, demo, map }: StudioPresentation & { code: StudioChapter }) {
  const { part, words } = designLayers(layout);
  const { venue, travel, dress, wishes, contact } = d;
  function heading(fallback: string) {
    const title = code !== "COUNTDOWN" && code !== "CALENDAR" && d.headings?.[code];
    return <h2 {...part(code, "title")}>{words(code, "title", title || fallback, !demo && !!title)}</h2>;
  }
  switch (code) {
    case "GALLERY": {
      const story = d.storyText?.trim();
      if (!d.gallery.length && !story) return null;
      return <div className={s.history}>
        <StoryGallery invitation={d} layout={layout} demo={demo}>
          <div className={s.memories}>
            {heading("Наша история")}
            {d.gallery.length > 0 && <div className={s.album} {...part(code, "picture")}>
              <LakePhotos photos={d.gallery}/>
            </div>}
            {story && <p {...part(code, "copy")} data-story="">{story}</p>}
          </div>
        </StoryGallery>
      </div>;
    }

    case "MAP":
      return <div className={s.place}>
        {heading("Место встречи")}
        {venue.photo && <div className={s.venue} data-venue-photo="" {...part(code, "picture")}>
          <Image unoptimized src={venue.photo} width={1100} height={780} alt="Фото площадки"/>
        </div>}
        <div className={s.address}>
          {venue.name && <h3 {...part(code, "caption")}>{venue.name}</h3>}
          {venue.address && <p {...part(code, "copy")}>{venue.address}</p>}
          {!demo && map && <div {...part(code, "action")}>{map}</div>}
        </div>
      </div>;

    case "TRANSFER":
      return <div className={s.transfer}>
        {heading("Трансфер")}
        {travel.time && <time {...part(code, "caption")}>{travel.time}</time>}
        <Crossing/>
        {(travel.from || travel.details) && <div className={s.pickup} {...part(code, "copy")}>
          {travel.from && <p className={s.origin}>{travel.from}</p>}
          {travel.details && <p>{travel.details}</p>}
        </div>}
      </div>;

    case "DRESS_CODE":
      return <div className={s.wardrobe}>
        {heading("Дресс-код")}
        {dress.colors.length > 0 && <>
          <div className={s.fan} {...part(code, "picture")}><Plumage colors={dress.colors}/></div>
          <p {...part(code, "copy")}>{words(code, "copy", "Будем рады видеть вас в этих оттенках.")}</p>
        </>}
        {dress.photos.length > 0 && <div className={s.looks} {...part(code, "action")}>
          {dress.photos.map((src, i) => <div key={i}>
            <Image unoptimized src={src} width={560} height={700} alt={"Образ " + (i + 1)}/>
          </div>)}
        </div>}
      </div>;

    case "WISHLIST":
      return <div className={s.wishes}>
        <div className={s.lily} aria-hidden="true"/>
        <div>
          {heading("Пожелания")}
          <div className={s.gifts} {...part(code, "copy")}>
            {wishes.text && <p>{wishes.text}</p>}
            {wishes.flowers && <p>{wishes.flowers}</p>}
            {wishes.gifts.length > 0 && <ul>
              {wishes.gifts.map(({ title, href }, i) => <li key={i}>
                {href ? <a href={href} target="_blank" rel="noopener noreferrer">{title}</a> : title}
              </li>)}
            </ul>}
          </div>
        </div>
      </div>;

    case "COORDINATOR":
      return <div className={s.host}>
        {contact.photo && <div {...part(code, "picture")} className={s.face}>
          <Image unoptimized src={contact.photo} width={480} height={560} alt=""/>
        </div>}
        <div>
          {heading(contact.role || "Координатор свадьбы")}
          {contact.name && <h3 {...part(code, "caption")}><ContactName>{contact.name}</ContactName></h3>}
          {d.headings?.COORDINATOR && contact.role && d.headings.COORDINATOR !== contact.role && <p>{contact.role}</p>}
          <div {...part(code, "copy")}>
            <ContactActions contact={contact} demo={demo} className={s.contact} call={<Call/>} message={<Message/>}/>
          </div>
        </div>
      </div>;

    case "FAQ":
      return <div className={s.faq}>
        {heading("Вопросы и ответы")}
        <div>{d.faq.map(({question, answer}, i) =>
          <details key={i}>
            <summary {...part(code, "caption")}>{question}</summary>
            <p {...part(code, "copy")}>{answer}</p>
          </details>)}
        </div>
      </div>;
    default:
      return null;
  }
}

export function LakeAfter({ invitation: d, layout, demo, exampleAlbum }: StudioPresentation & { exampleAlbum?: string[] }) {
  const { thanks, portrait } = d;
  if (!thanks) return null;
  const { part, words } = designLayers(layout);
  const title = d.headings?.POST_WEDDING;
  return <div className={s.after}>
    <div className={s.farewell}>
      {portrait && <div className={s.lastPhoto} {...part("POST_WEDDING", "picture")}>
        <Image unoptimized loading="eager" src={portrait.url} width={800} height={1000} alt="Свадебная фотография"
          style={{objectPosition:portrait.position, objectFit:portrait.fit, transformOrigin:portrait.position,
            transform:"scale("+portrait.zoom+")"}}/>
      </div>}
      <div className={s.gratitude}>
        <h1 {...part("POST_WEDDING", "title")}>{words("POST_WEDDING", "title", title || "Спасибо!", !demo && !!title)}</h1>
        {thanks.text && <p {...part("POST_WEDDING", "copy")}>{thanks.text}</p>}
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
        {portrait && !thanks.url && demo && <DemoAlbum photos={exampleAlbum}/>}
      </div>
    </div>
    <div className={s.shore} aria-hidden="true"/>
    {d.signature !== undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
  </div>;
}
