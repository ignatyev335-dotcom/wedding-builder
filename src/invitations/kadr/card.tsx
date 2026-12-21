import Image from "next/image";
import type { Portrait } from "../contract";
import s from "./kadr.module.css";

export function Snapshot({frame, eager}: {frame: Portrait; eager?: boolean}) {
  return <span className={s.snapshot}>
    <Image unoptimized loading={eager?"eager":"lazy"} width={650} height={650} alt="Фото пары" src={frame.url}
      style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>
  </span>;
}

// Fixed cap height for the two lines of type on the original poster.
function Line({text,wide}:{text:string;wide?:boolean}) {
  const width = wide ? 425 : Math.max(108,Math.min(260, text.length*22 + 15));
  return <svg preserveAspectRatio="none" viewBox={"0 0 "+width+" 85"} aria-hidden="true" className={s.type}>
    <text x="0" y="81" fontSize="100" textLength={width} lengthAdjust="spacingAndGlyphs" fill="currentColor">{text.toUpperCase()}</text>
  </svg>;
}

export function Poster({couple:[a,b], date, frames, card}: {
  couple:[string,string];date:string;frames:Portrait[];card?:boolean;
}) {
  const names = [a,b].filter(Boolean).join(" и ");
  const long = Math.max(a.length,b.length+1)>7;
  const Tag = card?"span":"h1";
  const stamp = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const title = <span className={s.label}>Мы женимся</span>;
  const Wrapper = card?"span":"div";
  return <Wrapper className={s.poster} data-count={frames.length} data-long={long}>
    {!frames.length && title}
    <Tag className={s.names} aria-label={names}>
      {Math.max(a.length,b.length)>12 ? <span className={s.extra}>{names}</span> : <>
        <span className={s.lines}>{a && <Line text={a}/>}{b && <Line text={(a?"И ":"")+b}/>}</span>
        {!frames.length && <span className={s.single}><Line text={names} wide/></span>}
      </>}
    </Tag>
    {stamp && <time dateTime={date} className={s.date}>{stamp[3]}.{stamp[2]}.{stamp[1].slice(-2)}</time>}
    {!!frames.length && <span className={s.strip}>
      {frames.map((frame,i)=><Snapshot key={i} frame={frame} eager/>)}
      {title}
    </span>}
  </Wrapper>;
}

export function KadrCard({first,second,date,photos=[]}:{first:string;second:string;date:string;photos?:(string|null|undefined)[]}) {
  return <span className={s.card} data-invitation-cover="kadr">
    <Poster card couple={[first,second]} date={date} frames={photos.flatMap(url=>url?[{url,fit:"cover" as const,position:"center",zoom:1}]:[])}/>
  </span>;
}
