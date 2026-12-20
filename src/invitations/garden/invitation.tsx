"use client";

import Image from "next/image";
import { Mail, Phone } from "lucide-react";
import { useGalleryFrame } from "../gallery-frame";
import { Names } from "../interactive-scenes";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import closing from "../closing.module.css";
import type { Chapter, Portrait, Presentation } from "../contract";
import { EventSymbol, ProgramIcon } from "../program-icon";
import { Story } from "../story";
import s from "./garden.module.css";

const art = "/invitations/garden/";
const captions = [
  "Мы забежали в кофейню переждать дождь. Дождь закончился через час, а мы просидели до закрытия.",
  "В то лето мы каждый выходной уезжали за город. У этой реки появилось наше любимое место.",
  "Через год мы вернулись туда с пледом и корзиной для пикника. На дне лежала маленькая коробочка.",
];
const palette = ["#F1DFC6","#C68981","#8E1521","#929359","#494819"];
const shades:Record<string,string> = {
  "#F1DFC6":"Кремовый", "#C68981":"Пыльная роза", "#8E1521":"Гранат", "#929359":"Шалфей", "#494819":"Олива",
  "#E9E1D4":"Лён", "#CDBBA7":"Песок", "#9D8F7D":"Тауп", "#62675C":"Хаки", "#F7F3EA":"Молочный",
};

const sizes = {
  jug:[698,483], vine:[327,859], tl:[709,619], br:[705,600], stem:[270,970],
  seeds:[245,248], footl:[695,290], footr:[700,287], bud:[254,824], fruit:[713,489],
  peony:[881,453], bloom:[309,281], sprout:[269,286],
} as const;
function ornament(name:keyof typeof sizes) {
  const [width,height]=sizes[name];
  return <Image alt="" className={s[name]} src={art+name+".webp"} width={width} height={height} unoptimized/>;
}

