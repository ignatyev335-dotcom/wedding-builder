"use client";

import { useEffect, useRef } from "react";
import s from "./cinema.module.css";

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** Decor only. The story, links and fallback are rendered on the server. */
export function CinemaStage() {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = stage.current;
    const story = host?.closest<HTMLElement>("[data-cinema-story]");
    if (!host || !story) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const button = story.querySelector<HTMLButtonElement>("[data-cinema-envelope]");
    const cardLinks = Array.from(story.querySelectorAll<HTMLAnchorElement>("[data-cinema-card]"));
    const reel = story.querySelector<HTMLElement>("[data-cinema-reel]");
    const reelLinks = Array.from(story.querySelectorAll<HTMLAnchorElement>("[data-cinema-reel-link]"));
    let stop = () => {};

    function start() {
      if (!host || !story) return;
      stop();
      if (media.matches || connection?.saveData || !("ResizeObserver" in window) || !("IntersectionObserver" in window)) {
        host.dataset.cinemaState = "static";
        return;
      }
      host.dataset.cinemaState = "loading";
      let aborted = false;
      let frame = 0;
      let opened = false;
      let flap = 0, x = 0, y = 0, px = 0, py = 0;
      let height = 0, travel = 1, startY = 0, currentChapter = -1;
      let active = true;
      let draw: ((progress: number, morph: number, pointerX: number, pointerY: number) => void) | undefined;
      let resize: ((width: number,height: number,pixelRatio: number) => void) | undefined;
      let dispose: (() => void) | undefined;
      let select: ((index: number | null) => void) | undefined;
      let hovered: number | null = null, focused: number | null = null;
      let begin = 0;
      let width = 0;
      const canvas = document.createElement("canvas");
      canvas.className = s.canvas;

      function fail() {
        stop();
        if (host) host.dataset.cinemaState = "static";
      }
      function tick() {
        frame = 0;
        if (!draw || !active || document.hidden || !host) return;
        const progress = clamp((window.scrollY - startY) / travel);
        const target = opened && progress < .24 ? 1 : 0;
        flap += (target - flap) * .19;
        x += (px - x) * .15;
        y += (py - y) * .15;
        const more = Math.abs(flap - target) + Math.abs(x - px) + Math.abs(y - py) > .005;
        if (!more) { flap = target; x = px; y = py; }
        host.dataset.cinemaProgress = progress.toFixed(5);
        reel?.style.setProperty("--reel-progress", Math.round(progress * 1000) / 10 + "%");
        const chapter = Math.round(progress * 4);
        if (chapter !== currentChapter) {
          reelLinks[currentChapter]?.removeAttribute("aria-current");
          reelLinks[chapter]?.setAttribute("aria-current", "location");
          currentChapter = chapter;
          host.dataset.cinemaChapter = String(chapter);
        }
        try { draw(progress, flap, x, y); } catch { fail(); return; }
        if (more) schedule();
      }
      function schedule() {
        if (!aborted && active && !document.hidden && !frame) frame = requestAnimationFrame(tick);
      }
      function measure() {
        if (!host || !story) return;
        const bounds = story.getBoundingClientRect();
        startY = bounds.top + window.scrollY;
        height = host.clientHeight;
        width = host.clientWidth;
        travel = Math.max(1, bounds.height - height);
        // Cap raster work, particularly on high-DPR phones and Retina displays.
        resize?.(width, height, Math.min(window.devicePixelRatio || 1, width <= 820 ? 1.4 : 1.6, Math.sqrt(2300000 / Math.max(1,width * height))));
        schedule();
      }
      function toggle() {
        opened = !opened;
        button?.setAttribute("aria-pressed", String(opened));
        story?.setAttribute("data-envelope-open", String(opened));
        schedule();
      }
      function point(event: PointerEvent) {
        if (!host || event.pointerType !== "mouse" || !matchMedia("(pointer:fine)").matches) return;
        px = clamp(event.clientX / host.clientWidth) * 2 - 1;
        py = clamp(event.clientY / host.clientHeight) * 2 - 1;
        schedule();
      }
      function leave() { px = py = 0; schedule(); }
      const listeners = cardLinks.map((card, index) => {
        const sync = () => select?.(focused ?? hovered);
        const enter = (event: PointerEvent) => { if (event.pointerType === "mouse") { hovered = index; sync(); } };
        const exit = () => { if (hovered === index) { hovered = null; sync(); } };
        const focus = () => { focused = index; sync(); };
        const blur = () => { if (focused === index) { focused = null; sync(); } };
        card.addEventListener("pointerenter", enter);
        card.addEventListener("pointerleave", exit);
        card.addEventListener("focus", focus);
        card.addEventListener("blur", blur);
        return () => {
          card.removeEventListener("pointerenter", enter);
          card.removeEventListener("pointerleave", exit);
          card.removeEventListener("focus", focus);
          card.removeEventListener("blur", blur);
        };
      });
      const observer = new ResizeObserver(measure);
      observer.observe(story);
      observer.observe(host);
      const visibility = new IntersectionObserver(([entry]) => {
        active = entry.isIntersecting;
        if (active) schedule();
      });
      visibility.observe(story);
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("pageshow", measure);
      document.addEventListener("visibilitychange", schedule);
      story.addEventListener("pointermove", point, { passive: true });
      story.addEventListener("pointerleave", leave);
      button?.addEventListener("click", toggle);
      button?.removeAttribute("disabled");
      canvas.addEventListener("webglcontextlost", fail, { once: true });
      const redrawn = () => schedule();
      canvas.addEventListener("cinemaasset", redrawn);
      measure();

      stop = () => {
        if (aborted) return;
        aborted = true;
        cancelAnimationFrame(begin);
        cancelAnimationFrame(frame);
        listeners.forEach(unlisten => unlisten());
        observer.disconnect();
        visibility.disconnect();
        window.removeEventListener("scroll", schedule);
        window.removeEventListener("pageshow", measure);
        document.removeEventListener("visibilitychange", schedule);
        story.removeEventListener("pointermove", point);
        story.removeEventListener("pointerleave", leave);
        button?.removeEventListener("click", toggle);
        button?.setAttribute("disabled", "");
        button?.setAttribute("aria-pressed", "false");
        reelLinks[currentChapter]?.removeAttribute("aria-current");
        reel?.style.removeProperty("--reel-progress");
        story.removeAttribute("data-envelope-open");
        canvas.removeEventListener("webglcontextlost", fail);
        canvas.removeEventListener("cinemaasset", redrawn);
        dispose?.();
        canvas.remove();
      };

      // Paint the static hero before fetching or compiling the GPU scene.
      begin = requestAnimationFrame(() => {
        begin = requestAnimationFrame(() => {
          void import("./cinema-engine").then(async ({ createCinema }) => {
            if (aborted) return;
            const renderer = await createCinema(canvas);
            if (aborted) { renderer?.dispose(); return; }
            if (!renderer) { fail(); return; }
            ({ draw, resize, dispose } = renderer);
            select = renderer.selectTemplate;
            select?.(focused ?? hovered);
            host.appendChild(canvas);
            measure();
            draw(clamp((window.scrollY - startY) / travel), flap, x, y);
            host.dataset.cinemaState = "ready";
            schedule();
          }).catch(() => { if (!aborted) fail(); });
        });
      });
    }
    start();
    media.addEventListener("change", start);
    return () => { media.removeEventListener("change", start); stop(); };
  }, []);

  return <div ref={stage} className={s.stage} aria-hidden="true" data-cinema-stage="" data-cinema-state="static" />;
}
