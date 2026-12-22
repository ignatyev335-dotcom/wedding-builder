import Image from "next/image";
import type { Portrait } from "../contract";
import "./kadr-fonts.module.css";
import { backgroundProps, layerProps, stickerSlots, templateText, textSlots, variant, type Block, type Layer, type Layout } from "@/invitations/kadr/layout";
import { AnchoredDecal } from "./anchored-decal";
import s from "./kadr.module.css";

export function Snapshot({frame, eager}: {frame: Portrait; eager?: boolean}) {
  return <span className={s.snapshot}>
    <Image unoptimized loading={eager?"eager":"lazy"} width={650} height={650} alt="Фото пары" src={frame.url}
      style={{objectFit:frame.fit,objectPosition:frame.position,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/>
  </span>;
}

// The preview container can be much narrower than the browser window.
export function wording(layout:Layout | undefined, block:Block, id:Layer, fallback?:string, count=0) {
  const base = fallback ?? templateText(block,id);
  const read = (desktop:boolean) => layout?.[variant(desktop,count,block)]?.[id]?.text?.trim() || base;
  const phone = read(false), desktop = read(true);
  if (phone===desktop) return phone;
  return <><span className={s.mobileText}>{phone}</span><span className={s.wideText}>{desktop}</span></>;
}

export function Decals({ layout, block, count = 0 }: { layout?: Layout; block: Block; count?: number }) {
  if (!layout) return null;
  return <>
    {textSlots.map(id => ([false,true].some(desktop=>layout[variant(desktop,count,block)]?.[id]?.text?.trim())
      ? <span key={id} className={s.free} {...layerProps(layout,count,id,block)}>{wording(layout,block,id,"",count)}</span> : null))}
    {stickerSlots.map(id => {
      const phone=layout[variant(false,count,block)]?.[id];
      const desktop=layout[variant(true,count,block)]?.[id];
      if (!phone?.art && !desktop?.art) return null;
      const props={className:s.decal,...layerProps(layout,count,id,block)};
      return phone?.anchor || desktop?.anchor
        ? <AnchoredDecal key={id} {...props} phone={phone?.anchor} desktop={desktop?.anchor}/>
        : <span key={id} {...props} aria-hidden="true"/>;
    })}
  </>;
}

// Fixed cap height for the two lines of type on the original poster.
function Line({text,wide}:{text:string;wide?:boolean}) {
  const width = wide ? 425 : Math.max(108,Math.min(260, text.length*22 + 15));
  return <svg preserveAspectRatio="none" viewBox={"0 0 "+width+" 85"} aria-hidden="true" className={s.type}>
    <text x="0" y="81" fontSize="100" textLength={width} lengthAdjust="spacingAndGlyphs" fill="currentColor">{text.toUpperCase()}</text>
  </svg>;
}

export function Poster({couple:[a,b], date, frames, card, layout}: {
  couple:[string,string];date:string;frames:Portrait[];card?:boolean;layout?:Layout;
}) {
  const names = [a,b].filter(Boolean).join(" и ");
  const long = Math.max(a.length,b.length+1)>7;
  const Tag = card?"span":"h1";
  const stamp = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const props = (id: Layer) => layerProps(layout, frames.length, id);
  const title = <span className={s.label} {...props("label")}>
    {!frames.length && <span aria-hidden className={s.clip} {...props("clip")}/>}{wording(layout,"HERO","label",undefined,frames.length)}
  </span>;
  const Wrapper = card?"span":"div";
  return <Wrapper {...backgroundProps(layout,"HERO",frames.length)} className={s.poster} data-count={frames.length} data-long={long}>
    {!frames.length && title}
    <Tag {...props("names")} className={s.names} aria-label={names}>
      {Math.max(a.length,b.length)>12 ? <span className={s.extra}>{names}</span> : <>
        <span className={s.lines}>{a && <Line text={a}/>}{b && <Line text={(a?"И ":"")+b}/>}</span>
        {!frames.length && <span className={s.single}><Line text={names} wide/></span>}
      </>}
    </Tag>
    {stamp && <time dateTime={date} className={s.date} {...props("date")}>
      {stamp[3]}.{stamp[2]}.{stamp[1].slice(-2)}
      <span aria-hidden className={s.underline} {...props("underline")}/>
      {frames.length === 3 && <span aria-hidden className={s.arrow} {...props("arrow")}/>}
    </time>}
    {!!frames.length && <span className={s.strip} {...props("strip")}>
      <span aria-hidden className={s.tape} {...props("tape")}/>
      {frames.map((frame,i)=><Snapshot key={i} frame={frame} eager/>)}
      {title}
    </span>}
    <Decals layout={layout} block="HERO" count={frames.length}/>
  </Wrapper>;
}

export function KadrCard({first,second,date,photos=[],layout}:{layout?:Layout;first:string;second:string;date:string;photos?:(string|null|undefined)[]}) {
  return <span className={s.card} data-invitation-cover="kadr">
    <Poster card layout={layout} couple={[first,second]} date={date} frames={photos.flatMap(url=>url?[{url,fit:"cover" as const,position:"center",zoom:1}]:[])}/>
  </span>;
}
