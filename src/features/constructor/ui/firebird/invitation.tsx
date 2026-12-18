"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { coordinatorNumber } from "@/entities/wedding/coordinator";
import {
  normalizeBlockOrder, type ContentBlockCode, type LanguageCode, type PersonalizedGuest, type WeddingBuilderData,
} from "@/entities/wedding/model";
import type { StudioBlock } from "@/features/studio/sections";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import type { CoverPreviewFeed } from "../../lib/cover-preview-feed";
import type { coverSources } from "../../lib/cover-sources";
import { InteractiveYandexMap } from "../theme/guest-experience";
import { giftDestination } from "../theme/guest-flow";
import { FirebirdCover } from "./cover";
import { Embroidery, Moment, Vine } from "./ornament";
import { PaintedMonth, TeremClock } from "./time";
import s from "./invitation.module.css";

const empty = () => null;
const idle = () => () => {};

type Props = {
  feed?: CoverPreviewFeed;
  data: WeddingBuilderData;
  language: LanguageCode;
  cover: ReturnType<typeof coverSources>;
  prefix: string;
  guest: PersonalizedGuest | null;
  editing: boolean;
  rehearsal: boolean;
  after: boolean;
  control?: (code: StudioBlock | "HERO") => ReactNode;
  question: string;
  reply: ReactNode;
};

function Album({photos, language}:{photos:string[]; language:LanguageCode}) {
  const strip = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [open, close, prev, next] = {
    RU:["Увеличить фото","Закрыть","Назад","Вперёд"],
    EN:["Enlarge photo","Close","Previous","Next"], ZH:["放大照片","关闭","上一张","下一张"],
  }[language];
  const move = (step:number) => setIndex(i=>(i+step+photos.length)%photos.length);
  function turn(direction:number) {
    const row = strip.current;
    if (!row) return;
    const edge = row.scrollWidth-row.clientWidth;
    const step = row.children[0].clientWidth+16;
    const left = direction > 0 && row.scrollLeft >= edge-1 ? 0
      : direction < 0 && row.scrollLeft <= 1 ? edge : row.scrollLeft+step*direction;
    row.scrollTo({left});
  }
  return <>
    <div className={s.strip} ref={strip}>
      {photos.map((src,i)=><button type="button" key={i} aria-label={open+" "+(i+1)}
        onClick={()=>{setIndex(i); dialog.current?.showModal();}}>
        <Image src={src} width={480} height={640} unoptimized alt=""/>
      </button>)}
    </div>
    {photos.length>1 && <div className={s.turn}>
      <button type="button" aria-label={prev} onClick={()=>turn(-1)}>‹</button>
      <Vine/>
      <button type="button" aria-label={next} onClick={()=>turn(1)}>›</button>
    </div>}
    <dialog className={s.loupe} ref={dialog} aria-label={open}
      onKeyDown={e=>{ if(e.key==="ArrowLeft") move(-1); if(e.key==="ArrowRight") move(1); }}>
      <Image src={photos[index] ?? photos[0]} width={900} height={1200} unoptimized alt={String(index+1)}/>
      <div>
        {photos.length>1 && <button type="button" aria-label={prev} onClick={()=>move(-1)}>‹</button>}
        <button type="button" onClick={()=>dialog.current?.close()}>{close}</button>
        {photos.length>1 && <button type="button" aria-label={next} onClick={()=>move(1)}>›</button>}
      </div>
    </dialog>
  </>;
}

