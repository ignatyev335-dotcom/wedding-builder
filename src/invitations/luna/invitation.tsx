"use client";

import {useRef, useState, type CSSProperties} from "react";
import Link from "next/link";
import Image from "next/image";
import type {StudioChapter, StudioPresentation} from "../contract";
import {designLayers} from "../layout-layers";
import {blockSpacing} from "../block-spacing";
import {DemoAlbum} from "../interactive-scenes";
import {Moonrise} from "./card";
import {LunaChapter} from "./chapters";
import {LunaSky} from "./sky";
import coverStyles from "./card.module.css";
import s from "./invitation.module.css";

type Props=StudioPresentation & {exampleAlbum?:string[]};
const titles:Partial<Record<StudioChapter,string>>={
  WELCOME:"Приглашение", CALENDAR:"Дата свадьбы", GALLERY:"Наша история",
  MAP:"Место встречи",TIMELINE:"Программа",DRESS_CODE:"Дресс-код",WISHLIST:"Подарки",
  TRANSFER:"Трансфер",COORDINATOR:"Координатор",RSVP:"Ответить",FAQ:"Вопросы",COUNTDOWN:"До свадьбы"
};

function Navigation({invitation:d,prefix}:Props){
  const menu=useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className={s.open} aria-label="Меню приглашения" aria-haspopup="dialog"
      onClick={()=>menu.current?.showModal()}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d="M2 7h20M2 12h16M2 17h20"/></svg>
    </button>
    <dialog ref={menu} className={s.menu} aria-label="Разделы приглашения" onClick={e=>{if(e.target===menu.current)menu.current?.close()}}>
      <div>
        <div className={s.navHead}>{d.couple.filter(Boolean).join(" и ")}<button type="button" onClick={()=>menu.current?.close()} aria-label="Закрыть меню">×</button></div>
        {d.chapters.map(code=><a key={code} href={"#"+prefix+code} onClick={()=>menu.current?.close()}>{titles[code]||code}</a>)}
        {!d.hideFooter&&<a href={"#"+prefix+"FOOTER"} onClick={()=>menu.current?.close()}>Ваше созвездие</a>}
      </div>
    </dialog>
  </>;
}

function Lamps({burst=false}:{burst?:boolean}){
  return <div className={burst?s.burst:s.lamps} aria-hidden="true">
    {Array.from({length:14},(_,i)=><i key={i} style={{
      left:(i%2===0?2:68)+(11*i)%30+"%",width:10+(i*7)%17+"px",
      animationDelay:(burst?(i%5)*.24:-(i*7)%13)+"s",
      animationDuration:(burst?5.4+(i%3)*.65:9+(i%7))+"s",
      "--dx":(i%2?1:-1)*(8+i*2)+"px"
    } as CSSProperties}/>)}
  </div>;
}

function Farewell({invitation:d,layout,editing,demo}:Props){
  const {part,words}=designLayers(layout);
  const title=d.headings?.FOOTER;
  const [burst,setBurst]=useState(0);
  return <>
    <div className={s.sky} onClick={ev=>{
      if(!editing&&(ev.target as HTMLElement).closest("button,canvas"))setBurst(b=>b+1);
    }}>
      <div className={s.kicker}>До Луны и обратно</div>
      <LunaSky couple={d.couple} still={editing}/>
      {!!burst&&<Lamps burst key={burst}/>}
    </div>
    <div className={s.goodbye}>
      <h2 {...part("FOOTER","title")}>{words("FOOTER","title",title||"До встречи под звёздами",!demo&&!!title)}</h2>
      <div>{d.couple.filter(Boolean).join(" и ")}</div>
    </div>
    <div className={s.pier}>{!editing&&<Lamps/>}</div>
  </>;
}

function After(props:Props){
  const {invitation:d,layout,demo,exampleAlbum}=props;
  const {part,words}=designLayers(layout);
  const {portrait,thanks}=d;
  if(!thanks)return null;
  const title=d.headings?.POST_WEDDING;
  return <>
    <div className={s.after}>
      {portrait&&<div className={s.print} {...part("POST_WEDDING","picture")}>
        <Image alt="Свадебная фотография" width={880} height={880} unoptimized loading="eager" src={portrait.url}
          style={{objectPosition:portrait.position,objectFit:portrait.fit,transformOrigin:portrait.position,transform:"scale("+portrait.zoom+")"}}/>
      </div>}
      <div>
        <h1 {...part("POST_WEDDING","title")}>{words("POST_WEDDING","title",title||"Спасибо!",!demo&&!!title)}</h1>
        {thanks.text&&<p {...part("POST_WEDDING","copy")}>{thanks.text}</p>}
        {thanks.url&&<a href={thanks.url} rel="noopener noreferrer" target="_blank">Смотреть альбом</a>}
        {!thanks.url&&demo&&<DemoAlbum photos={exampleAlbum}/>}
      </div>
    </div>
    <div className={s.pier}>{!props.editing&&<Lamps/>}</div>
  </>;
}

export function LunaInvitation(props:Props){
  const {invitation:d,layout,prefix,rehearsal,edit,demo,editing}=props;
  const {root,extras,sheet}=designLayers(layout);
  const cover=designLayers(layout,d.portrait?1:0);
  const order:StudioChapter[]=rehearsal?["RSVP"]:d.chapters;
  const next=order[0]||(!d.hideFooter?"FOOTER":"");
  return <article ref={blockSpacing(layout)} data-edition="luna" lang="ru" data-studio={editing||undefined}
      className={coverStyles.theme+" "+s.page+" "+root}>
    {!rehearsal&&d.thanks?
      <section {...sheet("POST_WEDDING")} data-vowly-block="POST_WEDDING" id={prefix+"POST_WEDDING"}>
        <After {...props}/>{extras("POST_WEDDING")}
      </section>:
      <>
        {!rehearsal&&<section {...cover.sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"} className={s.hero} data-demo={demo||undefined}>
          <div className={s.stage}>
            <Moonrise couple={d.couple} photo={d.portrait} mobile={d.mobilePortrait} layout={layout} editing={editing} next={next?prefix+next:undefined}/>
            {!editing&&!!next&&<Navigation {...props}/>}
            {cover.extras("HERO")}
          </div>{edit?.("HERO")}
        </section>}
        {order.map(code=><section key={code} {...sheet(code)} data-vowly-block={code} id={prefix+code} tabIndex={-1} className={s.chapter}>
          <LunaChapter code={code} {...props}/>{extras(code)}{edit?.(code)}
        </section>)}
        {!rehearsal&&!d.hideFooter&&<footer className={s.finale} {...sheet("FOOTER")} data-vowly-block="FOOTER" id={prefix+"FOOTER"}>
          <Farewell {...props}/>{extras("FOOTER")}{edit?.("FOOTER")}
        </footer>}
      </>}
    {!rehearsal&&d.signature!==undefined&&<Link className={s.signature} href="/" prefetch={false}>{d.signature||"Пара зовёт"}</Link>}
  </article>;
}
