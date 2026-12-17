import { useEffect, useState } from "react";
import type { LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { monthGrid } from "../theme/guest-flow";
import { ceremonyStart, invitationDay } from "../theme/invitation-time";
import { locale } from "./cover";
import { Vine } from "./ornament";
import s from "./time.module.css";

const weekdays = {
  RU: ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"],
  EN: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
  ZH: ["一","二","三","四","五","六","日"],
};

const plural = new Intl.PluralRules("ru");
const russianUnits = {
  days:["день","дня","дней"], hours:["час","часа","часов"],
  minutes:["минута","минуты","минут"], seconds:["секунда","секунды","секунд"],
};

export function PaintedMonth({date,language}:{date:string; language:LanguageCode}) {
  const day = invitationDay(date);
  if (!day) return null;
  const month = day.toLocaleDateString(locale[language], {month:"long", timeZone:"UTC"});
  return <div className={s.arch} data-invitation-date={date} data-calendar-style="FIREBIRD">
    <div className={s.crown} aria-hidden="true"/>
    <time dateTime={date}>{month}<small>{day.getUTCFullYear()}</small></time>
    <div className={s.month}>
      {weekdays[language].map(label=><b key={label}>{label}</b>)}
      {monthGrid(day).map((value,i)=>value === day.getUTCDate()
        ? <strong key={i} data-selected-day={date}>{value}</strong> : <span key={i}>{value}</span>)}
    </div>
    <Vine/>
  </div>;
}

export function TeremClock({date, time, language}:{date:string; time:string; language:LanguageCode}) {
  const end = ceremonyStart(date,time);
  const [stamp,setStamp] = useState<number>();
  useEffect(()=>{
    if (!end) return;
    let tick:number;
    function update(){
      const now = Date.now();
      setStamp(now);
      if (end > now) tick = window.setTimeout(update,1000-now%1000);
    }
    update();
    return ()=>window.clearTimeout(tick);
  },[end]);
  const remaining = Math.max(0, Math.ceil((end-(stamp ?? 0))/1000));
  const digits = [Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60];
  const unit = weddingCopy[language];
  if (!end) return null;
  const places = stamp ? Math.max(2, String(digits[0]).length) : 2;
  return <div className={s.clock} role="timer" data-countdown-style="FIREBIRD">
    <div className={s.tower} aria-hidden="true"><i/></div>
    <div className={s.dials} style={{fontSize:`min(11cqi, ${30 / places}cqi)`}}>
    {(["days","hours","minutes","seconds"] as const).map((key,i)=>{
      const value = stamp ? String(digits[i]).padStart(2,"0") : "··";
      const form = plural.select(digits[i]);
      const label = language === "RU" ? russianUnits[key][form === "one" ? 0 : form === "few" ? 1 : 2] : unit[key];
      return <div className={s.dial} key={key} data-countdown-unit={key}>
        <strong data-countdown-value={key} key={value}>{value}</strong>
        <span>{label}</span>
      </div>;
    })}
    </div>
  </div>;
}
