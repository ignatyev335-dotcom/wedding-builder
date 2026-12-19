"use client";

import Image from "next/image";
import { useGalleryFrame } from "../gallery-frame";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Chapter, Portrait, Presentation } from "../contract";
import { ProgramIcon } from "../program-icon";
import { MeadowEdge } from "./card";
import { Journey, Needle, Postmark } from "./keepsakes";
import s from "./meadow.module.css";

const art="/invitations/meadow/";
const photo=(src:string,alt:string,style?:CSSProperties)=><Image style={style} src={src} width={920} height={780} alt={alt} unoptimized/>;
// Reserve the cutout's real proportions before lazy loading, especially below the fold.
const sizes={
  blue:[556,596],bus:[613,220],bow:[450,380],bee:[231,161],corner:[175,180],
  daisy:[432,412],heart:[1508,143],ink:[469,362],letter:[302,272],locket:[287,410],
  mail:[694,509],oats:[672,167],poppy:[587,624],rings:[466,249],seal:[667,601],
  posy:[586,628],spray:[400,396],sunset:[1763,420],wax:[154,145],wheat:[639,171],
  wing:[284,199],stem:[400,638],
} as const;
function print(name:keyof typeof sizes,cls?:string) {
  const [width,height]=sizes[name];
  return <Image className={cls} src={art+name+".webp"} alt="" width={width} height={height} unoptimized/>;
}

function PortraitPhoto({shot,phone=false}:{shot?:Portrait;phone?:boolean}) {
  if (!shot) return null;
  return <Image alt="" className={phone?s.mobile:s.desktop} src={shot.url} fill loading="eager" unoptimized
    style={{objectFit:shot.fit,objectPosition:shot.position,transformOrigin:shot.position,transform:"scale("+shot.zoom+")"}}/>;
}

function Names({couple}:{couple:[string,string]}) {
  const size=Math.max(.42,Math.min(1,6.5/Math.max(...couple.map(name=>name.length))));
  return <span className={s.names} style={{fontSize:`max(28px,${size}em)`}}>
    {couple[0] && <span>{couple[0]}</span>}
    {couple.every(Boolean) && <span className={s.and}> и </span>}
    {couple[1] && <span>{couple[1]}</span>}
  </span>;
}

function Almanac({date}:{date:string}) {
  const day=new Date(date.slice(0,10)+"T00:00:00Z");
  if (!Number.isFinite(day.getTime())) return null;
  const month=day.getUTCMonth(), year=day.getUTCFullYear();
  const first=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const title=day.toLocaleDateString("ru",{month:"long",timeZone:"UTC"})+" "+year;
  return <div className={s.sheet}>
    <table><caption>{title}</caption>
      <thead><tr>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(label=><th key={label}>{label}</th>)}</tr></thead>
      <tbody>{Array.from({length:Math.ceil((first+last)/7)},(_,row)=><tr key={row}>
        {Array.from({length:7},(_,col)=>{
          const n=row*7+col+1-first;
          return <td key={col} aria-current={day.getUTCDate()===n?"date":undefined}>{n>0 && n<=last?n:null}</td>;
        })}
      </tr>)}</tbody>
    </table>
    {print("oats",s.oats)}
  </div>;
}

const labels=[["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"],["секунда","секунды","секунд"]];
const plurals=new Intl.PluralRules("ru");
function Stamps({start,title}:{start:number;title:string}) {
  const [now,setNow]=useState<number>();
  useEffect(()=>{
    function read(){
      const time=Date.now();
      setNow(time);
      if (time>=start) clearInterval(timer);
    }
    const timer=setInterval(read,1000);
    read();
    return ()=>clearInterval(timer);
  },[start]);
  const secs=Math.max(0,Math.ceil((start-(now??start))/1000))||0;
  const values=[Math.floor(secs/86400),Math.floor(secs/3600)%24,Math.floor(secs/60)%60,secs%60];
  const done=now!==undefined && !secs;
  return <div className={s.count}>
    <h2>{done?"Наш день настал!":title}</h2>
    {!done && <div role="timer" className={s.stamps}>{values.map((n,i)=>{
      const form=plurals.select(n);
      return <div key={i} style={{backgroundImage:"url("+art+"stamp"+i+".webp)"}}>
        <b style={{fontSize:Math.min(43,124/String(n).length)+"cqi"}}>{now?String(n).padStart(2,"0"):"··"}</b>
        <span>{labels[i][form==="one"?0:form==="few"?1:2]}</span>
      </div>;
    })}</div>}
    {print("heart",s.rule)}
  </div>;
}

