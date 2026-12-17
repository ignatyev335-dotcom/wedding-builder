"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { CoverFocus, LanguageCode } from "@/entities/wedding/model";
import { invitationDay } from "../theme/invitation-time";
import s from "./cover.module.css";

export const locale = {RU:"ru-RU", EN:"en-GB", ZH:"zh-CN"};
const copy = {
  RU: ["Свадебное приглашение", "Открыть", "Закрыть створки", "Спасибо, что были рядом", "Портрет пары", "и"],
  EN: ["A wedding invitation", "Open", "Close the doors", "Thank you for being with us", "Wedding portrait", "&"],
  ZH: ["婚礼邀请函", "开启", "合上画扇", "感谢您的陪伴", "新人合影", "与"],
};

function focal(box?: CoverFocus | null) {
  return box ? (100 * (box.x + box.width/2)) + "% " + (100 * (box.y + box.height/2)) + "%" : "50% 42%";
}

export function Feather() {
  return <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
    <path d="M10 50Q28 39 36 17M15 46C-2 23 32 6 46 5C42 14 53 24 31 33L39 31Q35 40 15 46Z"/>
    <path d="M18 42Q13 31 23 21M20 40Q30 38 38 28M24 33Q17 22 32 13Q44 8 40 22Q38 28 24 33Z"/>
    <path fill="currentColor" d="M31 25Q28 20 35 17Q39 22 31 25Z"/>
  </svg>;
}

type Props = {
  first:string; second:string; date:string; language:LanguageCode;
  photo?:string|null; mobilePhoto?:string|null;
  coverFocusDesktop?: CoverFocus|null; coverFocusMobile?:CoverFocus|null;
  compact?:boolean; postWedding?:boolean; editing?:boolean;
};

export function FirebirdCover({ first, second, date, photo, mobilePhoto, coverFocusDesktop, coverFocusMobile,
  compact, language, postWedding, editing }:Props) {
  const [unsealed, setUnsealed] = useState(Boolean(editing));
  const open = unsealed || postWedding;
  const src = photo || mobilePhoto;
  const words = copy[language];
  const Title = compact ? "span" : "h1";
  const day = invitationDay(date);
  const stamp = day?.toLocaleDateString(locale[language], {
    day:"numeric", month:"long",year:"numeric", timeZone:"UTC",
  }).replace(/\sг\.$/,"");
  const scale = Math.max(.54,Math.min(1,14 / Math.max(1,first.length+second.length)));
  const style = {
    "--focus":focal(photo ? coverFocusDesktop : coverFocusMobile),
    "--phone-focus":focal(mobilePhoto ? coverFocusMobile : coverFocusDesktop),
    "--fit":scale,
  } as CSSProperties;
  const portrait = src ? <picture data-cover-portrait="" className={s.portrait}>
    {mobilePhoto && mobilePhoto !== src && <source media="(max-width:767px)" srcSet={mobilePhoto}/>}
    <Image src={src} alt={compact || !open ? "" : words[4]} width={860} height={1290}
      unoptimized loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"}/>
  </picture> : <span className={s.landscape}/>;
  return <span data-invitation-cover="firebird" className={s.cover} style={style}
    data-compact={compact || undefined} data-doors={open ? "open" : "closed"}>
    <span className={s.dedication}>
      {!compact && <span className={s.kicker}>{postWedding ? words[3] : words[0]}</span>}
      <Title className={s.names} data-photo-content="">
        {first || second ? <><bdi>{first}</bdi>{first && second && <i>{words[5]}</i>}<bdi>{second}</bdi></> : words[0]}
      </Title>
      {stamp && <time dateTime={date}>{stamp}</time>}
    </span>
    {compact ? <span className={s.thumbnail}>{portrait}</span> :
      <span className={s.stage}>
        <span className={s.box}>
          <span className={s.inner}>{portrait}</span>
          {!postWedding && <>
            {["left","right"].map(side=><span key={side} className={s.wing} aria-hidden="true">
              <span className={s.inlay}/>
            </span>)}
            <span aria-hidden="true" className={s.sparks}>{Array.from({length:14},(_,i)=>
              <i key={i} style={{"--theta":i*137+"deg","--delay":(.31+(i%5)*.084)+"s"} as CSSProperties}/>)}</span>
            <button type="button" className={s.seal} aria-expanded={!!open} aria-label={open ? words[2] : words[1]}
              onClick={e=>{ e.stopPropagation(); setUnsealed(!open); }}>
              <span><Feather/><em>{words[1]}</em></span>
            </button>
          </>}
        </span>
      </span>}
  </span>;
}
