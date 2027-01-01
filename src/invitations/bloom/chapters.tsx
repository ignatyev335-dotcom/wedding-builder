import Image from "next/image";
import Link from "next/link";
import { ContactActions, ContactName } from "../contact-actions";
import type { StudioChapter, StudioPresentation } from "../contract";
import { DemoAlbum } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { StoryGallery } from "../story-gallery";
import { BloomPhotos } from "./photos";
import s from "./chapters.module.css";

function Postmark() {
  return <div aria-hidden="true" className={s.postmark}>
    <span/>
    <svg viewBox="0 0 170 64" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <path d="M5 10c34-20 46 22 80 7s40 10 70 0M3 19c34-20 46 22 80 7s40 10 70 0M1 28c34-20 46 22 80 7s40 10 70 0"/>
      <circle cx="124" cy="31" r="29"/><circle cx="124" cy="31" r="25" strokeDasharray="1 3"/>
    </svg>
  </div>;
}

function Tandem() {
  return <svg className={s.tandem} viewBox="0 0 295 123" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.8" aria-hidden="true">
    <g strokeWidth="2">
      <path d="M23 52q15-2 26 0M9 65l26-1M16 77h8M4 78h5M89 116q56-4 124-1M266 112l24 2"/>
      <path d="M96 28C65 13 83 3 90 12C99-4 115 10 96 28ZM65 37C44 30 55 18 61 24C67 15 78 21 65 37Z"
        stroke="var(--rose)" fill="var(--rose)"/>
    </g>
    {[74,238].map(x=><g key={x} transform={"translate("+x+" 81)"}>
      <circle r="30" fill="var(--paper)" strokeWidth="4"/>
      <path d="M0-29V29M-29 0H29M-20-20L20 20M20-20L-20 20M-11-27L11 27M11-27L-11 27M27-11L-27 11M27 11L-27-11" strokeWidth="1" opacity=".52"/>
      <circle r="4" fill="currentColor"/>
    </g>)}
    <path d="M74 81l33-40 58 2 58-3-47 44-69-43 11 43Zm44 3 47-41 11 41M74 81l101 3M217 22l21 59" strokeWidth="4"/>
    <path d="M107 41l-3-12M165 43l-3-13M143 41l-5-19-20 1M218 23q-4-10-12-10c-12 0-8 12-1 8"/>
    <path d="M95 28l21-1M153 28h23" strokeWidth="7"/>
    {[118,176].map(x=><g key={x} transform={"translate("+x+" 84)"}>
      <circle r="9" fill="var(--ink)"/><path d="M0 0l7 12h7"/>
    </g>)}
    <path d="M225 21l36-5-3 20-25 4Z" fill="var(--pink)"/>
    <path d="M235 20l5 17M244 19l3 18M231 29l27-4" strokeWidth="1.6"/>
    <path d="M248 17q14-18 25-11q-5 9-25 11M238 18q-5-14-14-14q-1 9 14 14" fill="var(--blue)"/>
    <path d="M243 18C224 4 243-2 245 8C258-3 264 13 243 18" fill="var(--rose)" stroke="var(--rose)"/>
    <path d="M273 33l7-9M277 40l13-3M279 48l8 3" stroke="var(--rose)"/>
  </svg>;
}

function Wish() {
  return <svg className={s.ribbon} aria-hidden="true" viewBox="0 0 210 95"
    fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
    <path d="M99 35C25 84-10 15 26 10C46 6 76 18 101 36C133 4 189-11 191 20C193 46 133 53 105 36"/>
    <path d="M98 34C80 50 77 91 32 86M103 35C131 57 133 90 178 79M100 38C75 48 62 68 21 68M104 37C131 47 153 72 192 63"/>
    <path d="M100 31C87 22 87 46 101 46C116 47 115 28 102 29" fill="currentColor"/>
  </svg>;
}

