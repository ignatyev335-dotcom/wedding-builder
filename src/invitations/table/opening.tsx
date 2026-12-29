"use client";

import { useEffect, useRef } from "react";
import type { StudioPresentation } from "../contract";
import { designLayers } from "../layout-layers";
import { Branch, Setting } from "./card";
import { foldAt, playFold } from "./fold";
import s from "./opening.module.css";

// SSR, the editor and reduced motion all keep the complete letter in normal flow.
function useUnfold(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    const letter = node?.querySelector<HTMLElement>("[data-unfold]");
    const button = node?.querySelector<HTMLButtonElement>("button[data-read]");
    if (!active || !node || !letter || !button) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancel: (() => void) | undefined;
    let settle: number | undefined;
    let top = node.getBoundingClientRect().top;
    const initialTop = top;
    let started = false;

    function paint(pose: ReturnType<typeof foldAt>) {
      if (!node || !letter || !button) return;
      button.disabled = pose.opening >= .09;
      node.dataset.motion = pose.done ? "open" : "turning";
      for (const key of ["opening", "turn", "bend", "reveal"] as const) {
        letter.style.setProperty("--" + key, String(pose[key]));
      }
    }
    const show = () => letter.scrollIntoView({block:"start", behavior:"smooth"});
    const begin = () => {
      if (started || reduced.matches) return;
      started = true;
      cancel = playFold(paint);
    };
    const read = () => {
      window.clearTimeout(settle);
      begin();
      letter.focus({preventScroll:true});
      show();
    };
    const scroll = () => {
      if (reduced.matches) return;
      const previous = top;
      top = node.getBoundingClientRect().top;
      if (top === previous) return;
      // Only the table setting returns when the guest revisits the cover.
      node.toggleAttribute("data-away", top < -48);
      if (started || initialTop - top < 6) return;
      begin();
      // Bring the note within reach after a small nudge. If the guest keeps
      // scrolling, never fight their momentum or pull them back up the page.
      const trigger = top;
      settle = window.setTimeout(() => {
        if (top >= trigger - 80 && top <= trigger && letter.getBoundingClientRect().top > innerHeight * .42) show();
      }, 110);
    };
    const preference = () => {
      cancel?.();
      window.clearTimeout(settle);
      if (reduced.matches) {
        started = true;
        node.removeAttribute("data-motion");
        node.removeAttribute("data-away");
        return;
      }
      top = node.getBoundingClientRect().top;
      started ||= top < -5 || window.location.hash === "#" + letter.id;
      node.toggleAttribute("data-away", top < -48);
      paint(foldAt(started ? Infinity : 0));
    };
    preference();
    button.addEventListener("click", read);
    window.addEventListener("scroll", scroll, {capture:true, passive:true});
    reduced.addEventListener("change", preference);
    return () => {
      cancel?.();
      window.clearTimeout(settle);
      window.removeEventListener("scroll", scroll, true);
      button.removeEventListener("click", read);
      reduced.removeEventListener("change", preference);
      node.removeAttribute("data-motion");
      node.removeAttribute("data-away");
      for (const key of ["opening","turn","bend","reveal"]) letter.style.removeProperty("--" + key);
      button.disabled = false;
    };
  }, [active]);
  return ref;
}

export function TableOpening({invitation:d,edit,editing,prefix,layout,demo}:StudioPresentation) {
  const hasLetter=d.chapters.includes("WELCOME");
  const count=d.portrait ? 1 : 0;
  const {root,part,words,sheet,extras}=designLayers(layout,count);
  const scene=useUnfold(hasLetter && !edit && !editing);
  return <div ref={scene} className={s.opening+" "+root} data-demo={demo||undefined}>
    <section {...sheet("HERO")} data-vowly-block="HERO" id={prefix+"HERO"} className={s.hero}>
      <div className={s.stage}>
        <Setting couple={d.couple} photo={d.portrait} mobile={d.mobilePortrait} layout={layout}/>
        {extras("HERO")}
      </div>
      {edit?.("HERO")}
    </section>
    {hasLetter && <section className={s.letter} {...sheet("WELCOME")} tabIndex={-1}
      data-unfold="" data-vowly-block="WELCOME" id={prefix+"WELCOME"}>
      <div className={s.note}>
        <div className={s.address}>
          <div className={s.seal} aria-hidden="true"/>
          <h2 {...part("WELCOME","title")}>{words("WELCOME","title",d.greeting,!demo && d.greeting!=="Дорогие гости!")}</h2>
          {!edit && !editing && <button data-read="" className={s.read} type="button" aria-label="Открыть письмо">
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
