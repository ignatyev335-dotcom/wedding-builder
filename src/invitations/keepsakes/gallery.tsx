"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { useGalleryFrame } from "../gallery-frame";
import type { StudioPresentation as Presentation } from "../contract";
import { designLayers } from "../layout-layers";
import { Art, Icon, type Artwork } from "./art";
import s from "./keepsakes.module.css";

export function Corners() {
  return <>{[0,1,2,3].map(i=><Art key={i} src="volga/gilt" className={s.corner}/>)}</>;
}

export function PhotoStory({theme,invitation,layout,title}:Pick<Presentation,"invitation"|"layout">&{
  title:ReactNode;theme:Artwork;
}) {
  const {gallery:photos,storyText}=invitation;
  const {index,select,frame}=useGalleryFrame(photos.length);
  const start=useRef<[number,number] | null>(null);
  const move=(by:number)=>select((index+by+photos.length)%photos.length);
  const {part}=designLayers(layout);
  const vinyl=theme==="record";
  const [first,...rest]=(storyText||"").trim().split(/\n\s*\n/);
  const main=photos.length>0 && <Image data-story-frame="" unoptimized src={photos[index]} width={900} height={vinyl?900:648}
    alt={"Фото "+(index+1)} style={frame(index)}/>;
  return <>
    <div className={s.storytext}><h2 {...part("GALLERY","title")}>{title}</h2>
      {first && <p {...part("GALLERY","copy")}>{first}</p>}
    </div>
    {!!photos.length && <div className={s.press} {...part("GALLERY","picture")}
      onTouchStart={e=>{start.current=[e.touches[0].clientX,e.touches[0].clientY]}}
      onTouchCancel={()=>{start.current=null}}
      onTouchEnd={e=>{
        if(!start.current) return;
        const dx=start.current[0]-e.changedTouches[0].clientX;
        if(Math.abs(dx)>Math.max(38,Math.abs(start.current[1]-e.changedTouches[0].clientY))) move(Math.sign(dx));
        start.current=null;
      }}>
      {vinyl?<div className={s.mount}><figure>{main}</figure><Art src="record/clip" className={s.clamp}/></div>:
        <figure className={s.frame}>{main}<Corners/></figure>}
      {photos.length>1 && <div className={vinyl?s.strip:s.thumbs}>
        {[1,2].slice(0,photos.length-1).map(offset=>{
          const i=(index+offset)%photos.length;
          return <figure key={offset}><button type="button" aria-label={"Показать фото "+(i+1)} onClick={()=>select(i)}>
            <Image unoptimized width={440} height={440} src={photos[i]} alt="" style={frame(i)}/>
          </button></figure>;
        })}
      </div>}
    </div>}
    {photos.length>1 && <div className={s.pagination}>
      <button type="button" aria-label="Предыдущее фото" onClick={()=>move(-1)}><Icon name="prev" theme={theme} className={s.icon}/></button>
      <b aria-live="polite">{index+1}{vinyl?" / ":" из "}{photos.length}</b>
      <button type="button" aria-label="Следующее фото" onClick={()=>move(1)}><Icon name="next" theme={theme} className={s.icon}/></button>
    </div>}
    {rest.length>0 && <p className={s.more} {...part("GALLERY","copy")}>{rest.join("\n\n")}</p>}
  </>;
}

const samples = {
  record:["#f7f4e9","#afd2fb","#b8b8b8","#de3326","#741d24","#252326"],
  volga:["#f2dfc2","#c27b2b","#9a4427","#405e72","#072e32"],
};

export function Swatch({theme,color}:{theme:Artwork;color:string}) {
  const i=samples[theme].indexOf(color.toLowerCase());
  const vinyl=theme==="record";
  const src="/invitations/"+theme+"/"+(vinyl?"sw":"glass")+Math.max(0,i)+".webp";
  return <span className={s.sample}>
    <Image unoptimized alt="" width={vinyl?438:397} height={vinyl?438:364} src={src}/>
    {i<0 && <i style={{maskImage:"url("+src+")",backgroundColor:color}}/>}
  </span>;
}
