"use client";

import Image from "next/image";
import { useGalleryFrame } from "./gallery-frame";
import { Names } from "./interactive-scenes";
import { ProgramIcon } from "./program-icon";
import { Story } from "./story";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import closing from "./closing.module.css";
import type { Chapter, Portrait, Presentation } from "./contract";
type Styles = Record<string,string>;


function Clock({start,s}:{start:number;s:Styles}) {
  const forms = [["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"],["секунда","секунды","секунд"]];
  function label(n:number,i:number) {
    const digit = n%10;
    return forms[i][n%100>=11 && n%100<=14 ? 2 : digit===1 ? 0 : digit>=2 && digit<=4 ? 1 : 2];
  }
  const [now,setNow] = useState<number>();
  useEffect(()=>{
    const tick = ()=>{const t=Date.now(); setNow(t); if(t>=start) clearInterval(id);};
    const id = setInterval(tick,1000);
    tick();
    return ()=>clearInterval(id);
  },[start]);
  const sec = Math.max(0, Math.floor((start-(now ?? start))/1000)) || 0;
  const values = [Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
  return <div className={s.clock} role="timer">{["дней","часов","минут","секунд"].map((unit,i)=>
    <div key={unit} data-long={values[i]>999 || undefined}>{now ? String(values[i]).padStart(2,"0") : "··"}<small>{label(values[i],i)}</small></div>)}</div>;
}

function Month({date,s}:{date:Date;s:Styles}) {
  const year=date.getUTCFullYear(), month=date.getUTCMonth();
  const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const length=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  return <div className={s.month}>
    <h2>{date.toLocaleDateString("ru",{month:"long",timeZone:"UTC"})} <span>{year}</span></h2>
    <div>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(day=><small key={day}>{day}</small>)}
      {Array.from({length},(_,i)=><span key={i} style={i===0?{gridColumnStart:offset+1}:undefined}
        aria-current={i+1===date.getUTCDate()?"date":undefined}>{i+1}</span>)}</div>
  </div>;
}

function Album({photos,s,thumbnails}:{photos:string[];s:Styles;thumbnails:boolean}) {
  const {index,select:setIndex,frame} = useGalleryFrame(photos.length);
  const [open,setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<[number,number] | null>(null);
  const total = photos.length;
  const at = (i:number)=>(i+total)%total;
  const turn = (step:number)=>setIndex(i=>at(i+step));
  const controls = total>1 && <div className={s.controls}>
    <button type="button" aria-label="Предыдущая фотография" onClick={()=>turn(-1)}/>
    <span aria-live="polite">{index+1} / {total}</span>
    <button type="button" aria-label="Следующая фотография" onClick={()=>turn(1)}/>
  </div>;
  return <div onTouchStart={e=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY];}}
    onTouchEnd={e=>{
      if(!touch.current || e.touches.length) return;
      const [x,y]=touch.current;
      touch.current=null;
      const dx=e.changedTouches[0].clientX-x;
      if(Math.abs(dx)>Math.max(45,Math.abs(e.changedTouches[0].clientY-y))) turn(dx<0?1:-1);
    }} onKeyDown={e=>{
      if(e.key==="ArrowLeft") turn(-1);
      if(e.key==="ArrowRight") turn(1);
    }}>
    <div className={s.strip}>{Array.from({length:Math.min(total,3)},(_,i)=>
      <button key={i} tabIndex={thumbnails || i===0 ? 0 : -1} type="button" aria-label={"Открыть фотографию "+(at(index+i)+1)} onClick={()=>{
        setIndex(at(index+i));setOpen(true);dialog.current?.showModal();
      }}><Image data-story-frame="" style={frame(at(index+i))} src={photos[at(index+i)]} width={600} height={600} alt="" unoptimized/></button>)}</div>
    {controls}
    <dialog ref={dialog} onClose={()=>setOpen(false)} aria-label="Фотографии пары">
      <button type="button" aria-label="Закрыть галерею" onClick={()=>dialog.current?.close()}>×</button>
      {open && <Image src={photos[index]} width={1200} height={900} alt={"Снимок "+(index+1)} unoptimized/>}
      {open && controls}
    </dialog>
  </div>;
}

const silkPalette = ["#f4e3ce","#d8aba0","#a10e16","#5b1b20","#252220"];
const silkLabels = ["Кремовый","Пыльная роза","Красный","Бордовый","Графитовый"];
function Fans({colors,s,layered}:{colors:string[];s:Styles;layered?:boolean}) {
  const count = colors.length;
  const columns = count>5 ? Math.ceil(count/2) : count;
  return <div className={s.fans} style={{"--columns":columns,"--count":count} as CSSProperties}>
    {colors.map((color,i)=>{
      const row = i>=columns ? count-columns : columns;
      const offset = (i%columns-(row-1)/2)*.1;
      const silk = layered ? silkPalette.indexOf(color.toLowerCase()) : -1;
      return <span key={i} title={layered ? undefined : color} role="img"
        aria-label={layered ? silkLabels[silk] || "Оттенок "+(i+1) : color} data-silk={silk>=0 || undefined} style={{
        "--fabric":silk>=0 ? "url(/invitations/uzor/v7/cloth"+silk+".webp)" : undefined,
        color,"--angle":offset+"rad","--wide-angle":(i-(count-1)/2)*.1+"rad",
      } as CSSProperties}><i/></span>;
    })}
  </div>;
}

