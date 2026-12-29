"use client";

import { useEffect, useRef } from "react";
import type { StudioPresentation } from "../contract";
import { designLayers } from "../layout-layers";
import { Branch, Setting } from "./card";
import { foldProgress } from "./fold";
import s from "./opening.module.css";

function ease(progress:number) {
  const t=Math.max(0,Math.min(1,progress));
  return t*t*(3-2*t);
}

// The card travels in normal flow. Only the table is sticky. With motion disabled,
// during editing and before hydration the guest can always read the whole letter.
function useUnfold(active:boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const node=ref.current;
    const table=node?.querySelector<HTMLElement>('[data-vowly-block="HERO"]');
    const letter=node?.querySelector<HTMLElement>("[data-unfold]");
    if (!active || !node || !table || !letter || !window.ResizeObserver) return;
    const button=node.querySelector<HTMLButtonElement>("button[data-read]");
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0, previous=-1;
    const reset=()=>{
      node.removeAttribute("data-motion");
      for (const prop of ["--opening","--turn","--bend","--reveal"]) node.style.removeProperty(prop);
      if (button) button.disabled=false;
      previous=-1;
    };
    const refresh=()=>{
      frame=0;
      if (reduced.matches) return reset();
      if (!node.hasAttribute("data-motion")) node.setAttribute("data-motion","");
      const rect=table.getBoundingClientRect();
      const p=foldProgress(rect.top-node.getBoundingClientRect().top,rect.height,letter.offsetTop,
        parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0,
        parseFloat(getComputedStyle(letter).scrollMarginTop)||0);
      if (p===previous) return;
      previous=p;

      // Only a short fold turns. The crease keeps travelling after the leaf
      // levels out. A single scroll position defines both, also on the way back.
      const turn=ease((p-.065)/.66);
      const reveal=ease((p-.13)/.77);
      if (button) button.disabled=p>=.18;
      node.setAttribute("data-motion",reveal===1 ? "open" : "turning");
      node.style.setProperty("--opening",String(ease(p)));
      node.style.setProperty("--turn",String(turn));
      node.style.setProperty("--bend",String(Math.sin(turn*Math.PI)));
      node.style.setProperty("--reveal",String(reveal));
    };
    const queue=()=>{if(!frame) frame=requestAnimationFrame(refresh);};
    const ro=new ResizeObserver(queue);
    ro.observe(table);
    ro.observe(node);
    refresh();
    window.addEventListener("scroll",queue,{capture:true,passive:true});
    reduced.addEventListener("change",queue);
    return ()=>{
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll",queue,true);
      reduced.removeEventListener("change",queue);
      reset();
    };
  },[active]);
  return ref;
}

export function TableOpening({invitation:d,edit,editing,prefix,layout,demo}:StudioPresentation) {
  const hasLetter=d.chapters.includes("WELCOME");
  const count=d.portrait ? 1 : 0;
  const {root,part,words,sheet,extras}=designLayers(layout,count);
  const scene=useUnfold(hasLetter && !edit && !editing);
  const message=useRef<HTMLElement>(null);
  function open() {
    const target=message.current;
    if (!target) return;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  return <div ref={scene} className={s.opening+" "+root} data-demo={demo||undefined}>
    <section {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"} className={s.hero}>
      <div className={s.stage}>
        <Setting couple={d.couple} photo={d.portrait} mobile={d.mobilePortrait} layout={layout}/>
        {extras("HERO")}
      </div>
      {edit?.("HERO")}
    </section>
    {hasLetter && <section ref={message} className={s.letter} {...sheet("WELCOME")} tabIndex={-1}
      data-unfold="" data-vowly-block="WELCOME" id={prefix+"WELCOME"}>
      <div className={s.note}>
        <div className={s.address}>
          <div className={s.seal} aria-hidden="true"/>
          <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
          {!edit && !editing && <button data-read="" className={s.read} type="button" onClick={open} aria-label="Открыть письмо">
            <span>Открыть письмо</span>
            <svg viewBox="0 0 24 12" width="18" height="10" aria-hidden="true"><path d="M1 1L12 10 23 1" stroke="currentColor" fill="none" strokeWidth="1.6"/></svg>
          </button>}
        </div>
        <div className={s.sheet}>
          <div className={s.inside}>
            <p {...part("WELCOME","copy")}>{d.message}</p>
          </div>
          <div className={s.leaf} aria-hidden="true">
            <div className={s.front}><Branch/></div>
            <div className={s.back}/>
          </div>
        </div>
      </div>
      {extras("WELCOME")}{edit?.("WELCOME")}
    </section>}
  </div>;
}