function Album({photos}:{photos:string[]}) {
  const {index,select,frame}=useGalleryFrame(photos.length);
  const start=useRef<number|null>(null);
  const active=index%photos.length;
  const next=(delta:number)=>select(i=>(i+delta+photos.length)%photos.length);
  return <div className={s.album}>
    <figure onTouchStart={e=>{start.current=e.touches[0].clientX}}
      onTouchEnd={e=>{
        if(start.current===null)return;
        const shift=e.changedTouches[0].clientX-start.current;
        if(Math.abs(shift)>40)next(shift<0?1:-1);
        start.current=null;
      }}>
      <Image data-story-frame="" unoptimized src={photos[active]} width={920} height={780} alt={"Наша история, кадр "+(active+1)} style={frame(active)}/>
      {print("corner",s.corner)}{print("corner",s.corner)}{print("blue",s.blue)}{print("bow",s.bow)}
    </figure>
    {photos.length>1 && <><div className={s.pager}>
      <button type="button" aria-label="Предыдущий кадр" onClick={()=>next(-1)}>←</button>
      {photos.map((src,i)=><button type="button" key={i} aria-pressed={i===active}
        aria-label={"Кадр "+(i+1)} onClick={()=>select(i)}>{photo(src,"",frame(i))}</button>)}
      <button type="button" aria-label="Следующий кадр" onClick={()=>next(1)}>→</button>
    </div><small className={s.folio} aria-live="polite">{active+1} / {photos.length}</small></>}
  </div>;
}

function Contacts({phone,demo}:{phone?:string|null;demo?:boolean}) {
  const [hint,show]=useState("");
  if (!phone && !demo) return null;
  const call=<><Phone aria-hidden="true"/>Позвонить</>,write=<><Mail aria-hidden="true"/>Написать</>;
  return <><div className={s.links}>
    {demo?<><button type="button" onClick={()=>show("В приглашении откроется набор номера координатора.")}>{call}</button>
      <button type="button" onClick={()=>show("В приглашении откроется СМС координатору.")}>{write}</button></>
      :<><a href={"tel:"+phone}>{call}</a><a href={"sms:"+phone}>{write}</a></>}
  </div>{demo && <p role="status">{hint}</p>}</>;
}

const pairs:Partial<Record<Chapter,Chapter>>={GALLERY:"TIMELINE",MAP:"TRANSFER",WISHLIST:"COORDINATOR",FAQ:"RSVP"};

