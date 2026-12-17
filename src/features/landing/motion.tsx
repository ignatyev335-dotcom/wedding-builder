"use client";

import { useEffect, useRef, useState } from "react";
import { MailOpen } from "lucide-react";
import { mountChapterFilm } from "./cinema-film";
import s from "./cinema.module.css";

export function PageMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-collection=lake]");
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sections = root.querySelectorAll<HTMLElement>(":scope > section:not(:first-of-type)");
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.setAttribute("data-in", "");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin:"0px 0px -5% 0px" });
    sections.forEach(section => observer.observe(section));
    const hero = root.querySelector<HTMLElement>("[data-lake]");
    let frame = 0;
    function move() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (hero) hero.style.translate = "0 " + Math.min(scrollY, innerHeight) * .22 + "px";
      });
    }
    move();
    window.addEventListener("scroll", move, {passive:true});
    return () => {
      window.removeEventListener("scroll", move);
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  return null;
}

export function Envelope() {
  const host = useRef<HTMLDivElement>(null);
  const film = useRef<ReturnType<typeof mountChapterFilm>>(undefined);
  const [open,setOpen] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    film.current = mountChapterFilm(host.current);
    return () => film.current?.dispose();
  }, []);
  return <div ref={host}>
    <button className={s.film} type="button" data-cinema-film="" data-film-shot="closed" aria-pressed={open}
      onClick={()=>{
        film.current?.go(open ? "closed" : "open", !matchMedia("(prefers-reduced-motion: reduce)").matches);
        setOpen(!open);
      }}>
      <video playsInline muted preload="none" disablePictureInPicture data-film-track="forward"/>
      <video playsInline muted preload="none" disablePictureInPicture data-film-track="reverse"/>
      <span><MailOpen size={16}/>{open ? "Закрыть конверт" : "Открыть конверт"}</span>
    </button>
  </div>;
}
