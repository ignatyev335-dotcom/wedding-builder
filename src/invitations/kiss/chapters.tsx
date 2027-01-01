import Image from "next/image";
import Link from "next/link";
import { ContactActions, ContactName } from "../contact-actions";
import type { StudioChapter, StudioPresentation } from "../contract";
import { DemoAlbum } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { StoryGallery } from "../story-gallery";
import { KissPhotos } from "./photos";
import s from "./chapters.module.css";

function HeartPin() {
  return <svg className={s.pin} viewBox="0 0 124 146" aria-hidden="true">
    <g transform="rotate(13 64 68)">
      <path d="M66 142Q12 82 12 57A52 52 0 1 1 116 57Q115 86 66 142" fill="var(--ink)"/>
      <path d="M61 138Q7 80 7 55C5 23 30 3 58 3C89 2 110 24 110 54Q110 82 61 138Z"
        fill="var(--red)" stroke="var(--paper)" strokeWidth="4"/>
      <path d="M59 85C45 70 27 64 27 46C27 26 49 23 58 41C66 20 90 23 90 43C90 59 72 69 59 85Z" fill="var(--paper)"/>
    </g>
  </svg>;
}

// Broad opaque strokes preserve the chosen colours, with bristles at the edges.
const marks = [
  "M5 8 9 23 10 5 15 13 16 3 23 5 24 15 27 4 41 8 44 3 51 9 55 6 55 17 58 8 62 12 65 7 68 20Q64 72 72 129L70 150 66 112 67 149 64 141 61 155 52 150 48 157 45 147 40 158 35 154 27 158 23 151 22 143 20 155 13 152 10 158Q0 91 5 8Z",
  "M7 16 10 6 12 28 15 4 19 14 27 8 32 14 34 5 41 7 44 3 51 12 53 6 61 4 61 28 66 10Q76 70 62 154L56 158 55 144 52 151 46 149 43 154 36 151 31 156 27 148 24 155 22 150 16 152 14 129 9 147 4 148Q12 72 6 43Z",
];

function Paint({ colors }: { colors: string[] }) {
  return <div className={s.paint} aria-hidden="true">
    {colors.map((color, i) => <svg key={i} viewBox="0 0 76 162" preserveAspectRatio="none" fill={color}>
      <path d={marks[i % marks.length]}/>
      <path d="M5 151Q0 129 3 78L6 127ZM71 87 70 17Q76 50 71 87ZM16 5 17 1 19 7Z"/>
    </svg>)}
  </div>;
}