function Photo({photo,phone,s}:{photo?:Portrait;phone?:boolean;s:Styles}) {
  return photo && <Image src={photo.url} className={phone?s.mobile:s.desktop} alt="" fill unoptimized loading="eager"
    style={{objectFit:photo.fit,objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

export type IllustratedProps = Presentation & {choose?:()=>void};

export function IllustratedInvitation({invitation:d,prefix,map,reply,edit,rehearsal,demo,choose,s,edition,layered}:IllustratedProps & {
  layered?:boolean;
  s:Styles; edition:"amalfi"|"opera"|"uzor";
}) {
  const uzor = edition==="uzor";
  const redPattern = uzor && layered;
  const [contactHint,setContactHint] = useState("");
  const opera = edition==="opera";
  const day = new Date(d.date.slice(0,10)+"T00:00:00Z");
  const valid = Number.isFinite(day.getTime());
  const names = redPattern ? <Names s={s} couple={d.couple}/> : <>{d.couple[0]} и {d.couple[1]}</>;
  const {contact, venue, travel, dress, wishes, thanks} = d;
  const desktop = layered ? d.desktopChapters : undefined;
  const chapters:Chapter[] = rehearsal ? ["RSVP"] : desktop ?? d.chapters;
  const h = d.headings ?? {};
  const title = (code:Exclude<Chapter,"COUNTDOWN">, text:string) => <><h2>{h[code] || text}</h2></>;
  const scenes:Record<Chapter,ReactNode> = {
    WELCOME:<div className={s.letter}>
      <h2>{d.greeting}</h2><p>{d.message}</p>
    </div>,
    COUNTDOWN:<div className={s.date}>
      {valid && <Month s={s} date={day}/>}
      <div className={s.timer}><h2>{d.countdown.trim() || "До свадьбы осталось"}</h2>{valid && <Clock s={s} start={d.startsAt}/>}</div>
    </div>,
    GALLERY:<div className={s.album}>{title("GALLERY","Наша история")}<Story text={d.storyText}/>
      {d.gallery.length>0 && <Album thumbnails={uzor} s={s} key={d.gallery.length} photos={d.gallery}/>}</div>,
    TIMELINE:<div className={s.program}>
      <div>{title("TIMELINE","Программа дня")}</div>
      <ol>{d.schedule.map(({time,title,icon},index)=>
        <li key={index}><time>{time}</time><ProgramIcon icon={icon} title={title} theme={edition}/><span>{title}</span></li>)}</ol>
    </div>,
    MAP:<div className={s.place}>{title("MAP","Место встречи")}<div className={s.venue}>
      {venue.photo && <div className={s.arch}><span aria-hidden="true"/><Image data-venue-photo="" src={venue.photo} width={1100} height={780} alt="Фото площадки" unoptimized/></div>}
      <div><h3>{venue.name || "Место уточняется"}</h3>
        <p>{venue.address || "Адрес сообщим позже"}</p>{map}</div></div>
    </div>,
    TRANSFER:<div className={s.transfer}>{title("TRANSFER","Трансфер")}
      <time>{travel.time}</time><h3>{travel.from}</h3>
      <p>{travel.details}</p>
    </div>,
    DRESS_CODE:<div>{title("DRESS_CODE","Дресс-код")}
      {dress.colors.length>0 && <>
        <p>Будем рады видеть вас в этих оттенках.</p>
        {opera || uzor ? <Fans colors={dress.colors} s={s} layered={layered}/> : <div className={s.ribbon} data-count={dress.colors.length}>{dress.colors.map((color,i)=>
          <span key={i} style={{color,transform:"rotate("+[-.14,.07,-.09,.12,-.07,.06,-.10,.09][i]+"rad)"}} title={color} aria-label={color}/>)}</div>}
      </>}
      {dress.photos.length>0 && <div className={s.outfits}>{dress.photos.map((src,i)=>
        <Image key={i} src={src} width={320} height={420} alt={"Образ "+(i+1)} unoptimized/>)}</div>}
    </div>,
    WISHLIST:<div className={s.wishes}>{title("WISHLIST","Наши пожелания")}
      <p>{wishes.text}</p>{wishes.flowers && <p><em>{wishes.flowers}</em></p>}
      <div>{wishes.gifts.map(({href,title},i)=>href
        ? <a className={s.link} key={i} href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>
        : <span key={i}>{title}</span>)}</div>
    </div>,
    COORDINATOR:<div className={s.person}><div>
      {contact.photo ? <Image className={s.contact} src={contact.photo} alt="" width={160} height={160} unoptimized/> : null}
      <div>{h.COORDINATOR && h.COORDINATOR!==contact.role && <strong>{h.COORDINATOR}</strong>}
        <p>{contact.role}</p><h3>{contact.name}</h3></div></div>
      {contact.phone && <><a className={s.link} href={"tel:"+contact.phone}>Позвонить</a>
        <a className={s.link} href={"sms:"+contact.phone}>Написать</a></>}
      {demo && (redPattern ? <>
        <button type="button" onClick={()=>setContactHint("В вашем приглашении откроется набор номера координатора.")}>Позвонить</button>
        <button type="button" onClick={()=>setContactHint("В вашем приглашении откроется СМС координатору.")}>Написать</button>
        {contactHint && <p role="status">{contactHint}</p>}
      </> : <><button type="button" disabled>Позвонить</button><button type="button" disabled>Написать</button></>)}
    </div>,
    FAQ:<div className={s.questions}>{title("FAQ","Вопросы и ответы")}
      {d.faq.map(({question,answer},i)=><details key={i} open={demo && !i ? true : undefined}>
        <summary>{question || "Вопрос"}</summary><p>{answer || "Ответ появится позже"}</p>
      </details>)}
    </div>,
    RSVP:<div className={s.answer}>
      {title("RSVP",d.question)}
      {rehearsal && !d.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
      {reply}
    </div>,
  };
  const section = (code:Chapter) => <section className={s.scene} data-vowly-block={code} key={code} id={prefix+code}
    style={desktop ? {"--mobile-order":d.chapters.indexOf(code)} as CSSProperties : undefined}>
    {scenes[code]}{edit?.(code)}
  </section>;
  // Only pair adjacent scenes; never change the user's chapter order.
  const rows:ReactNode[] = [];
  for (let i=0;i<chapters.length;i++) {
    const code=chapters[i];
    const left=[code];
    if (layered) {
      if (code==="MAP" && chapters[i+1]==="TRANSFER") left.push(chapters[++i]);
      if (code==="WISHLIST" && chapters[i+1]==="COORDINATOR") left.push(chapters[++i]);
      if (code==="WISHLIST" && chapters[i+1]==="FAQ") left.push(chapters[++i]);
      const right=chapters[i+1];
      if ((code==="GALLERY" && right==="TIMELINE") || (code==="MAP" && right==="DRESS_CODE") ||
          (code==="WISHLIST" && right==="RSVP")) {
        rows.push(<div key={code} className={s.columns}><div>{left.map(section)}</div>{section(right)}</div>);
        i++;
        continue;
      }
    }
    rows.push(...left.map(section));
  }
  return <article className={s.page} data-invitation-theme="EDITORIAL" data-edition={edition} data-layered={layered || undefined} lang="ru">
    {!rehearsal && (!thanks || d.portrait) && <section className={s.hero} data-vowly-block="HERO" id={prefix+"HERO"}>
      {d.portrait && <div className={s.picture}><Photo s={s} photo={d.portrait}/><Photo s={s} phone photo={d.mobilePortrait ?? d.portrait}/></div>}
      <div className={s.caption}><small>{thanks?"После свадьбы":"Приглашение на свадьбу"}</small>
        <h1 data-long={!redPattern && d.couple.join("").length>13 || undefined}>
          {redPattern ? names : <>{d.couple[0]} <span>{opera ? <i>и</i> : "и"} {d.couple[1]}</span></>}
        </h1>
        {uzor && valid && !(redPattern && chapters.includes("COUNTDOWN")) &&
          <time dateTime={d.date.slice(0,10)}>{day.toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).replace(/\s*г\.$/,"")}</time>}
        {opera && valid && <time dateTime={d.date.slice(0,10)}>{d.date.slice(0,10).split("-").reverse().join("   ·   ")}</time>}
        {choose && <button type="button" onClick={choose}>Заменить пример фото</button>}
      </div>{edit?.("HERO")}</section>}
    {!rehearsal && thanks && <section className={s.scene} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
      <div><h2>{h.POST_WEDDING || "Спасибо, что были рядом"}</h2><p>{thanks.text}</p>
        {thanks.url && <a className={s.link} href={thanks.url} target="_blank" rel="noopener noreferrer">Смотреть фотографии ↗</a>}
        {d.signature !== undefined && <p><Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link></p>}
      </div>
    </section>}
    {desktop ? <div className={s.rows}>{rows}</div> : rows}
    {!rehearsal && !thanks && !d.hideFooter && <footer className={s.signoff} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
      <small className={h.FOOTER ? closing.line : undefined}>{h.FOOTER || "С любовью"}</small><p>{names}</p>
      {d.signature !== undefined && <Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
      {edit?.("FOOTER")}
    </footer>}
    {!rehearsal && !thanks && d.hideFooter && d.signature !== undefined && <Link href="/" prefetch={false}>{d.signature || "Пара зовёт"}</Link>}
  </article>;
}
