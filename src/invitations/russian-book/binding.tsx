"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import type { Invitation, Portrait } from "../contract";
import s from "./binding.module.css";

type Story = Pick<Invitation, "couple" | "date" | "portrait" | "mobilePortrait" | "message" | "greeting" | "thanks">;

function Inscription({couple,date}:{couple:Story["couple"];date:string}) {
  const initials = couple.map(name=>Array.from(name.trim())[0]).filter(Boolean);
  return <span className={s.inscription} aria-hidden="true">
    <span>{initials[0]}{initials.length>1 && <><i> да </i>{initials[1]}</>}</span>
    <small>{date.split("-").reverse().join(" · ")}</small>
  </span>;
}

export function BindingPrint({couple,date}:{couple:Story["couple"];date:string}) {
  return <span className={s.print} data-invitation-cover="book">
    <Inscription couple={couple} date={date}/>
  </span>;
}

function portraitStyle(photo:Portrait, mobile = photo) {
  return {
    "--fit":photo.fit, "--zoom":photo.zoom, "--focus":photo.position,
    "--mobile-fit":mobile.fit, "--mobile-zoom":mobile.zoom, "--mobile-focus":mobile.position,
  } as CSSProperties;
}

export function BookOpening({story,editing=false,hasLetter=true,onTurn}:{
  story:Story; editing?:boolean; hasLetter?:boolean;
  onTurn?:(open:boolean)=>void;
}) {
  const [unbound,setUnbound] = useState(false);
  const open = unbound || editing || !!story.thanks;
  const scene = useRef<HTMLDivElement>(null);
  function turn(){
    setUnbound(!open);
    onTurn?.(!open);
    // On phones the close button is a full page below the binding.
    if (open) requestAnimationFrame(() => {
      const root = scene.current;
      if (root && root.dataset.open === "false") root.scrollIntoView({
        block:"start", behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    });
  }
  const [first,second] = story.couple;
  const day = new Date(story.date+"T12:00:00Z");
  const stamp = Number.isFinite(day.getTime()) ? day.toLocaleDateString("ru-RU",{
    day:"numeric",month:"long",year:"numeric",timeZone:"UTC",
  }).replace(/\sг\.$/,"") : "";
  const portrait = story.portrait ?? story.mobilePortrait;
  const letter = story.thanks?.text || (hasLetter ? story.message : stamp);
  const long = Math.max(first.length,second.length)>16 || letter.length>210 || letter.split("\n").length>4 || story.greeting.length>36;
  return <div className={s.scene} ref={scene} data-open={open} data-long={long || undefined}>
    <div className={s.desk}>
      <div className={s.spread}>
        <div className={s.left} aria-hidden={!open}>
          {portrait ? <picture className={s.picture} style={portraitStyle(portrait,story.mobilePortrait)} data-cover-portrait="">
            {story.mobilePortrait && <source media="(max-width:767px)" srcSet={story.mobilePortrait.url}/>}
            <Image src={portrait.url} width={760} height={1140} loading="eager" unoptimized alt="Портрет пары"/>
          </picture> : <div className={s.landscape}/>}
        </div>
        <div className={s.right} data-letter={hasLetter && !story.thanks || undefined} aria-hidden={!open}>
          <div className={s.words}>
            <strong>{story.thanks ? "Спасибо, что были рядом!" : hasLetter ? story.greeting : "Мы женимся!"}</strong>
            <p>{letter}</p>
            <em data-book-signature="" data-photo-content="">{[first,second].filter(Boolean).join(" да ")}</em>
          </div>
        </div>
        {!story.thanks && <div className={s.board} aria-hidden="true">
          <div className={s.outside}><BindingPrint couple={story.couple} date={story.date}/></div>
          <div className={s.inside}/>
        </div>}
      </div>
      {!open && <button className={s.hit} type="button" onClick={turn} aria-label="Раскрыть книгу"/>}
    </div>
    <div className={s.title} data-photo-content="">
      <span>{story.thanks ? "Наша свадьба" : "Свадебное приглашение"}</span>
      <h1><bdi>{first}</bdi>{first && second && <i> да </i>}<bdi>{second}</bdi></h1>
      {stamp && <time dateTime={story.date}>{stamp}</time>}
      {!editing && !story.thanks && <button type="button" aria-expanded={open} onClick={turn}>
        {open ? "Закрыть книгу" : "Открыть приглашение"}
      </button>}
    </div>
  </div>;
}
