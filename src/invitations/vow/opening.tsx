"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Portrait, StudioPresentation } from "../contract";
import { Names } from "../interactive-scenes";
import { designLayers } from "../layout-layers";
import "./fonts.css";
import s from "./opening.module.css";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function fade(low: number, high: number, progress: number) {
  const x = Math.min(1, Math.max(0, (progress - low) / (high - low)));
  return x * x * (3 - 2 * x);
}

function place(print: HTMLElement, x: number, y: number, turn: number, scale: number) {
  print.style.transform = "translate(-50%,-50%) translate(" + x + "cqw,calc(var(--view) * " + y +
    ")) rotate(" + turn + "deg) scale(" + scale + ")";
}

// Only this cover is scrubbed. The public page, the studio pane and guest preview have
// different scroll roots. Measure the live sticky frame rather than document.scrollY.
function usePrints(count: number, captions: boolean, joined: boolean, edit: boolean) {
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = hero.current;
    const frame = node?.querySelector<HTMLElement>("[data-frame]");
    if (!node || !frame || count < 2 || edit) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const prints = [...frame.querySelectorAll<HTMLElement>("[data-print]")];
    const [names, bride, groom] = [...frame.querySelectorAll<HTMLElement>("[data-copy]")];
    const hint = frame.querySelector<HTMLElement>("[data-hint]");
    let raf = 0;
    let last = "";
    function update() {
      raf = 0;
      if (!node || !frame) return;
      const amount = node.getBoundingClientRect().height - frame.getBoundingClientRect().height;
      const p = amount > 0 ? Math.max(0,Math.min(1,(frame.getBoundingClientRect().top - node.getBoundingClientRect().top) / amount)) : 0;
      const wide = node.clientWidth >= 760;
      const key = [p,wide,still.matches].join("/");
      if (key === last) return;
      last = key;
      if (still.matches) {
        node.setAttribute("data-still","");
        for (const el of [...prints,names,bride,groom,hint]) el?.removeAttribute("style");
        frame.style.removeProperty("--shade");
        return;
      }
      node.removeAttribute("data-still");
      const a = fade(.05,.24,p);
      const b = fade(captions ? .35 : .18, captions ? .565 : .44,p);
      const c = fade(count === 2 ? .14 : captions ? .653 : .57, count === 2 ? .77 : .89,p);
      const pose = (t:number, x:number,y:number,z:number,w:number) => mix(mix(mix(x,y,a),z,t),w,c);
      const opacity = (el: HTMLElement | undefined, t: number) => { if (el) el.style.opacity = String(t); };
      opacity(hint ?? undefined,1-fade(.01,.09,p));
      opacity(names,1-fade(wide && captions ? .025 : .05,wide && captions ? .10 : .21,p));
      opacity(bride,fade(wide ? .166 : .14,.23,p)*(1-fade(.34,wide ? .41 : .439,p)));
      opacity(groom,fade(wide ? .536 : .465,wide ? .572 : .54,p)*(1-fade(.674,.745,p)));
      if (!wide) {
        prints.forEach((photo,i) => {
          const t = !i ? 1 : i === count-1 ? c : b;
          opacity(photo,t);
          photo.style.transform = "scale(" + (i ? 1+.06*(1-t) : 1+.047*p) + ")";
        });
        frame.style.setProperty("--shade",String(count === 3 && groom ? b*(1-c) : 0));
      } else {
        const [left,right,center] = prints;
        opacity(left,1);
        opacity(right,1);
        if (center) {
          const leftAt = (x:number,y:number,z:number,w:number) => pose(captions ? fade(.447,.558,p) : b,x,y,z,w);
          const rightAt = (x:number,y:number,z:number,w:number) => pose(captions ? fade(.38,.477,p) : b,x,y,z,w);
          place(left, leftAt(-29.5,-18,-69,-19),leftAt(-.04,0,.09,joined ? -.14 : 0),leftAt(-8,-3,-12,-12),leftAt(.78,1,.77,.53));
          place(right, rightAt(29.5,69,22,19),rightAt(.05,.13,0,joined ? -.13 : 0),rightAt(7,14,4,10),rightAt(.8,.78,1,.53));
          if (!captions) {
            place(left,mix(-29.5,-19,c),mix(-.04,joined?-.14:0,c),-8,mix(.78,joined?.53:.75,c));
            place(right,mix(29.5,19,c),mix(.05,joined?-.13:0,c),7,mix(.8,joined?.53:.75,c));
          }
          opacity(center,c);
          place(center,0,mix(.88,joined?-.16:0,c),mix(-8,-1,c),mix(.58,joined?.73:.97,c));
        } else {
          place(left,mix(-29.5,-11,c),mix(-.04,joined?-.16:0,c),-7,mix(.78,joined?.67:.86,c));
          place(right,mix(29.5,11,c),mix(.05,joined?-.15:.03,c),6,mix(.8,joined?.67:.86,c));
        }
      }
    }
    function queue() { if (!raf) raf = requestAnimationFrame(update); }
    update();
    const observer = new ResizeObserver(queue);
    observer.observe(node);
    observer.observe(frame);
    window.addEventListener("scroll",queue,{capture:true, passive:true});
    still.addEventListener("change",queue);
    return () => {
      node.removeAttribute("data-still");
      observer.disconnect();
      window.removeEventListener("scroll",queue,true);
      still.removeEventListener("change",queue);
      cancelAnimationFrame(raf);
    };
  },[count,captions,joined,edit]);
  return hero;
}

