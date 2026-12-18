"use client";

import { useEffect, useState } from "react";
import s from "./dates.module.css";

const days = ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
const forms = [["день","дня","дней"],["час","часа","часов"],["минута","минуты","минут"],["секунда","секунды","секунд"]];
const plural = new Intl.PluralRules("ru");

export function WeddingDate({date}:{date:string}) {
  const target = new Date(date+"T12:00:00Z");
  if (!Number.isFinite(target.getTime())) return null;
  const year=target.getUTCFullYear(), month=target.getUTCMonth();
  const first=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const count=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  return <div className={s.calendar} data-invitation-date={date} data-calendar-style="BOOK">
    <div className={s.month}>
      <time dateTime={date}>{target.toLocaleDateString("ru-RU",{month:"long",timeZone:"UTC"})} {year}</time>
      <div className={s.grid}>
        {days.map(name=><small key={name}>{name}</small>)}
        {Array.from({length:count},(_,i)=><span key={i} style={i===0?{gridColumnStart:first+1}:undefined}
          data-selected-day={i+1===target.getUTCDate()?date:undefined}>{i+1}</span>)}
      </div>
    </div>
  </div>;
}

export function Countdown({startsAt}:{startsAt:number}) {
  const [now,setNow]=useState<number>();
  useEffect(()=>{
    let timer:number;
    function tick(){
      const time=Date.now();
      setNow(time);
      if(time<startsAt) timer=window.setTimeout(tick,1000-time%1000);
    }
    tick();
    return ()=>window.clearTimeout(timer);
  },[startsAt]);
  const t = now ? Math.max(0,Math.ceil((startsAt-now)/1000)) : 0;
  const values=[Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60];
  return <div className={s.watch} data-countdown-style="BOOK" role="timer">
    {values.map((n,i)=>{
      const key=["days","hours","minutes","seconds"][i];
      const word=plural.select(n);
      const text=now ? String(n).padStart(2,"0") : "··";
      return <div key={key} data-countdown-unit={key}>
        <strong data-countdown-value={key} key={text} style={{fontSize:Math.min(11,30/text.length)+"cqi"}}>{text}</strong>
        <span>{forms[i][word==="one"?0:word==="few"?1:2]}</span>
      </div>;
    })}
  </div>;
}