function portrait(photo:Portrait | undefined, mobile=false) {
  if (!photo) return null;
  return <Image fill unoptimized loading="eager" className={mobile?s.mobile:s.desktop} alt="Портрет пары" src={photo.url}
    style={{objectFit:photo.fit,objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

function Calendar({date}:{date:string}) {
  const day = new Date(date.slice(0,10)+"T00:00:00Z");
  if (!Number.isFinite(day.getTime())) return null;
  const month = day.getUTCMonth(), year = day.getUTCFullYear();
  const first = (new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7+1;
  const length = new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const name = day.toLocaleDateString("ru",{month:"long",timeZone:"UTC"});
  return <div className={s.calendar}>
    <h2>{name[0].toUpperCase()+name.slice(1)} {year}</h2>
    <div className={s.dates}>
      {["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(text=><small key={text}>{text}</small>)}
      {Array.from({length},(_,i)=><span key={i} style={i===0?{gridColumnStart:first}:undefined}
        aria-current={day.getUTCDate()===i+1?"date":undefined}>{i+1}</span>)}
    </div>
  </div>;
}

const units = [["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"],["секунда","секунды","секунд"]];
const plural = new Intl.PluralRules("ru");

function Clock({start}:{start:number}) {
  const [now,setNow] = useState<number>();
  useEffect(()=>{
    const tick = ()=>{const t=Date.now();setNow(t);if(t>=start)clearInterval(timer);};
    const timer=setInterval(tick,1000);
    tick();
    return ()=>clearInterval(timer);
  },[start]);
  const sec = Math.max(0,Math.floor((start-(now??start))/1000)) || 0;
  const values = [Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
  return <div className={s.tiles} role="timer">{values.map((n,i)=>{
    const label=plural.select(n);
    return <figure key={i} data-count={Math.min(4,String(n).length)}>
      <Image src={art+"tag"+i+".webp"} alt="" unoptimized width={443} height={638}/>
      <figcaption><i>{now?String(n).padStart(2,"0"):"··"}</i><span>{units[i][label==="one"?0:label==="few"?1:2]}</span></figcaption>
    </figure>;
  })}</div>;
}

function Album({photos,title,demo,text}:{photos:string[];title:string;demo?:boolean;text?:string}) {
  const {index,select:setIndex,frame} = useGalleryFrame(photos.length);
  const start = useRef<[number,number] | null>(null);
  const turn = (step:number)=>setIndex(i=>(i+step+photos.length)%photos.length);
  return <div className={s.story}>
    {photos.length>0 && <div className={s.frame} onTouchStart={e=>{start.current=[e.touches[0].clientX,e.touches[0].clientY];}}
      onTouchEnd={e=>{
        if (!start.current) return;
        const dx=start.current[0]-e.changedTouches[0].clientX;
        if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(start.current[1]-e.changedTouches[0].clientY)) turn(Math.sign(dx));
        start.current=null;
      }}>
      <Image data-story-frame="" className={s.memory} alt={"Наша история, кадр "+(index+1)} src={photos[index]} style={frame(index)} width={760} height={504} unoptimized/>
      {ornament("tl")}{ornament("br")}
    </div>}
    <div className={s.album}>
      <h2>{title}</h2>
      {text ? <Story text={text}/> : demo && photos.length>0 && <p className={s.caption}>{captions[index]}</p>}
      {photos.length>1 && <>
        <div className={s.thumbs}>{photos.map((src,i)=><button type="button" key={i} onClick={()=>setIndex(i)} aria-pressed={i===index}>
          <Image unoptimized width={120} height={90} style={frame(i)} src={src} alt={"Кадр "+(i+1)}/>
        </button>)}</div>
        <div className={s.controls}><button type="button" aria-label="Предыдущий кадр" onClick={()=>turn(-1)}>←</button>
          <span aria-live="polite">{index+1} / {photos.length}</span>
          <button type="button" aria-label="Следующий кадр" onClick={()=>turn(1)}>→</button></div>
      </>}
    </div>
  </div>;
}

function Swatch({color,index}:{color:string;index:number}) {
  const match=palette.indexOf(color.toUpperCase());
  const src=art+"tone"+(match<0?index%5:match)+".webp";
  // Neutralize the five different original glazes before applying the guest palette.
  const tint=match<0?{backgroundColor:color,maskImage:"url("+src+")","--ceramic":"url("+src+")",
    "--exposure":[.61,.96,4.1,1.08,3.2][index%5]} as CSSProperties:undefined;
  const label=shades[color.toUpperCase()];
  return <div className={s.sample}>
    <span style={tint}><Image src={src} width={280} height={720} alt={label?"":"Оттенок "+(index+1)} unoptimized/></span>
    {label}
  </div>;
}

function Contacts({phone,demo}:{phone?:string|null;demo?:boolean}) {
  const [hint,setHint]=useState("");
  if (!phone && !demo) return null;
  return <div className={s.actions}>
    {(["tel","sms"] as const).map(method=>{
      const call=method==="tel";
      const Icon=call?Phone:Mail;
      const label=<><Icon size={21} strokeWidth={1.6} aria-hidden="true"/>{call?"Позвонить":"Написать"}</>;
      return demo ? <button type="button" key={method} onClick={()=>setHint(call
        ?"В вашем приглашении откроется набор номера координатора."
        :"В вашем приглашении откроется СМС координатору.")}>{label}</button>
        : <a key={method} href={method+":"+phone}>{label}</a>;
    })}
    {demo && <p role="status">{hint}</p>}
  </div>;
}

function ClosingWreath({ text }: { text?: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const node = title.current;
    const frame = node?.parentElement;
    if (!text || !node || !frame) return;
    // The flowers leave a small, off-centre opening. Measure the actual script after font loading.
    const fit = () => {
      if (!frame.clientWidth) return;
      node.style.removeProperty("font-size");
      const maxHeight = frame.clientWidth * .32;
      for (let step = 0; step < 14 && node.offsetHeight > maxHeight; step++) {
        node.style.fontSize = parseFloat(getComputedStyle(node).fontSize) * .91 + "px";
      }
    };
    let active = true;
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    void document.fonts.ready.then(() => { if (active) fit(); });
    return () => {
      active = false;
      observer.disconnect();
      node.style.removeProperty("font-size");
    };
  }, [text]);
  return <div className={s.wreath} data-custom={text ? true : undefined}>
    <h2 ref={title} className={text ? closing.line : undefined}>{text || <>До встречи<br/>в саду!</>}</h2>
  </div>;
}

export function GardenInvitation({invitation:d,prefix,map,reply,edit,rehearsal,demo,choose}:Presentation & {choose?:()=>void}) {
  const {contact,venue,travel,dress,wishes,thanks}=d;
  const h=d.headings??{};
  const brand=d.signature!==undefined && <Link className={s.brand} href="/" prefetch={false}>{d.signature||"Пара зовёт"}</Link>;
  const chapters:Chapter[]=rehearsal?["RSVP"]:d.desktopChapters ?? d.chapters;
  const scenes:Record<Chapter,ReactNode>={
    COUNTDOWN:<div className={s.date}><Calendar date={d.date}/><div className={s.clock}><h2>{d.countdown}</h2><Clock start={d.startsAt}/></div></div>,
    WELCOME:<div className={s.greeting}>
      {ornament("jug")}<div><h2>{d.greeting}</h2><p>{d.message}</p></div>{ornament("vine")}
    </div>,
    GALLERY:<Album key={d.gallery.length} photos={d.gallery} title={h.GALLERY||"Наша история"} demo={demo} text={d.storyText}/>,
    TIMELINE:<div className={s.program}>
      {ornament("stem")}<h2>{h.TIMELINE||"Программа дня"}</h2>
      <ol className={s.events}>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        <span><ProgramIcon theme="garden" icon={icon} title={title} size={30}/></span><time>{time}</time><span>{title}</span>
      </li>)}</ol>{ornament("seeds")}
    </div>,
    MAP:<div className={s.place}>
      <h2>{h.MAP||"Место встречи"}</h2>
      {venue.photo && <div className={s.arch}>
        <Image data-venue-photo="" unoptimized className={s.estate} src={venue.photo} width={760} height={504} alt="Фото площадки"/>
        {ornament("footl")}{ornament("footr")}
      </div>}
      <h3>{venue.name||"Место уточняется"}</h3><p>{venue.address||"Адрес сообщим позже"}</p>{map}
    </div>,
    TRANSFER:<div className={s.ride}><EventSymbol icon="travel"/><div>
      <strong>{h.TRANSFER||"Трансфер"} · {travel.time}</strong><p>{travel.from}</p><p>{travel.details}</p>
    </div></div>,
    DRESS_CODE:<div className={s.wardrobe}>
      <div className={s.palette}>{ornament("bud")}<h2>{h.DRESS_CODE||"Дресс-код"}</h2>
        {!!dress.colors.length && <><p>Будем рады, если вы выберете один из этих оттенков для наряда или небольшой детали.</p>
          <div className={s.tones}>{dress.colors.map((color,i)=><Swatch key={i} color={color} index={i}/>)}</div></>}
      </div>
      {!!dress.photos.length && <div className={s.looks}>{dress.photos.map((src,i)=>
        <Image unoptimized width={500} height={1000} key={i} src={src} alt={"Образ "+(i+1)}/>)}</div>}
    </div>,
    WISHLIST:<div className={s.wish}><div><h2>{h.WISHLIST||"Наши пожелания"}</h2>
      <p>{wishes.text}</p><p>{wishes.flowers}</p>
      {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title}</a>:title}</p>)}
    </div>{ornament("fruit")}</div>,
    COORDINATOR:<div className={s.host}>
      {contact.photo && <Image unoptimized src={contact.photo} alt={contact.name} width={150} height={150}/>}
      <div><h2>{h.COORDINATOR||contact.role} {contact.name}</h2>{h.COORDINATOR && h.COORDINATOR!==contact.role && <p>{contact.role}</p>}</div>
      <Contacts phone={contact.phone} demo={demo}/>
    </div>,
    FAQ:<div className={s.questions}><h2>{h.FAQ||"Вопросы и ответы"}</h2>
      {d.faq.map(({question,answer},i)=><details key={i} open={demo && !i || undefined}>
        <summary>{question||"Вопрос"}</summary><p>{answer||"Ответ появится позже"}</p>
      </details>)}{ornament("peony")}
    </div>,
    RSVP:<div className={s.answer}>{ornament("bloom")}<h2>{h.RSVP||d.question}</h2>
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}{reply}
    </div>,
  };
  const section=(code:Chapter)=><section key={code} className={s.chapter} data-vowly-block={code} id={prefix+code}
    style={d.desktopChapters ? {"--mobile-order":d.chapters.indexOf(code)} as CSSProperties : undefined}>
    {scenes[code]}{edit?.(code)}
  </section>;
  const rows:ReactNode[]=[];
  for(let i=0;i<chapters.length;i++){
    const code=chapters[i],next=chapters[i+1];
    if((code==="TIMELINE" && next==="MAP") || (code==="FAQ" && next==="RSVP")){
      i++;
      const transfer=next==="MAP" && chapters[i+1]==="TRANSFER";
      if(transfer)i++;
      rows.push(<div key={code} className={s.pair}>{section(code)}<div>{section(next)}{transfer && section("TRANSFER")}</div></div>);
    }else rows.push(section(code));
  }
  return <article className={s.page} data-invitation-theme="EDITORIAL" data-edition="garden" lang="ru">
    {!rehearsal && !thanks && <section className={s.hero} data-vowly-block="HERO" id={prefix+"HERO"}>
      <div className={s.panel}>
        <div className={s.type}><small>Приглашение<br/>на свадьбу</small>
          <h1><Names s={s} couple={d.couple}/></h1>
        </div>
      </div>
      {d.portrait && <div className={s.portrait}>{portrait(d.portrait)}{portrait(d.mobilePortrait??d.portrait,true)}
        <Image src={art+"edge.webp"} className={s.edge} width={1774} height={887} unoptimized loading="eager" alt="" data-garden-edge=""/>
        {choose && <button type="button" onClick={choose}>Пример фото</button>}
      </div>}{edit?.("HERO")}
    </section>}
    {!rehearsal && thanks && <section className={s.thanks} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
      {d.portrait && <Image unoptimized src={d.portrait.url} width={840} height={960} alt="Свадебная фотография"/>}
      <div>{ornament("sprout")}<h2>Спасибо, что были рядом!</h2><p>{thanks.text}</p>
        {thanks.url && <a href={thanks.url} rel="noopener noreferrer" target="_blank">Смотреть фотографии</a>}{brand}</div>
    </section>}
    {d.desktopChapters ? <div className={s.rows}>{rows}</div> : rows}
    {!rehearsal && !thanks && <footer className={s.ending} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <ClosingWreath text={h.FOOTER}/>
      <Names s={s} couple={d.couple}/>{brand}
      {edit?.("FOOTER")}
    </footer>}
  </article>;
}
