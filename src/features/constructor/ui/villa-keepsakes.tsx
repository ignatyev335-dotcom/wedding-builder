import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import type { LanguageCode } from "@/entities/wedding/model";
import s from "./villa-keepsakes.module.css";

function illustration(title: string) {
  if (/церемон|роспись|венчан|ceremony|誓言|仪式/i.test(title)) return "rings";
  if (/ужин|обед|банкет|торт|dinner|lunch|cake|宴|蛋糕/i.test(title)) return "dinner";
  if (/танц|танец|музык|dance|party|舞|音乐/i.test(title)) return "music";
  if (/фото|photo|照/i.test(title)) return "camera";
  if (/трансфер|bus|transfer|接送/i.test(title)) return "bus";
  if (/сбор|тост|коктейл|аперитив|welcome|toast|cocktail|酒/i.test(title)) return "glass";
  return "clock";
}

export function VillaProgram({ events, language }: {
  events: {id:string; time:string; title:string}[];
  language: LanguageCode;
}) {
  return <>
    <h2>{{RU:"Программа дня",EN:"Wedding day",ZH:"婚礼日程"}[language]}</h2>
    <ol className={s.procession} role="list">
      {events.map(event => <li key={event.id}>
        <Image src={"/vowly/villa/icon-" + illustration(event.title) + ".svg"} alt="" width={38} height={38} unoptimized/>
        <time dateTime={event.time}>{event.time}</time>
        <span>{event.title}</span>
      </li>)}
    </ol>
    <div className={s.hills} aria-hidden="true"/>
  </>;
}

export function VillaAlbum({ photos, labels, open }: {
  photos: string[];
  labels: string[];
  open: (index:number, button:HTMLButtonElement) => void;
}) {
  const [selected, select] = useState(0);
  const start = useRef<number | null>(null);
  const count = photos.length;
  const current = Math.min(selected, count - 1);
  const at = (delta:number) => (current + delta + count) % count;
  const offsets = count >= 3 ? [-1,0,1] : count === 2 ? [0,1] : [0];
  return <div className={s.album} data-prints={offsets.length}
    onTouchStart={e => { start.current = e.touches[0].clientX; }}
    onTouchEnd={e => {
      const dx = e.changedTouches[0].clientX - (start.current ?? e.changedTouches[0].clientX);
      if (Math.abs(dx) > 40) select(at(dx > 0 ? -1 : 1));
      start.current = null;
    }}>
    <div className={s.stack}>
      {offsets.map(offset => {
        const index = at(offset);
        return <button key={index} data-position={offset} type="button" aria-label={labels[0] + " " + (index + 1)}
          onClick={e => { e.stopPropagation(); open(index,e.currentTarget); }}>
          <Image unoptimized src={photos[index]} width={500} height={640} alt=""/>
        </button>;
      })}
    </div>
    {count > 1 && <div className={s.paging}>
      <button type="button" aria-label={labels[1]} onClick={() => select(at(-1))}><ChevronLeft size={18}/></button>
      <span aria-live="polite">{current + 1} / {count}</span>
      <button type="button" aria-label={labels[2]} onClick={() => select(at(1))}><ChevronRight size={18}/></button>
    </div>}
  </div>;
}