export function FirebirdInvitation({data:d, language, cover, prefix, guest, editing, rehearsal, after,
  feed, control, question, reply}:Props) {
  const draft = useSyncExternalStore(feed?.subscribe ?? idle, feed?.getSnapshot ?? empty, empty);
  const crop = draft?.patch.cropMobile ?? draft?.patch.cropDesktop ?? cover.casketCrop;
  const t = weddingCopy[language];
  const word = (ru:string,en:string,zh:string)=>({RU:ru,EN:en,ZH:zh})[language];
  const {platformContent:platform, moduleVisibility:show, hiddenBlocks:hidden} = d;
  const to = guest?.salutation || (guest?.name && [guest.name,guest.isCouple && guest.partnerName].filter(Boolean).join(" и "));
  const names = [d.partnerOneName,d.partnerTwoName].filter(Boolean).join(word(" да "," & "," 与 "));
  const phone = coordinatorNumber(d.coordinatorPhone);
  const showcase = d.siteId==="quiz-draft" && d.slug==="firebird-demo";
  const canReply = !after && platform.rsvpEnabled && show.RSVP;

  function leaf(code:StudioBlock | "POST_WEDDING", content:ReactNode) {
    return <section key={code} id={prefix+code} data-vowly-block={code} className={s.leaf}>
      <div className={s.page}>{content}</div>
      {code !== "POST_WEDDING" && control?.(code)}
    </section>;
  }

  const chapters:Partial<Record<ContentBlockCode,ReactNode>> = {};
  if (!hidden?.includes("GALLERY") && d.galleryPhotos.length) chapters.GALLERY = leaf("GALLERY",<>
    <h2>{word("Наша история","Our story","我们的故事")}</h2>
    <Album photos={d.galleryPhotos} language={language}/>
  </>);
  if (!after && show.COUNTDOWN) chapters.COUNTDOWN = leaf("COUNTDOWN",<>
    <h2>{d.countdownTitle || word("До свадьбы","Counting down","婚礼倒计时")}</h2>
    <TeremClock date={d.weddingDate} time={d.ceremonyTime} language={language}/>
  </>);
  if (!after && platform.timelineEnabled && show.TIMELINE) chapters.TIMELINE = leaf("TIMELINE",<>
    <Image className={s.feast} src="/vowly/firebird/feast.webp" width={650} height={434} unoptimized alt=""/>
    <h2>{word("Программа дня","The wedding day","婚礼流程")}</h2>
    <ol className={s.procession}>{d.timelineEvents.map(event=>event.title.trim() && <li key={event.id}>
      <time dateTime={event.time}>{event.time}</time>
      <span><Moment title={event.title}/></span>
      <p>{event.title}</p>
    </li>)}</ol>
    <Vine/>
  </>);
  if (!after && platform.dressCodeEnabled && show.DRESS_CODE) chapters.DRESS_CODE = leaf("DRESS_CODE",<>
    <Vine/>
    <h2>{word("Наряды гостей","Dress code","着装建议")}</h2>
    <p>{word("Будем рады, если в вашем наряде встретится один из этих цветов.","We’d love to see you in these colours.","欢迎您选择以下色调的服装。")}</p>
    <div className={s.silk}>{d.colorPalette.map((color,i)=>
      <span key={i} role="img" aria-label={color} title={color} style={{backgroundColor:color}}/>)}</div>
    {!!d.dressMoodboard.length && <Album photos={d.dressMoodboard} language={language}/>}
  </>);
  if (!after && platform.mapEnabled && show.MAP) chapters.MAP = leaf("MAP",<>
    {d.venuePhoto ? <Image data-venue-photo="" className={s.place} src={d.venuePhoto} width={760} height={500} unoptimized
      alt={word("Место встречи","Venue","婚礼场地")}/> : <Embroidery kind="gate"/>}
    <div className={s.caption}>
      <h2>{d.venueName || word("Место встречи","The venue","婚礼场地")}</h2>
      <p>{d.venueAddress || word("Адрес сообщим позже","Address to follow","地址稍后公布")}</p>
      {(d.venueAddress || (d.mapLatitude != null && d.mapLongitude != null)) &&
        <InteractiveYandexMap address={d.venueAddress} language={language} latitude={d.mapLatitude} longitude={d.mapLongitude}/>}
    </div>
  </>);
  if (!after && show.TRANSFER) chapters.TRANSFER = leaf("TRANSFER",<>
    <div className={s.journey} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none">
        <path pathLength="1" d="M1 97Q-4 86 13 79C42 69 25 62 17 58S9 49 23 45L61 33C83 26 55 25 68 20L81 14"/>
      </svg>
      <Embroidery kind="coach"/>
    </div>
    <div className={s.caption}>
      <h2>{word("Дорога на праздник","Getting there","交通安排")}</h2>
      {d.transferTime && <time className={s.hour}>{d.transferTime}</time>}
      {d.transferMeetingPoint && <p>{d.transferMeetingPoint}</p>}
      <p>{d.transferDescription || (!d.transferMeetingPoint && !d.transferTime &&
        word("Место и время сбора сообщим позже.","Pick-up details will follow.","集合时间和地点将另行通知。"))}</p>
      {showcase && <small className={s.note}>Пример маршрута. Время и место сбора условные.</small>}
    </div>
  </>);
  if (!after && !hidden?.includes("WISHLIST") && (d.wishlistText || d.noFlowersEnabled || d.wishlistItems.length)) {
    chapters.WISHLIST = leaf("WISHLIST",<>
      <div className={s.book}><h2>{word("Наши пожелания","Our wishes","我们的心愿")}</h2>
        <Embroidery kind="doves"/>
      </div>
      <div className={s.caption}>
        {d.wishlistText && <p>{d.wishlistText}</p>}
        {d.noFlowersEnabled && <p>{d.noFlowersText}</p>}
        {!!d.wishlistItems.length && <ul className={s.wishes}>{d.wishlistItems.map(item=>{
          const url = giftDestination(item,d.giftPaymentLink);
          const title = item.title || word("Подарок","Gift","礼物");
          return <li key={item.id}>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{title}</a> : title}</li>;
        })}</ul>}
        <Vine/>
      </div>
    </>);
  }
  if (!after && !hidden?.includes("COORDINATOR") && d.coordinatorName?.trim()) chapters.COORDINATOR = leaf("COORDINATOR",<>
    <div className={s.medallion}>
      <Image className={s.lamp} src="/vowly/firebird/lamp.webp" width={175} height={284} alt="" unoptimized/>
      {d.coordinatorPhoto && <Image src={d.coordinatorPhoto} className={s.face} width={224} height={224} alt="" unoptimized/>}
    </div>
    <h2>{d.coordinatorName}</h2>
    <p>{d.coordinatorRole || word("Координатор","Coordinator","婚礼统筹")}</p>
    {showcase && <details className={s.sample}>
      <summary>Связаться с Дарьей</summary>
      <p>Это пример. В вашем приглашении гости смогут позвонить или написать координатору по указанному вами номеру.</p>
    </details>}
    {!showcase && phone && <div className={s.contact}>
      <a href={"tel:"+phone}>{word("Позвонить","Call","致电")}</a>
      <a href={"sms:"+phone}>{word("Написать","Message","发短信")}</a>
    </div>}
  </>);
  const faqItems = d.faqItems.filter(item => item.question.trim() || item.answer.trim());
  if (!after && !hidden?.includes("FAQ") && faqItems.length) chapters.FAQ = leaf("FAQ",<>
    <h2>{word("Вопросы и ответы","Questions & answers","常见问题")}</h2>
    <div className={s.questions}>{faqItems.map(item=><details key={item.id}>
      <summary>{item.question || word("Вопрос","Question","问题")}</summary>
      <p>{item.answer}</p>
    </details>)}</div>
  </>);
  if (canReply || rehearsal) chapters.RSVP = leaf("RSVP",<>
    <div className={s.paper}>
      <Image className={s.pen} src="/vowly/firebird/quill.webp" unoptimized width={138} height={140} alt=""/>
      <h2>{question}</h2>
      <div className={s.reply}>{reply}</div>
    </div>
  </>);

  const order = normalizeBlockOrder(d.blockOrder);
  if (!after) chapters.WELCOME = !hidden?.includes("WELCOME") && platform.greetingEnabled && leaf("WELCOME",<>
    <div className={s.greeting}>
      <div className={s.letter}>
        <h2>{to || (showcase ? word("Дорогие Анна и Илья!", "Dear Anna and Ilya!", "亲爱的安娜和伊利亚！") : t.dearGuests)}</h2>
        <p>{d.invitationText.trim() || t.welcome}</p>
        <Vine/>
      </div>
    </div>
    <div className={s.spring}><PaintedMonth date={d.weddingDate} language={language}/></div>
  </>);

  const root = s.story+" wedding-site-preview";
  const summer = d.russianEdition === "SUMMER";
  if (rehearsal) return <div className="public-invitation" data-invitation-ready="true" data-public-theme="FIREBIRD">
    {!canReply && <p data-rsvp-hidden="">{after ? "После свадьбы гости не видят анкету." : "Анкета сейчас скрыта в приглашении. Здесь её можно проверить."}</p>}
    <article className={root} data-summer={summer || undefined} data-invitation-theme="FIREBIRD" lang={language.toLowerCase()}>{chapters.RSVP}</article>
  </div>;

  return <article className={root} data-invitation-theme="FIREBIRD" lang={language.toLowerCase()}
    data-summer={summer || undefined} data-demo={showcase || undefined} data-reader={!editing || undefined}>
    <section className={s.hero} data-vowly-block="HERO" id={prefix+"HERO"}>
      <FirebirdCover key={editing ? "editor" : "guest"} first={d.partnerOneName} second={d.partnerTwoName} date={d.weddingDate}
        language={language} {...cover} casketCrop={crop} editing={editing} postWedding={after} summer={summer}/>
      {control?.("HERO")}
    </section>
    {after ? leaf("POST_WEDDING",<>
      <Embroidery kind="vows"/><h2>{word("Спасибо, что были рядом","Thank you for being with us","感谢您的陪伴")}</h2>
      <p>{d.postWeddingThankYouText}</p>
      {showcase && !!d.galleryPhotos.length && <a className={s.action} href={"#"+prefix+"GALLERY"}>Смотреть фотографии</a>}
      {d.postWeddingPhotoUrl && <a className={s.action} href={d.postWeddingPhotoUrl} target="_blank" rel="noopener noreferrer">
        {word("Смотреть фотографии","View photos","查看照片")}</a>}
    </>) : order[0] === "WELCOME" && chapters.WELCOME}
    <div className={s.chapters+" wedding-sortable-blocks"}>{order.map(code => code === "WELCOME" && order[0] === code ? null : chapters[code])}</div>
    <footer className={s.farewell}>
      <div>{summer ? <Vine/> : <Embroidery kind="doves"/>}<p>{word("С любовью","With love","爱你们的")}</p><strong>{names}</strong></div>
      {showcase && !after && <Link className={s.action} href="/demo/firebird/after-wedding">Как выглядит после свадьбы</Link>}
      {!d.removeBranding && <small>{/пара зов[её]т/i.test(platform.footerText)
        ? <Link href="/">{platform.footerText}</Link> : <>{platform.footerText} <Link href="/">Пара зовёт</Link></>}</small>}
    </footer>
  </article>;
}