export function KissChapter({ code, invitation: d, layout, demo, map }: StudioPresentation & { code: StudioChapter }) {
  const { part, words } = designLayers(layout);
  const { venue, travel, dress, wishes, contact } = d;
  function heading(fallback: string) {
    const title = code !== "COUNTDOWN" && code !== "CALENDAR" && d.headings?.[code];
    return <h2 {...part(code, "title")}>{words(code, "title", title || fallback, !demo && !!title)}</h2>;
  }
  switch (code) {
    case "GALLERY":
      if (!d.gallery.length && !d.storyText?.trim()) return null;
      return <div className={s.story}>
        <StoryGallery invitation={d} layout={layout} demo={demo}>
          <div className={s.spread}>
            {heading("Наша история")}
            {d.gallery.length > 0 && <div className={s.photos} {...part(code, "picture")}>
              <KissPhotos photos={d.gallery}/>
            </div>}
            {d.storyText?.trim() && <p {...part(code, "copy")} data-story="">{d.storyText.trim()}</p>}
          </div>
        </StoryGallery>
      </div>;

    case "MAP":
      return <div className={s.meet}>
        {heading("Место встречи")}
        {venue.photo && <div className={s.venue} data-venue-photo="" {...part(code, "picture")}>
          <Image unoptimized src={venue.photo} width={1100} height={780} alt="Фото площадки"/>
          <HeartPin/>
        </div>}
        <div className={s.address}>
          {!venue.photo && <HeartPin/>}
          {venue.name && <h3 {...part(code, "caption")}>{venue.name}</h3>}
          {venue.address && <p {...part(code, "copy")}>{venue.address}</p>}
          {!demo && map && <div {...part(code, "action")}>{map}</div>}
        </div>
      </div>;

    case "TRANSFER":
      return <div className={s.ride}>
        <div>
          {heading("Трансфер")}
          {travel.time && <time {...part(code, "caption")}>{travel.time}</time>}
        </div>
        <div className={s.car} aria-hidden="true"/>
        {(travel.from || travel.details) && <div className={s.pickup} {...part(code, "copy")}>
          {travel.from && <p className={s.pickupSpot}>{travel.from}</p>}
          {travel.details && <p>{travel.details}</p>}
        </div>}
      </div>;

    case "DRESS_CODE":
      return <div className={s.looks}>
        {heading("Дресс-код")}
        {dress.colors.length > 0 && <>
          <div {...part(code, "picture")}><Paint colors={dress.colors}/></div>
          <p {...part(code, "copy")}>{words(code, "copy", "Будем рады видеть вас в этих оттенках.")}</p>
        </>}
        {dress.photos.length > 0 && <div className={s.runway} {...part(code, "action")}>
          {dress.photos.map((src, i) =>
            <Image key={i} unoptimized src={src} width={560} height={700} alt={"Образ " + (i + 1)}/>)}
        </div>}
      </div>;

    case "WISHLIST":
      return <div className={s.wishes}>
        <div className={s.cake} aria-hidden="true"/>
        <div>
          {heading("Пожелания")}
          <div className={s.list} {...part(code, "copy")}>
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
          <Image unoptimized src={contact.photo} width={480} height={480} alt=""/>
        </div>}
        <div>
          {heading(contact.role || "Координатор свадьбы")}
          {contact.name && <h3 {...part(code, "caption")}><ContactName>{contact.name}</ContactName></h3>}
          {d.headings?.COORDINATOR && contact.role && d.headings.COORDINATOR !== contact.role && <p>{contact.role}</p>}
          <div {...part(code, "copy")}>
            <ContactActions contact={contact} className={s.call} demo={demo}
              call={<svg viewBox="0 0 42 42" aria-hidden="true" fill="currentColor">
                <path d="M4 5 12 2 19 13 14 19Q18 26 24 28L29 22 40 29 38 37Q36 41 30 39C16 36 4 25 2 11Q1 7 4 5Z"/>
                <path d="M23 7Q34 7 35 18M23 2Q38 2 40 18" fill="none" stroke="currentColor" strokeWidth="2.5"/>
              </svg>}
              message={<svg viewBox="0 0 42 42" aria-hidden="true" fill="currentColor">
                <path fillRule="evenodd" d="M9 29C-9 13 9 2 22 3C48 3 48 32 21 33L6 41ZM10 15H15V20H10ZM19 15H24V20H19ZM28 15H33V20H28Z"/>
              </svg>}/>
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

export function KissAfter({ invitation: d, layout, demo, exampleAlbum }: StudioPresentation & { exampleAlbum?: string[] }) {
  const { thanks, portrait } = d;
  if (!thanks) return null;
  const { part, words } = designLayers(layout);
  const title = d.headings?.POST_WEDDING;
  return <div className={s.after}>
    <div className={s.toast}>
      {portrait && <div className={s.portrait} {...part("POST_WEDDING", "picture")}>
        <Image unoptimized loading="eager" src={portrait.url} width={800} height={1000} alt="Свадебная фотография"
          style={{objectPosition:portrait.position, objectFit:portrait.fit, transformOrigin:portrait.position,
            transform:"scale("+portrait.zoom+")"}}/>
      </div>}
      <div className={s.thanks}>
        <h1 {...part("POST_WEDDING", "title")}>{words("POST_WEDDING", "title", title || "Спасибо!", !demo && !!title)}</h1>
        {thanks.text && <p {...part("POST_WEDDING", "copy")}>{thanks.text}</p>}
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
        {portrait && !thanks.url && demo && <DemoAlbum photos={exampleAlbum}/>}
      </div>
    </div>
    {d.signature !== undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
  </div>;
}