export function MeadowInvitation({invitation:d,prefix,map,reply,edit,rehearsal,demo,choose}:Presentation & {choose?:()=>void}) {
  const {contact,venue,travel,dress,wishes,thanks}=d;
  const h=d.headings??{};
  const brand=d.signature!==undefined && <Link className={s.brand} prefetch={false} href="/">{d.signature||"Пара зовёт"}</Link>;
  const chapters:Chapter[]=rehearsal?["RSVP"]:d.desktopChapters??d.chapters;
  const scenes:Record<Chapter,[string,ReactNode]>={
    WELCOME:[s.letter,<>{print("posy",s.posy)}<div><h2>{d.greeting}</h2><p>{d.message}</p>{print("heart",s.rule)}</div>
      <div className={s.mail}>{print("mail")}{print("seal")}<Postmark/></div></>],
    COUNTDOWN:[s.date,<>{print("bee",s.bee)}<Almanac date={d.date}/><Stamps start={d.startsAt} title={d.countdown}/></>],
    GALLERY:[s.memory,<><h2>{h.GALLERY||"Наша история"}</h2>
      {d.gallery.length>0 && <Album photos={d.gallery}/>}
      {d.storyText && <div className={s.story}><p data-story="" data-prose={d.storyText.length>220 || undefined}>{d.storyText}</p></div>}
    </>],
    TIMELINE:[s.plan,<><h2>{h.TIMELINE||"Программа дня"}</h2>
      <ol>{d.schedule.map(({time,title,icon},i)=><li key={i}>
        {icon==="none"?<span/>:<ProgramIcon theme="meadow" title={title} icon={icon}/>}
        <time>{time}</time><span>{title}</span>
      </li>)}</ol>{print("wheat",s.sprig)}{print("stem",s.stem)}</>],
    MAP:[s.place,<><h2>{h.MAP||"Место встречи"}</h2>
      {venue.photo && <figure><Image data-venue-photo="" src={venue.photo} width={990} height={620} alt="Фото площадки" unoptimized/>{print("daisy")}</figure>}
      <h3>{venue.name||"Место уточняется"}</h3><p>{venue.address||"Адрес сообщим позже"}</p>{map}</>],
    TRANSFER:[s.ride,<>{print("bus")}<Journey/><h2>{h.TRANSFER||"Трансфер"}</h2>
      <time>{travel.time}</time><h3>{travel.from}</h3><p>{travel.details}</p></>],
    DRESS_CODE:[s.style,<><div><h2>{h.DRESS_CODE||"Дресс-код"}</h2>
      {dress.colors.length>0 && <><p>Будем рады видеть вас в этих оттенках.</p>
        <div className={s.threads}>{dress.colors.map((color,i)=>
          <span key={i} role="img" aria-label={"Оттенок "+(i+1)} style={{color}}/>)}</div><Needle/></>}
      </div>
      {dress.photos.length>0 && <div className={s.looks}>{dress.photos.map((src,i)=>
        <figure key={i}>{photo(src,"Пример образа "+(i+1))}</figure>)}</div>}</>],
    WISHLIST:[s.gifts,<>{print("letter")}{print("spray",s.spray)}<h2>{h.WISHLIST||"Наши пожелания"}</h2>
      <p>{wishes.text}</p>{wishes.flowers&&<p>{wishes.flowers}</p>}
      {wishes.gifts.map(({href,title},i)=><p key={i}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>:title}</p>)}</>],
    COORDINATOR:[s.contact,<>{contact.photo && <div className={s.locket}>{photo(contact.photo,contact.name)}{print("locket")}</div>}
      <div><small>{h.COORDINATOR||contact.role||"Координатор"}</small><h2>{contact.name}</h2>
        <Contacts phone={contact.phone} demo={demo}/></div></>],
    FAQ:[s.faq,<><h2>{h.FAQ||"Вопросы и ответы"}</h2>
      {d.faq.map(({question,answer},i)=><details key={i}><summary>{question||"Вопрос"}</summary><p>{answer||"Ответ появится позже"}</p></details>)}
      {print("ink")}</>],
    RSVP:[s.reply,<>{print("rings")}<h2>{h.RSVP||d.question}</h2>
      {rehearsal&&!d.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}{reply}{print("wax",s.wax)}</>],
  };
  return <article className={s.page} data-invitation-theme="EDITORIAL" data-edition="meadow" lang="ru">
    {!rehearsal && !thanks && <section data-vowly-block="HERO" id={prefix+"HERO"} className={s.cover}>
      <div className={s.shot}><PortraitPhoto shot={d.portrait}/><PortraitPhoto phone shot={d.mobilePortrait??d.portrait}/>
        <MeadowEdge/><MeadowEdge desktop/></div>
      <div className={s.inscription}><small>Приглашение на свадьбу</small><h1><Names couple={d.couple}/></h1>{print("heart",s.rule)}</div>
      {print("poppy",s.poppy)}{print("wing",s.wing)}
      {choose && <button type="button" onClick={choose}>Пример фото</button>}{edit?.("HERO")}
    </section>}
    {!rehearsal && thanks && <section data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"} className={s.thanks}>
      {d.portrait && photo(d.portrait.url,"Свадебная фотография")}
      <div>{print("rings")}<h2>{h.POST_WEDDING||"Спасибо, что были рядом!"}</h2><p>{thanks.text}</p>
        {thanks.url && <a href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}{brand}</div>
    </section>}
    {chapters.map((code,i)=>{
      const side=pairs[code] && pairs[code]===chapters[i+1]?"left":pairs[chapters[i-1]]===code?"right":undefined;
      return <section key={code} id={prefix+code} data-vowly-block={code} data-side={side}
        style={{"--order":d.chapters.indexOf(code)} as CSSProperties} className={scenes[code][0]}>
        {scenes[code][1]}{edit?.(code)}
      </section>;
    })}
    {!rehearsal && !thanks && <footer><h2>До встречи!</h2><p>{d.couple.join(" и ")}</p>{brand}{print("sunset")}</footer>}
  </article>;
}
