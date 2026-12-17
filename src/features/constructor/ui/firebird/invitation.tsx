"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { coordinatorNumber } from "@/entities/wedding/coordinator";
import {
  normalizeBlockOrder, type ContentBlockCode, type LanguageCode, type PersonalizedGuest, type WeddingBuilderData,
} from "@/entities/wedding/model";
import type { StudioBlock } from "@/features/studio/sections";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import type { coverSources } from "../../lib/cover-sources";
import { InteractiveYandexMap } from "../theme/guest-experience";
import { giftDestination } from "../theme/guest-flow";
import { FirebirdCover, Feather } from "./cover";
import { Mark, Moment, Vine } from "./ornament";
import { PaintedMonth, PendantClock } from "./time";
import s from "./invitation.module.css";

type Props = {
  data: WeddingBuilderData;
  language: LanguageCode;
  cover: ReturnType<typeof coverSources>;
  prefix: string;
  guest: PersonalizedGuest | null;
  editing: boolean;
  rehearsal: boolean;
  after: boolean;
  control?: (code: StudioBlock | "HERO") => ReactNode;
  music: ReactNode;
  question: string;
  reply: ReactNode;
};

function Album({photos, language}:{photos:string[]; language:LanguageCode}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [open, close, prev, next] = {
    RU:["Увеличить фото","Закрыть","Назад","Вперёд"],
    EN:["Enlarge photo","Close","Previous","Next"], ZH:["放大照片","关闭","上一张","下一张"],
  }[language];
  const move = (step:number) => setIndex(i=>(i+step+photos.length)%photos.length);
  return <>
    <div className={s.strip}>
      {photos.map((src,i)=><button type="button" key={i} aria-label={open+" "+(i+1)}
        onClick={()=>{setIndex(i); dialog.current?.showModal();}}>
        <Image src={src} width={480} height={640} unoptimized alt=""/>
      </button>)}
    </div>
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
  control, music, question, reply}:Props) {
  const t = weddingCopy[language];
  const word = (ru:string,en:string,zh:string)=>({RU:ru,EN:en,ZH:zh})[language];
  const {platformContent:platform, moduleVisibility:show, hiddenBlocks:hidden} = d;
  const to = guest?.name && [guest.name,guest.isCouple && guest.partnerName].filter(Boolean).join(" & ");
  const names = [d.partnerOneName,d.partnerTwoName].filter(Boolean).join(word(" и "," & "," 与 "));
  const phone = coordinatorNumber(d.coordinatorPhone);
  const canReply = !after && platform.rsvpEnabled && show.RSVP;

  function leaf(code:StudioBlock | "POST_WEDDING", content:ReactNode, tone=s.paper) {
    return <section key={code} id={prefix+code} data-vowly-block={code} className={s.leaf+" "+tone}>
      <div className={s.page}>{content}</div>
      {code !== "POST_WEDDING" && control?.(code)}
    </section>;
  }

  const chapters:Partial<Record<ContentBlockCode,ReactNode>> = {};
  if (!hidden?.includes("GALLERY") && d.galleryPhotos.length) chapters.GALLERY = leaf("GALLERY",<>
    <Vine/><h2>{word("Наша история","Our story","我们的故事")}</h2>
    <Album photos={d.galleryPhotos} language={language}/>
  </>,s.lacquer);
  if (!after && show.COUNTDOWN) chapters.COUNTDOWN = leaf("COUNTDOWN",<>
    <h2>{d.countdownTitle || word("До свадьбы","Counting down","婚礼倒计时")}</h2>
    <PendantClock date={d.weddingDate} time={d.ceremonyTime} language={language}/>
  </>,s.scarlet);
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
    <Mark kind="bloom"/>
    <h2>{word("Наряды гостей","Dress code","着装建议")}</h2>
    <p>{word("Будем рады видеть вас в этих оттенках.","We’d love to see you in these colours.","欢迎您选择以下色调的服装。")}</p>
    <div className={s.silk}>{d.colorPalette.map((color,i)=>
      <span key={i} title={color} style={{backgroundColor:color}}/>)}</div>
    {!!d.dressMoodboard.length && <Album photos={d.dressMoodboard} language={language}/>}
  </>,s.lacquer);
  if (!after && platform.mapEnabled && show.MAP) chapters.MAP = leaf("MAP",<>
    {d.venuePhoto ? <Image className={s.place} src={d.venuePhoto} width={760} height={500} unoptimized
      alt={word("Место встречи","Venue","婚礼场地")}/> : <Mark kind="house"/>}
    <h2>{d.venueName || word("Место встречи","The venue","婚礼场地")}</h2>
    <p>{d.venueAddress || word("Адрес сообщим позже","Address to follow","地址稍后公布")}</p>
    {(d.venueAddress || (d.mapLatitude != null && d.mapLongitude != null)) &&
      <InteractiveYandexMap address={d.venueAddress} language={language} latitude={d.mapLatitude} longitude={d.mapLongitude}/>}
  </>);
  if (!after && show.TRANSFER) chapters.TRANSFER = leaf("TRANSFER",<>
    <Vine/><h2>{word("Дорога на праздник","Getting there","交通安排")}</h2>
    {d.transferTime && <time className={s.hour}>{d.transferTime}</time>}
    {d.transferMeetingPoint && <p>{d.transferMeetingPoint}</p>}
    <p>{d.transferDescription || (!d.transferMeetingPoint && !d.transferTime &&
      word("Место и время сбора сообщим позже.","Pick-up details will follow.","集合时间和地点将另行通知。"))}</p>
  </>,s.scarlet);
  if (!after && !hidden?.includes("WISHLIST") && (d.wishlistText || d.noFlowersEnabled || d.wishlistItems.length)) {
    chapters.WISHLIST = leaf("WISHLIST",<>
      <Feather/><h2>{word("Наши пожелания","Our wishes","我们的心愿")}</h2>
      {d.wishlistText && <p>{d.wishlistText}</p>}
      {d.noFlowersEnabled && <p>{d.noFlowersText}</p>}
      {d.wishlistItems.map(item=>{
        const url = giftDestination(item,d.giftPaymentLink);
        const title = item.title || word("Подарок","Gift","礼物");
        return url ? <a className={s.action} key={item.id} href={url} target="_blank" rel="noopener noreferrer">{title}</a>
          : <p key={item.id}>{title}</p>;
      })}
      <Vine/>
    </>);
  }
  if (!after && !hidden?.includes("COORDINATOR") && d.coordinatorName?.trim()) chapters.COORDINATOR = leaf("COORDINATOR",<>
    {d.coordinatorPhoto && <Image src={d.coordinatorPhoto} className={s.face} width={140} height={140} alt="" unoptimized/>}
    <h2>{d.coordinatorName}</h2>
    <p>{d.coordinatorRole || word("Координатор","Coordinator","婚礼统筹")}</p>
    {phone && <div className={s.contact}>
      <a href={"tel:"+phone}>{word("Позвонить","Call","致电")}</a>
      <a href={"sms:"+phone}>{word("Написать","Message","发短信")}</a>
    </div>}
  </>,s.lacquer);
  if (!after && !hidden?.includes("FAQ") && d.faqItems.length) chapters.FAQ = leaf("FAQ",<>
    <h2>{word("Вопросы и ответы","Questions & answers","常见问题")}</h2>
    <div className={s.questions}>{d.faqItems.map(item=><details key={item.id}>
      <summary>{item.question || word("Вопрос","Question","问题")}<Mark kind="sun"/></summary>
      <p>{item.answer}</p>
    </details>)}</div>
  </>);
  if (canReply || rehearsal) chapters.RSVP = leaf("RSVP",<>
    <Mark kind="letter"/><h2>{question}</h2>
    <div className={s.reply}>{reply}</div>
  </>,s.letter);

  const root = s.story+" wedding-site-preview";
  if (rehearsal) return <div className="public-invitation" data-invitation-ready="true" data-public-theme="FIREBIRD">
    {!canReply && <p data-rsvp-hidden="">{after ? "После свадьбы гости не видят анкету." : "Анкета сейчас скрыта в приглашении. Здесь её можно проверить."}</p>}
    <article className={root} data-invitation-theme="FIREBIRD" lang={language.toLowerCase()}>{chapters.RSVP}</article>
  </div>;

  return <article className={root} data-invitation-theme="FIREBIRD" lang={language.toLowerCase()}
    data-demo={d.siteId === "quiz-draft" || undefined}>
    {music}
    <section className={s.hero} data-vowly-block="HERO" id={prefix+"HERO"}>
      <FirebirdCover key={editing ? "editor" : "guest"} first={d.partnerOneName} second={d.partnerTwoName} date={d.weddingDate}
        language={language} {...cover} editing={editing} postWedding={after}/>
      {control?.("HERO")}
    </section>
    {after ? leaf("POST_WEDDING",<>
      <Mark kind="rings"/><h2>{word("Спасибо, что были рядом","Thank you for being with us","感谢您的陪伴")}</h2>
      <p>{d.postWeddingThankYouText}</p>
      {d.postWeddingPhotoUrl && <a className={s.action} href={d.postWeddingPhotoUrl} target="_blank" rel="noopener noreferrer">
        {word("Смотреть фотографии","View photos","查看照片")}</a>}
    </>) : !hidden?.includes("WELCOME") && platform.greetingEnabled && leaf("WELCOME",<>
      <div className={s.greeting}>
        <Vine/><h2>{to || t.dearGuests}</h2>
        <p>{d.invitationText.trim() || t.welcome}</p>
      </div>
      <PaintedMonth date={d.weddingDate} language={language}/>
    </>)}
    <div className={s.chapters+" wedding-sortable-blocks"}>{normalizeBlockOrder(d.blockOrder).map(code=>chapters[code])}</div>
    <footer className={s.farewell}>
      <Image src="/vowly/firebird/river.webp" width={1536} height={1024} unoptimized alt=""/>
      <div><Vine/><p>{word("С любовью","With love","爱你们的")}</p><strong>{names}</strong></div>
      {!d.removeBranding && <small>{platform.footerText} {!platform.footerText.toLowerCase().includes("vowly") &&
        <Link href="/">Vowly</Link>}</small>}
    </footer>
  </article>;
}
