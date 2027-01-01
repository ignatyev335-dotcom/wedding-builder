import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { useId } from "react";
import { ContactActions, ContactName } from "../contact-actions";
import type { StudioChapter, StudioPresentation } from "../contract";
import { DemoAlbum } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { StoryGallery } from "../story-gallery";
import { WindowPhotos } from "./photos";
import s from "./chapters.module.css";

// Every pane covers the same angle. The dye is a solid fill, independent of
// the leadwork, two curved reflections and the light cast on the wall.
function StainedGlass({ colors }: { colors: string[] }) {
  const count = colors.length;
  const id = useId();
  function point(turn: number, radius: number) {
    const angle = Math.PI * turn / count;
    return [-Math.cos(angle) * radius, -Math.sin(angle) * radius].map(v => v.toFixed(3)).join(" ");
  }
  return <svg className={s.glass} viewBox="0 0 360 184" aria-hidden="true" fill="none" strokeLinejoin="round">
    <defs>
      <radialGradient id={id + "-light"} cx=".5" cy="1" r=".5" gradientTransform="translate(0 -1) scale(1 2)">
        <stop stopColor="#fff4b7" stopOpacity=".84"/>
        <stop offset=".29" stopColor="#ffe387" stopOpacity=".27"/>
        <stop offset=".54" stopColor="white" stopOpacity="0"/>
        <stop offset=".9" stopColor="#271629" stopOpacity=".02"/>
        <stop offset="1" stopColor="#28182a" stopOpacity=".24"/>
      </radialGradient>
      <linearGradient id={id + "-facet"} gradientTransform="rotate(32 .5 .5)">
        <stop stopColor="#fff9d8" stopOpacity=".58"/>
        <stop offset=".42" stopColor="#fff9d8" stopOpacity=".2"/>
        <stop offset=".43" stopColor="#0d193e" stopOpacity=".17"/>
        <stop offset=".89" stopColor="#ffe9ad" stopOpacity=".4"/>
      </linearGradient>
    </defs>
    <g transform="translate(180 171)" stroke="currentColor">
      <path d="M-171 0a171 171 0 0 1 342 0" strokeWidth="1.5"/>
      <path d="M-164 0a164 164 0 0 1 328 0Z" fill="#af8044" strokeWidth="3"/>
      {colors.map((color, i) => <g key={i}>
        <path d={`M0 0L${point(i, 159)}A159 159 0 0 1 ${point(i + 1, 159)}Z`}
          fill={color} strokeWidth="2.7"/>
        <path d={`M${point(i + .04, 154)}A154 154 0 0 1 ${point(i + .95, 154)}`}
          stroke="#fff9df" strokeOpacity=".58" strokeWidth="2.6"/>
        <g transform={`rotate(${-90 + 180 * (i + .5) / count})`}>
          <path d="M0-158C-3-136-31-133 0-98C31-133 3-136 0-158Z" fill={`url(#${id}-facet)`} strokeWidth="1.7"/>
          <path d="M-6-128Q-4-121 2-115" stroke="#fff" strokeWidth="2" opacity=".75"/>
          <path d="M0-98V-73M0-72C-10-66-12-55 0-45C12-55 10-66 0-72Z" strokeWidth="1.45" fill={`url(#${id}-facet)`}/>
        </g>
      </g>)}
      <path d="M-159 0a159 159 0 0 1 318 0Z" fill={`url(#${id}-light)`} strokeWidth="1.8"/>
      <path d="M-124 0a124 124 0 0 1 248 0M-37 0a37 37 0 0 1 74 0" stroke="#fff1ba" opacity=".58"/>
      <path d="M-126 0a126 126 0 0 1 252 0M-43 0a43 43 0 0 1 86 0" strokeWidth="1.8"/>
      <path d="M-35 0a35 35 0 0 1 70 0Z" fill="currentColor"/>
      <path d="M-22 0a22 22 0 0 1 44 0M-14 0a14 14 0 0 1 28 0" stroke="var(--gold)" strokeWidth="3"/>
      <path d="M-178 0H178M-171 7H171" strokeWidth="3"/>
    </g>
  </svg>;
}

function Swifts() {
  return <svg viewBox="0 0 310 87" className={s.swifts} aria-hidden="true" fill="currentColor">
    <path d="M4 71Q44 41 110 64T197 57Q215 33 175 32T139 56Q141 76 189 74Q232 73 260 40"
      stroke="#aa664d" strokeWidth="1.2" strokeDasharray="2 5" strokeLinecap="round" fill="none"/>
    <path d="M262 35Q285 24 303 28Q290 20 277 22Q277 18 281 16Q275 15 271 19Q263 10 238 5Q253 14 264 25L252 35L261 31L257 38Z"/>
    <path d="M119 60Q107 44 80 38Q96 37 108 42Q111 38 116 38L114 42Q126 35 132 18Q136 33 120 48L128 58L119 53Z"/>
  </svg>;
}