function Phone() {
  return <svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
    <path d="M9 4l-5 5c1 10 12 22 23 23l5-6-8-7-5 4c-3-1-6-4-7-7l4-5Z"/>
    <path d="M21 5q9 1 10 10M20 10q5 0 6 6" strokeLinecap="round"/>
  </svg>;
}

function Chat() {
  return <svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
    <path d="M11 27Q3 24 3 16C3 0 33 0 33 16Q33 29 18 28L9 33Z"/>
    <path d="M18 22C4 13 16 8 18 14C22 8 32 14 18 22" fill="currentColor" strokeWidth="1"/>
  </svg>;
}

export function BloomChapter({ invitation: d, code, demo, layout, map }: StudioPresentation & { code: StudioChapter }) {
  const { part, words } = designLayers(layout);
  const { travel, venue, dress, wishes, contact } = d;
  function title(fallback: string) {
    const value = code !== "COUNTDOWN" && code !== "CALENDAR" && d.headings?.[code];
    return <h2 {...part(code, "title")}>{words(code, "title", value || fallback, !demo && !!value)}</h2>;
  }

  switch (code) {
    case "GALLERY": {
      const story = d.storyText?.trim();
      if (!d.gallery.length && !story) return null;
      return <div className={s.scenes}>
        <StoryGallery invitation={d} layout={layout} demo={demo}>
          <div className={s.story}>
            {title("Наша история")}
            {d.gallery.length > 0 && <div className={s.album} {...part(code, "picture")}>
              <BloomPhotos photos={d.gallery}/>
            </div>}
            {story && <p {...part(code, "copy")} data-story="">{story}</p>}
          </div>
        </StoryGallery>
      </div>;
    }

    case "MAP":
      return <div className={s.scenes}>
        <div className={s.postcard}>
          {title("Место встречи")}
          {venue.photo && <div className={s.mail} {...part(code, "picture")} data-venue-photo="">
            <div className={s.venue}><Image unoptimized src={venue.photo} width={1040} height={780} alt="Фото площадки"/></div>
            <Postmark/>
          </div>}
          <div className={s.address}>
            {!venue.photo && <Postmark/>}
            {venue.name && <h3 {...part(code,"caption")}>{venue.name}</h3>}
            {venue.address && <p {...part(code, "copy")}>{venue.address}</p>}
            {!demo && map && <div {...part(code, "action")}>{map}</div>}
          </div>
        </div>
      </div>;

    case "TRANSFER":
      return <div className={s.scenes}>
        <div className={s.ride}>
          {title("Трансфер")}
          <div className={s.trip}>
            {travel.time && <time {...part(code, "caption")} data-clock={/^\d{1,2}:\d{2}$/.test(travel.time)}>{travel.time}</time>}
            <Tandem/>
          </div>
          {(travel.from || travel.details) && <div {...part(code, "copy")} className={s.pickup}>
            {travel.from && <h3>{travel.from}</h3>}
            {travel.details && <p>{travel.details}</p>}
          </div>}
        </div>
      </div>;

    case "DRESS_CODE":
      return <div className={s.scenes}>
        <div className={s.styles}>
          <div className={s.palette}>
            {title("Дресс-код")}
            {dress.colors.length > 0 && <>
              <div {...part(code, "picture")} className={s.petals} aria-hidden="true" data-count={dress.colors.length}>
                {dress.colors.map((color,i)=><span key={i}><i style={{ backgroundColor: color }}/></span>)}
              </div>
              <p {...part(code, "copy")}>{words(code,"copy","Будем рады видеть вас в этих оттенках.")}</p>
            </>}
          </div>
          {dress.photos.length > 0 && <div className={s.looks} {...part(code, "action")}>
            {dress.photos.map((src,i)=><div key={i}>
              <Image unoptimized src={src} width={560} height={700} alt={"Образ " + (i + 1)}/>
            </div>)}
          </div>}
        </div>
      </div>;

    case "WISHLIST":
      return <div className={s.scenes}>
        <div className={s.gift}>
          <Wish/>
          {title("Пожелания")}
          <div className={s.wishes} {...part(code, "copy")}>
            {wishes.text && <p>{wishes.text}</p>}
            {wishes.flowers && <p>{wishes.flowers}</p>}
            {wishes.gifts.length > 0 && <ul>
              {wishes.gifts.map(({title: name, href},i)=><li key={i}>
                {href ? <a href={href} target="_blank" rel="noopener noreferrer">{name}</a> : name}
              </li>)}
            </ul>}
          </div>
        </div>
      </div>;

    case "COORDINATOR":
      return <div className={s.scenes}>
        <div className={s.contact}>
          {contact.photo && <div className={s.portrait} {...part(code, "picture")}>
            <Image unoptimized src={contact.photo} width={480} height={600} alt=""/>
            <svg viewBox="0 0 90 105" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" aria-hidden="true">
              <path d="M14 39L20 5M35 55L65 22M50 83L84 75"/>
            </svg>
          </div>}
          <div>
            {title(contact.role || "Координатор")}
            {contact.name && <h3 {...part(code, "caption")}><ContactName>{contact.name}</ContactName></h3>}
            {d.headings?.COORDINATOR && contact.role && d.headings.COORDINATOR !== contact.role && <p>{contact.role}</p>}
            <div {...part(code,"copy")}>
              <ContactActions contact={contact} demo={demo} className={s.actions} call={<Phone/>} message={<Chat/>}/>
            </div>
          </div>
        </div>
      </div>;

    case "FAQ":
      return <div className={s.scenes}>
        <div className={s.questions}>
          {title("Вопросы и ответы")}
          <div>
            {d.faq.map(({question, answer}, i)=><details key={i}>
              <summary {...part(code, "caption")}>{question}
                <svg viewBox="0 0 52 52" stroke="currentColor" strokeWidth="3" fill="none" aria-hidden="true">
                  <path fill="currentColor" stroke="none"
                    d="M26 6C31-3 47 3 41 16C56 16 53 36 41 35C47 48 32 54 26 45C18 55 5 47 11 36C-2 35-2 18 11 16C5 4 18-3 26 6Z"/>
                  <path d="M16 26H36M26 16V36" stroke="var(--paper)" strokeLinecap="round"/>
                </svg>
              </summary>
              <p {...part(code, "copy")}>{answer}</p>
            </details>)}
          </div>
        </div>
      </div>;
    default:
      return null;
  }
}