export function Print({frame, alt}: {frame: Portrait; alt:string}) {
  return <div className={s.print} data-print="">
    <div><Image unoptimized loading="eager" src={frame.url} width={512} height={1024} alt={alt}
      style={{objectPosition:frame.position,objectFit:frame.fit,transformOrigin:frame.position,transform:"scale("+frame.zoom+")"}}/></div>
  </div>;
}

export function VowOpening({invitation:d, prefix, edit, layout, demo, editing}:StudioPresentation) {
  const frames = d.strip ?? [];
  const count = frames.length;
  const lines = count === 3 ? d.vowLines : undefined;
  const quotes = !!lines?.some(text => text.trim());
  const paired = d.chapters[0] === "WELCOME";
  const staticMode = !!(edit || editing);
  // Reserve the shared frame for short notes. Preserve line breaks and let letters grow with their text.
  const fullLetter = d.greeting.length > 21 || d.message.length > 112 || /[\r\n]/.test(d.message);
  const joined = paired && count > 1 && !staticMode && !fullLetter;
  const ref = usePrints(count,quotes,joined,staticMode);
  const next = d.chapters.find(key => key !== "WELCOME");
  const {root,part,words,sheet,extras} = designLayers(layout,count);
  return <div className={s.opening + " " + root} data-count={count} data-edit={staticMode} data-join={joined} data-quotes={quotes}>
    <section key={[count,quotes,joined,staticMode].join("-")} ref={ref} className={s.hero} {...sheet("HERO")} data-vowly-block="HERO" data-photo={!!count} id={prefix+"HERO"}>
      <div className={s.frame} data-frame="">
        {!!count && <div className={s.photos} {...part("HERO","strip")}>
          {frames.map((frame,i)=><Print key={i} frame={frame} alt={"Снимок пары "+(i+1)}/>)}
        </div>}
        <div className={s.shade}/>
        <div className={s.heading} data-copy="">
          <p {...part("HERO","label")}>{words("HERO","label","Мы женимся")}</p>
          <h1><Names s={s} couple={d.couple} layer={part("HERO","names")}/></h1>
        </div>
        {quotes && lines?.map((line,i)=><figure className={i ? s.his : s.hers} key={i} data-copy="" hidden={!line.trim()}>
          <blockquote>«{line.trim()}»</blockquote>
          <figcaption>{d.couple[1-i]}</figcaption>
        </figure>)}
        {!staticMode && next && <a className={s.skip} href={"#"+prefix+next} onClick={(event)=>{
          const section = document.getElementById(prefix+next);
          if (!section) return;
          event.preventDefault();
          section.focus({preventScroll:true});
          section.scrollIntoView({block:"start",behavior:"instant"});
        }}>К деталям</a>}
        {!staticMode && (paired || next) && <div className={s.hint} data-hint="" aria-hidden="true">Листайте</div>}
        {extras("HERO")}
      </div>
      {edit?.("HERO")}
    </section>
    {paired && <section {...sheet("WELCOME")} className={s.letter} data-long={fullLetter || undefined} data-vowly-block="WELCOME" id={prefix+"WELCOME"}>
      <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
      <p {...part("WELCOME","copy")}>{d.message}</p>
      {extras("WELCOME")}{edit?.("WELCOME")}
    </section>}
  </div>;
}
