"use client";

import Image from "next/image";
import Link from "next/link";
import { Camera, Heart, PartyPopper, Sparkles } from "lucide-react";
import { type ReactNode } from "react";
import { blockSpacing } from "../block-spacing";
import { ContactActions, ContactName } from "../contact-actions";
import type { StudioChapter as Chapter, StudioPresentation } from "../contract";
import { Album, Calendar, Countdown, DemoAlbum, Names } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import { eventArt } from "../program-art";
import { StoryGallery } from "../story-gallery";
import { ScarfCover } from "./card";
import { Beads, SilkFan } from "./ornaments";
import s from "./scarf.module.css";

const styles: Record<Chapter, string> = {
  WELCOME: s.greeting, CALENDAR: s.date, GALLERY: s.story, MAP: s.manor,
  TIMELINE: s.plan, DRESS_CODE: s.dress, WISHLIST: s.wishes, COORDINATOR: s.host,
  TRANSFER: s.route, RSVP: s.reply, FAQ: s.questions, COUNTDOWN: s.timer,
};

function EventDrawing({ kind }: { kind: ReturnType<typeof eventArt> }) {
  const symbol = { photo: Camera, party: PartyPopper, heart: Heart, neutral: Sparkles };
  if (kind === "photo" || kind === "party" || kind === "heart" || kind === "neutral") {
    const Icon = symbol[kind];
    return <Icon strokeWidth={1.4}/>;
  }
  const file = kind === "travel" ? "bus" : kind === "flowers" ? "bloom" : kind;
  return <Image alt="" width={240} height={250} unoptimized src={"/invitations/scarf/" + file + ".webp"}/>;
}