export function WindowsChapter({ code, invitation: d, layout, demo, map }: StudioPresentation & { code: StudioChapter }) {
  const { part, words } = designLayers(layout);
  const { venue, travel, dress, wishes, contact } = d;
  function heading(fallback: string) {
    const title = code !== "COUNTDOWN" && code !== "CALENDAR" && d.headings?.[code];
    return <h2 {...part(code, "title")}>{words(code, "title", title || fallback, !demo && !!title)}</h2>;
  }
  switch (code) {
    case "GALLERY":
      return <div className={s.alley}>
        <StoryGallery invitation={d} layout={layout} demo={demo}>
          <div className={s.story}>
            {heading("Наша история")}
            {d.gallery.length > 0 && <div className={s.series} {...part(code, "picture")}>
              <WindowPhotos photos={d.gallery}/>
            </div>}
            {d.storyText?.trim() && <p {...part(code, "copy")} data-story="">{d.storyText.trim()}</p>}
          </div>
        </StoryGallery>
      </div>;

    case "MAP":
      return <div className={s.lit} data-stationary-paper="">
        <div className={s.street}>
          {venue.photo && <div className={s.house} data-venue-photo="" {...part(code, "picture")}>
            <Image unoptimized src={venue.photo} width={1100} height={780} alt="Фото площадки"/>
          </div>}
          <div>
            {heading("Место встречи")}
            {(venue.name || venue.address) && <div className={s.enamel}>
              {venue.name && <h3 {...part(code, "caption")}>{venue.name}</h3>}
              {venue.address && <p {...part(code, "copy")}>{venue.address}</p>}
            </div>}
            {!demo && map && <div {...part(code, "action")}>{map}</div>}
          </div>
        </div>
      </div>;

    case "TRANSFER":
      return <div className={s.lit} data-stationary-paper="">
        <div className={s.route}>
          {heading("Трансфер")}
          <div className={s.departure}>
            {travel.time && <time {...part(code, "caption")}>{travel.time}</time>}
            {(travel.from || travel.details) && <div {...part(code, "copy")}>
              {travel.from && <p className={s.station}>{travel.from}</p>}
              {travel.details && <p>{travel.details}</p>}
            </div>}
          </div>
        </div>
      </div>;

    case "DRESS_CODE":
      return <div className={s.lit} data-stationary-paper="">
        <div className={s.attire}>
          <div>
            {heading("Дресс-код")}
            {dress.colors.length > 0 && <>
              <div {...part(code, "picture")}><StainedGlass colors={dress.colors}/></div>
              <p {...part(code, "copy")}>{words(code, "copy", "Будем рады видеть вас в этих оттенках.")}</p>
            </>}
          </div>
          {dress.photos.length > 0 && <div className={s.outfits} {...part(code, "action")}>
            {dress.photos.map((src, i) =>
              <Image key={i} unoptimized src={src} width={560} height={720} alt={"Образ " + (i + 1)}/>)}
          </div>}
        </div>
      </div>;

    case "WISHLIST":
      return <div className={s.lit} data-stationary-paper="">
        <div className={s.flight}>
          <Swifts/>
          {heading("Пожелания")}
          <div {...part(code, "copy")}>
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
      return <div className={s.lit} data-stationary-paper="">
        <div className={s.bell}>
          {contact.photo && <div {...part(code, "picture")} className={s.face}>
            <Image unoptimized src={contact.photo} width={420} height={420} alt=""/>
          </div>}
          <div>
            {heading(contact.role || "Координатор свадьбы")}
            <h3 {...part(code, "caption")}><ContactName>{contact.name}</ContactName></h3>
            {d.headings?.COORDINATOR && contact.role && d.headings.COORDINATOR !== contact.role && <p>{contact.role}</p>}
            <div {...part(code, "copy")}>
              <ContactActions contact={contact} className={s.call} demo={demo}
                call={<Phone aria-hidden strokeWidth={1.45}/>} message={<MessageCircle aria-hidden strokeWidth={1.45}/>}/>
            </div>
          </div>
        </div>
      </div>;

    case "FAQ":
      return <div className={s.lit} data-stationary-paper="">
        <div className={s.help}>
          {heading("Вопросы и ответы")}
          <div>{d.faq.map(({question, answer}, i) =>
            <details key={i}>
              <summary {...part(code, "caption")}>{question}</summary>
              <p {...part(code, "copy")}>{answer}</p>
            </details>)}
          </div>
        </div>
      </div>;
    default:
      return null;
  }
}

export function WindowsAfter({ invitation: d, layout, demo, exampleAlbum }: StudioPresentation & { exampleAlbum?: string[] }) {
  const { thanks, portrait } = d;
  if (!thanks) return null;
  const { part, words } = designLayers(layout);
  const title = d.headings?.POST_WEDDING;
  return <div className={s.morning}>
    <div className={s.dawn}>
      {portrait && <div className={s.portrait} {...part("POST_WEDDING", "picture")}>
        <Image unoptimized loading="eager" src={portrait.url} width={800} height={1000} alt="Свадебная фотография"
          style={{objectPosition:portrait.position, objectFit:portrait.fit}}/>
      </div>}
      <div className={s.thanks}>
        <Swifts/>
        <h1 {...part("POST_WEDDING", "title")}>{words("POST_WEDDING", "title", title || "Спасибо!", !demo && !!title)}</h1>
        {thanks.text && <p {...part("POST_WEDDING", "copy")}>{thanks.text}</p>}
        {portrait && thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
        {portrait && !thanks.url && demo && <DemoAlbum photos={exampleAlbum}/>}
      </div>
    </div>
    {d.signature !== undefined && <Link className={s.signature} href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
  </div>;
}