export function BloomAfter({ invitation: d, layout, demo, exampleAlbum }: StudioPresentation & { exampleAlbum?: string[] }) {
  if (!d.thanks) return null;
  const { part, words } = designLayers(layout);
  const { portrait, thanks } = d;
  const title = d.headings?.POST_WEDDING;
  return <div className={s.after}>
    <div className={s.thanks}>
      {portrait && <div className={s.snapshot} {...part("POST_WEDDING", "picture")}>
        <div>
          <Image unoptimized loading="eager" src={portrait.url} width={800} height={1000} alt="Свадебная фотография"
            style={{objectPosition:portrait.position, objectFit:portrait.fit, transformOrigin:portrait.position,
              transform:"scale("+portrait.zoom+")"}}/>
        </div>
      </div>}
      <div className={s.copy}>
        <h1 {...part("POST_WEDDING","title")}>{words("POST_WEDDING", "title", title || "Спасибо!", !demo && !!title)}</h1>
        {thanks.text && <p {...part("POST_WEDDING", "copy")}>{thanks.text}</p>}
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
        {portrait && !thanks.url && demo && <DemoAlbum photos={exampleAlbum}/>}
      </div>
    </div>
    {d.signature !== undefined && <Link prefetch={false} href="/" className={s.signature}>{d.signature || "Пара зовёт"}</Link>}
  </div>;
}