export function ScarfInvitation({ invitation: d, prefix, edit, demo, reply, map, rehearsal, exampleAlbum, layout }:
  StudioPresentation & { exampleAlbum?: string[] }) {
  const { headings, contact, travel, venue, dress, wishes, thanks, portrait, couple } = d;
  const { part, sheet, words, extras, root } = designLayers(layout, portrait ? 1 : 0);
  function title(code: Exclude<Chapter, "WELCOME" | "COUNTDOWN" | "CALENDAR"> | "FOOTER" | "POST_WEDDING", fallback: string) {
    return words(code, "title", headings?.[code] || fallback, !demo && !!headings?.[code]);
  }
  const farewell = title("FOOTER","До встречи!");
  const farewellLength = typeof farewell === "string" ? farewell.length : 0;
  const time = d.startsAt ? new Date(d.startsAt).toLocaleTimeString("ru", {
    timeZone:"Europe/Moscow", hour:"2-digit", minute:"2-digit",
  }) : "";
  const scheduleRow = d.schedule.length <= 5 && d.schedule.every(({title}) => title.length <= 24);
  const chapters: Record<Chapter, ReactNode> = {
    WELCOME: <>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting !== "Дорогие гости!")}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
    </>,
    CALENDAR: <>
      <div className={s.calendar}>
        <span className={s.day} aria-hidden="true">{Number(d.date.slice(8,10))}</span>
        <div>
          <Calendar s={s} date={d.date} layer={part("CALENDAR","picture")}/>
          {time && time !== "00:00" && <p {...part("CALENDAR","title")}>Начало в {time}</p>}
        </div>
      </div>
      <span className={s.trim} aria-hidden="true"/>
    </>,
    GALLERY: <StoryGallery invitation={d} demo={demo} layout={layout}>
      <div className={s.storybook}>
        <Album s={s} title={title("GALLERY","Наша история")} photos={d.gallery} text={d.storyText} layout={layout}/>
      </div>
    </StoryGallery>,
    MAP: <>
      <div className={s.orchard} aria-hidden="true"/>
      <div className={s.manorBody}>
        <h2 {...part("MAP","title")}>{title("MAP","Место встречи")}</h2>
        {venue.photo && <figure className={s.garden} {...part("MAP","picture")}>
          <Image unoptimized loading="eager" data-venue-photo="" src={venue.photo} width={1100} height={600} alt="Место встречи"/>
        </figure>}
        <h3 {...part("MAP","caption")}>{venue.name}</h3>
        <p {...part("MAP","copy")}>{venue.address}</p>
        {map && <div {...part("MAP","action")}>{map}</div>}
      </div>
      <span className={s.trim} aria-hidden="true"/>
    </>,
    TIMELINE: <>
      <h2 {...part("TIMELINE","title")}>{title("TIMELINE","Программа дня")}</h2>
      <ol data-row={scheduleRow || undefined}>
        {d.schedule.map(({title: label, time, icon}, i) => {
          const kind = icon ?? eventArt(label);
          return <li key={i}>
            {kind !== "none" && <i aria-hidden {...part("TIMELINE",kind,i)}><EventDrawing kind={kind}/></i>}
            <time {...part("TIMELINE","caption",i)}>{time}</time>
            <span {...part("TIMELINE","copy",i)}>{label}</span>
          </li>;
        })}
      </ol>
    </>,
    DRESS_CODE: <>
      <div className={s.ribbon} aria-hidden="true"/>
      <h2 {...part("DRESS_CODE","title")}>{title("DRESS_CODE","Дресс-код")}</h2>
      {!!dress.colors.length && <>
        <p {...part("DRESS_CODE","copy")}>{words("DRESS_CODE","copy","Выберите близкий вам оттенок")}</p>
        <div {...part("DRESS_CODE","picture")}><SilkFan colors={dress.colors}/></div>
      </>}
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i) =>
        <figure key={i}><Image unoptimized src={src} width={540} height={740} alt={"Образ " + (i+1)}/></figure>)}</div>}
      <div className={s.border} aria-hidden="true"/>
    </>,
    WISHLIST: <>
      <div className={s.wishBody}>
        <h2 {...part("WISHLIST","title")}>{title("WISHLIST","Наши пожелания")}</h2>
        <div {...part("WISHLIST","copy")}>
          {wishes.text && <p>{wishes.text}</p>}
          {wishes.flowers && <p>{wishes.flowers}</p>}
          {wishes.gifts.map(({title,href},i) =>
            <p key={i}>{href ? <a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a> : title}</p>)}
        </div>
      </div>
      <span className={s.cards} aria-hidden="true"/>
    </>,
    COORDINATOR: <>
      <h2 {...part("COORDINATOR","title")}>{title("COORDINATOR",contact.role || "Координатор")}</h2>
      {contact.photo && <figure className={s.cameo} {...part("COORDINATOR","picture")}>
        <Image alt="" unoptimized src={contact.photo} width={430} height={530}/>
      </figure>}
      <div className={s.contactInfo}>
        {headings?.COORDINATOR && headings.COORDINATOR !== contact.role && <p>{contact.role}</p>}
        <h3 {...part("COORDINATOR","caption")}><ContactName>{contact.name}</ContactName></h3>
        <ContactActions className={s.contact} contact={contact} demo={demo}/>
      </div>
    </>,
    TRANSFER: <>
      <div className={s.river} aria-hidden="true"/>
      <div className={s.pickup}>
        <h2 {...part("TRANSFER","title")}>{title("TRANSFER","Трансфер")}</h2>
        <div {...part("TRANSFER","copy")}>
          {travel.time && <h3>{travel.time}</h3>}
          {travel.from && <p>{travel.from}</p>}
          {travel.details && <p>{travel.details}</p>}
        </div>
      </div>
    </>,
    RSVP: <div className={s.envelope}>
      <div className={s.letter}>
        <h2 {...part("RSVP","title")}>{title("RSVP","Вы будете с нами?")}</h2>
        {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
        <div {...part("RSVP","copy")}>{reply}</div>
      </div>
    </div>,
    FAQ: <>
      <h2 {...part("FAQ","title")}>{title("FAQ","Вопросы и ответы")}</h2>
      {d.faq.map(({question,answer}, i) => <details key={i} open={demo && i === 0}>
        <summary {...part("FAQ","caption")}><span>{question}</span></summary>
        <p {...part("FAQ","copy")}>{answer}</p>
      </details>)}
      <div className={s.tea} aria-hidden="true"/>
    </>,
    COUNTDOWN: <div className={s.necklace}>
      <Countdown s={s} fitDigits start={d.startsAt}
        title={words("COUNTDOWN","title",d.countdown,!demo && d.countdown !== "До свадьбы осталось")}
        headingProps={part("COUNTDOWN","title")} timerProps={part("COUNTDOWN","copy")}/>
      <div className={s.setting} aria-hidden="true"><Beads/></div>
    </div>,
  };
  const order: Chapter[] = rehearsal ? ["RSVP"] : thanks ? [] : d.chapters;
  return <article ref={blockSpacing(layout)} className={s.page+" "+root} data-edition="scarf" lang="ru">
    {!rehearsal && (thanks ?
      <section className={s.after} {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        {portrait && <figure {...part("POST_WEDDING","picture")}>
          <Image src={portrait.url} width={960} height={960} alt="Свадебная фотография" loading="eager" unoptimized/>
        </figure>}
        <div className={s.gratitude}>
          <h1 {...part("POST_WEDDING","title")}>{title("POST_WEDDING","Спасибо!")}</h1>
          <p {...part("POST_WEDDING","copy")}>{thanks.text}</p>
          {portrait && thanks.url && <a className={s.action} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть альбом</a>}
          {portrait && demo && <DemoAlbum photos={exampleAlbum}/>}
          <div className={s.signature}><Names s={s} couple={couple} fluid/></div>
        </div>
        <span className={s.trim} aria-hidden="true"/>{extras("POST_WEDDING")}
      </section> :
      <section className={s.cover} {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"}>
        <ScarfCover couple={couple} portrait={portrait} phone={d.mobilePortrait} layout={layout}/>{edit?.("HERO")}
      </section>)}
    {order.map(code => <section key={code} {...sheet(code)} className={styles[code]} data-vowly-block={code} id={prefix+code}>
      {chapters[code]}{extras(code)}{edit?.(code)}
    </section>)}
    {!rehearsal && !thanks && !d.hideFooter &&
      <footer className={s.farewell} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
        <div className={s.heart}>
          <h2 data-long={farewellLength > 24 ? "extended" : farewell !== "До встречи!" || undefined} {...part("FOOTER","title")}>{farewell}</h2>
        </div>
        <span className={s.trim} aria-hidden="true"/>{extras("FOOTER")}{edit?.("FOOTER")}
      </footer>}
    {!rehearsal && d.signature !== undefined && <Link prefetch={false} href="/">{d.signature || "Пара зовёт"}</Link>}
  </article>;
}
