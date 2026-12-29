"use client";

import { useEffect, useRef } from "react";
import type { StudioPresentation } from "../contract";
import { designLayers } from "../layout-layers";
import { Branch, Setting } from "./card";
import s from "./opening.module.css";

// The card travels in normal flow. Only the table is sticky. With motion disabled,
// during editing and before hydration the guest can always read the whole letter.
function useUnfold(active:boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const node=ref.current;
    const table=node?.querySelector<HTMLElement>('[data-vowly-block="HERO"]');
    if (!active || !node || !table || !window.ResizeObserver) return;
    const button=node.querySelector<HTMLButtonElement>("button[data-read]");
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0, previous=-1;
    const refresh=()=>{
      frame=0;
      if (reduced.matches) {
        node.removeAttribute("data-motion");
        node.style.removeProperty("--opening");
        node.style.removeProperty("--fold");
        previous=-1;
        return;
      }
      if (!node.hasAttribute("data-motion")) node.setAttribute("data-motion","");
      const rect=table.getBoundingClientRect();
      const p=Math.min(1,Math.max(0,(rect.top-node.getBoundingClientRect().top)/Math.max(1,rect.height*.435)));
      if (p===previous) return;
      previous=p;
      // The address is a button only while folded. Keyboard users can still
      // return to it from the top of the invitation.
      if (button) button.disabled=p>.18;
      const t=Math.max(0,Math.min(1,(p-.055)/.77));
      node.style.setProperty("--opening",String(p*p*(3-2*p)));
      node.style.setProperty("--fold",String(1-(1-t)**3));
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
      node.removeAttribute("data-motion");
      node.style.removeProperty("--opening");
      node.style.removeProperty("--fold");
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
        <div className={s.inside}>
          <p {...part("WELCOME","copy")}>{d.message}</p>
          <Branch/>
        </div>
      </div>
      {extras("WELCOME")}{edit?.("WELCOME")}
    </section>}
  </div>;
}
