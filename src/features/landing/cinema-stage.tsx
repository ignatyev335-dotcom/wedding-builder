"use client";

import { useEffect, useRef } from "react";
import { chapterAt, playChapter, seekChapter, type ChapterClip } from "./cinema-chapters";
import { filmUrls, mountChapterFilm, stageFilmOpacity } from "./cinema-film";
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
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const chapters = Array.from(story.querySelectorAll<HTMLElement>("[data-cinema-step]"));
    if (!chapters.length) return;
    const button = story.querySelector<HTMLButtonElement>("[data-cinema-envelope]");
    const cardLinks = Array.from(story.querySelectorAll<HTMLAnchorElement>("[data-cinema-card]"));
    const reel = story.querySelector<HTMLElement>("[data-cinema-reel]");
    const reelLinks = Array.from(story.querySelectorAll<HTMLAnchorElement>("[data-cinema-reel-link]"));
    const coda = story.parentElement?.querySelector<HTMLElement>("[data-cinema-coda]");
    const snap = window.matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 560px)");
    let lastWheel = -Infinity, wheelDelta = 0, wheelUsed = false;
    let lastMagnitude = 0, lastDirection = 0, wheelLockedUntil = 0;

    function wheel(event: WheelEvent) {
      // A mouse-wheel notch often travels only 100–120px. Native mandatory
      // snapping alone would bounce it back into the same full-height step.
      // Touch, keyboard, zoom, and scroll outside the reel stay native.
      if (!snap.matches || event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey ||
          event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
          !(event.target instanceof Element) || event.target.closest("dialog[open], input, select, textarea")) return;
      const now = event.timeStamp || performance.now();
      const direction = Math.sign(event.deltaY);
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      const magnitude = Math.abs(pixels);
      const gap = now - lastWheel;
      // Trackpads send a diminishing coasting tail. Keep its ownership even
      // when a slow frame increases the time between input events.
      const coasting = wheelUsed && direction === lastDirection &&
        magnitude < lastMagnitude * .94 && gap < 1200;
      if (gap > 165 && now >= wheelLockedUntil && !coasting) {
        wheelDelta = 0;
        wheelUsed = false;
      }
      const insideReel = (story?.getBoundingClientRect().bottom ?? 0) > innerHeight / 2;
      if (!insideReel && !wheelUsed) return;
      if (!insideReel) {
        lastWheel = now;
        lastDirection = direction;
        lastMagnitude = magnitude;
        event.preventDefault();
        return;
      }
      const bounds = chapters.map(chapter => chapter.getBoundingClientRect());
      const current = chapterAt(0, bounds.map(bound => bound.top));
      const screen = bounds[current];
      // A short viewport, text zoom, or long custom copy can make a chapter
      // taller than the screen. Its own content must remain normally scrollable.
      if (screen.height > innerHeight + 20 &&
          (direction > 0 ? screen.bottom > innerHeight + 15 : screen.top < -15)) return;
      const next = current + direction;
      if (next < 0 && !wheelUsed) return;
      lastWheel = now;
      lastDirection = direction;
      lastMagnitude = magnitude;
      event.preventDefault();
      if (wheelUsed) return;
      wheelDelta = Math.sign(wheelDelta) === direction ? wheelDelta + pixels : pixels;
      if (Math.abs(wheelDelta) < 30) return;
      wheelUsed = true;
      wheelLockedUntil = now + 640;
      (chapters[next] ?? coda)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // Keep ordinary browser touch behavior outside the reel and on links
    // tapped without a drag. A deliberate vertical flick on a full-screen
    // chapter has one destination, even when the OS adds fling momentum.
    type DeckGesture = { id: number; index: number; x: number; y: number; claimed: boolean };
    let gesture: DeckGesture | undefined;
    function deckStart(event: TouchEvent) {
      gesture = undefined;
      if (!snap.matches || event.touches.length !== 1 || !(event.target instanceof Element) ||
          !event.target.closest("[data-cinema-step]") ||
          event.target.closest("dialog[open], input, select, textarea")) return;
      const bounds = chapters.map(chapter => chapter.getBoundingClientRect());
      const index = chapterAt(0, bounds.map(bound => bound.top));
      if (bounds[index].height > innerHeight + 20) return;
      const touch = event.touches[0];
      gesture = { id: touch.identifier, index, x: touch.clientX, y: touch.clientY, claimed: false };
    }
    function deckMove(event: TouchEvent) {
      if (!gesture || event.touches.length !== 1) { gesture = undefined; return; }
      const touch = event.touches[0];
      if (touch.identifier !== gesture.id) return;
      const x = Math.abs(touch.clientX - gesture.x), y = gesture.y - touch.clientY;
      if (!gesture.claimed && x > 8 && x > Math.abs(y)) { gesture = undefined; return; }
      if (!gesture.claimed && (Math.abs(y) < 6 || (gesture.index === 0 && y < 0))) return;
      if (event.cancelable) {
        event.preventDefault();
        gesture.claimed = true;
      }
    }
    function deckEnd(event: TouchEvent) {
      const current = gesture;
      gesture = undefined;
      if (!current || event.touches.length) return;
      const touch = Array.from(event.changedTouches).find(value => value.identifier === current.id);
      if (!touch) return;
      const y = current.y - touch.clientY, x = touch.clientX - current.x;
      if (current.claimed && event.cancelable) event.preventDefault();
      if (Math.abs(y) < 28 || Math.abs(y) < Math.abs(x) * 1.12) return;
      const next = current.index + Math.sign(y);
      if (next < 0) return;
      // scrollIntoView prevents the browser's remaining momentum from moving
      // beyond this destination if the OS took over before a move was cancelable.
      (chapters[next] ?? coda)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function deckCancel() { gesture = undefined; }

    const page = story.parentElement;
    page?.addEventListener("wheel", wheel, { passive: false });
    page?.addEventListener("touchstart", deckStart, { passive: true });
    page?.addEventListener("touchmove", deckMove, { passive: false });
    page?.addEventListener("touchend", deckEnd, { passive: false });
    page?.addEventListener("touchcancel", deckCancel, { passive: true });
    let stop = () => {};

    function start() {
      if (!host || !story) return;
      stop();
      if (media.matches || connection?.saveData || !("ResizeObserver" in window) || !("IntersectionObserver" in window)) {
        host.dataset.cinemaState = "static";
        return;
      }
      host.dataset.cinemaState = "loading";
      const film = mountChapterFilm(host);
      let warmTimer = 0;
      let aborted = false;
      let frame = 0;
      let opened = false;
      let flap = 0, x = 0, y = 0, px = 0, py = 0;
      let height = 0, currentChapter = -1;
      let anchors: number[] = [];
      let progress = 0, clip: ChapterClip | undefined;
      let settleTimer = 0;
      let lastScroll = -Infinity;
      let touching = false;
      let keepEnvelopeOpen = false;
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
      function tick(now: number) {
        frame = 0;
        if (!draw || !active || document.hidden || !host) return;
        const motion = clip ? playChapter(clip, now) : { frame: progress, playing: false };
        progress = motion.frame;
        if (!motion.playing) {
          clip = undefined;
          keepEnvelopeOpen = false;
        }
        const target = opened || keepEnvelopeOpen ? 1 : 0;
        flap += (target - flap) * .19;
        x += (px - x) * .15;
        y += (py - y) * .15;
        const more = Math.abs(flap - target) + Math.abs(x - px) + Math.abs(y - py) > .005;
        if (!more) { flap = target; x = px; y = py; }
        host.dataset.cinemaProgress = progress.toFixed(5);
        host.dataset.cinemaPlaying = String(motion.playing);
        reel?.style.setProperty("--reel-progress", Math.round(progress * 1000) / 10 + "%");
        film?.show(progress);
        host.style.setProperty("--live-reel-alpha", (1 - stageFilmOpacity(progress)).toFixed(3));
        // A pre-rendered shot replaces the first two GPU set-ups. Keep the
        // live renderer ready for its existing third through fifth chapters.
        if (stageFilmOpacity(progress) < .999 || host.dataset.cinemaState !== "ready") {
          try { draw(progress, flap, x, y); } catch { fail(); return; }
        }
        if (host.dataset.cinemaState !== "ready") {
          host.dataset.cinemaState = "ready";
          button?.removeAttribute("disabled");
          if (!connection?.effectiveType || connection.effectiveType === "4g") {
            warmTimer = window.setTimeout(() => {
              if (!aborted && active && currentChapter <= 1 && !document.hidden) film?.warm();
            }, 950);
          }
        }
        if (more || motion.playing) schedule();
      }
      function schedule() {
        if (!aborted && active && !document.hidden && !frame) frame = requestAnimationFrame(tick);
      }
      function setChapter(chapter: number, animate: boolean) {
        if (!host || chapter === currentChapter) return;
        keepEnvelopeOpen = animate && currentChapter === 0 && opened && chapter > 0;
        const was = currentChapter;
        // Don't play hidden establishing shots while jumping into the catalog.
        film?.go(chapter === 0 ? "closed" : "open", animate && was >= 0 && was <= 1 && chapter <= 1);
        if (chapter !== 0 || currentChapter > 0) setEnvelope(false);
        reelLinks[currentChapter]?.removeAttribute("aria-current");
        reelLinks[chapter]?.setAttribute("aria-current", "location");
        currentChapter = chapter;
        host.dataset.cinemaChapter = String(chapter);
        if (animate) {
          clip = seekChapter(progress, chapter, chapters.length, performance.now());
          if (film && was >= 0 && was <= 1 && chapter <= 1 && clip.duration > 0) {
            clip = { ...clip, duration: Math.max(850, 1720 * Math.abs(clip.to - clip.from) * (chapters.length - 1)) };
          }
          host.dataset.cinemaPlaying = String(clip.duration > 0);
        } else {
          clip = undefined;
          progress = seekChapter(progress, chapter, chapters.length, 0).to;
        }
        schedule();
      }
      function settle() {
        window.clearTimeout(settleTimer);
        if (aborted || touching || !draw || !anchors.length) return;
        const top = window.scrollY;
        const index = chapterAt(top, anchors);
        const point = anchors[index];
        const pageCanSnap = snap.matches && CSS.supports("scroll-snap-type", "y mandatory");
        if (pageCanSnap && top < anchors[anchors.length - 1] + 8 &&
            Math.abs(top - point) > 2 && chapters[index].offsetHeight <= innerHeight + 20 &&
            performance.now() - lastScroll < 750) {
          // A compositor animation can pause between scroll events on slower
          // phones or while address bars move. Do not start the next scene
          // until text and artwork share the same visible chapter.
          settleTimer = window.setTimeout(settle, 75);
          return;
        }
        setChapter(index, true);
      }
      function onScroll() {
        lastScroll = performance.now();
        // Older browsers without a native scrollend still commit only after
        // motion settles. No frame value is sourced from scroll distance.
        window.clearTimeout(settleTimer);
        if (!touching) settleTimer = window.setTimeout(settle, 150);
      }
      function touchStart() { touching = true; window.clearTimeout(settleTimer); }
      function touchEnd() { touching = false; onScroll(); }
      function measure() {
        if (!host) return;
        anchors = chapters.map(chapter => chapter.getBoundingClientRect().top + window.scrollY);
        height = host.clientHeight;
        width = host.clientWidth;
        // Cap raster work, particularly on high-DPR phones and Retina displays.
        resize?.(width, height, Math.min(window.devicePixelRatio || 1, width <= 820 ? 1.4 : 1.6, Math.sqrt(2300000 / Math.max(1,width * height))));
        schedule();
        onScroll();
      }
      function setEnvelope(next: boolean) {
        opened = next;
        button?.setAttribute("aria-pressed", String(opened));
        story?.setAttribute("data-envelope-open", String(opened));
      }
      function toggle() {
        if (currentChapter > 0) return;
        setEnvelope(!opened);
        film?.go(opened ? "ajar" : "closed", true);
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
      window.addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("scrollend", settle, { passive: true });
      window.addEventListener("pageshow", measure);
      story.addEventListener("touchstart", touchStart, { passive: true });
      window.addEventListener("touchend", touchEnd, { passive: true });
      window.addEventListener("touchcancel", touchEnd, { passive: true });
      document.addEventListener("visibilitychange", schedule);
      story.addEventListener("pointermove", point, { passive: true });
      story.addEventListener("pointerleave", leave);
      button?.addEventListener("click", toggle);
      canvas.addEventListener("webglcontextlost", fail, { once: true });
      const redrawn = () => schedule();
      canvas.addEventListener("cinemaasset", redrawn);
      measure();

      stop = () => {
        if (aborted) return;
        aborted = true;
        cancelAnimationFrame(begin);
        cancelAnimationFrame(frame);
        window.clearTimeout(settleTimer);
        window.clearTimeout(warmTimer);
        film?.dispose();
        host.style.removeProperty("--live-reel-alpha");
        listeners.forEach(unlisten => unlisten());
        observer.disconnect();
        visibility.disconnect();
        window.removeEventListener("scroll", onScroll);
        document.removeEventListener("scrollend", settle);
        window.removeEventListener("pageshow", measure);
        story.removeEventListener("touchstart", touchStart);
        window.removeEventListener("touchend", touchEnd);
        window.removeEventListener("touchcancel", touchEnd);
        document.removeEventListener("visibilitychange", schedule);
        story.removeEventListener("pointermove", point);
        story.removeEventListener("pointerleave", leave);
        button?.removeEventListener("click", toggle);
        button?.setAttribute("disabled", "");
        button?.setAttribute("aria-pressed", "false");
        reelLinks[currentChapter]?.removeAttribute("aria-current");
        reel?.style.removeProperty("--reel-progress");
        story.removeAttribute("data-envelope-open");
        delete host.dataset.cinemaChapter;
        delete host.dataset.cinemaProgress;
        delete host.dataset.cinemaPlaying;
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
            setChapter(chapterAt(window.scrollY, anchors), false);
            schedule();
          }).catch(() => { if (!aborted) fail(); });
        });
      });
    }
    start();
    media.addEventListener("change", start);
    return () => {
      page?.removeEventListener("wheel", wheel);
      page?.removeEventListener("touchstart", deckStart);
      page?.removeEventListener("touchmove", deckMove);
      page?.removeEventListener("touchend", deckEnd);
      page?.removeEventListener("touchcancel", deckCancel);
      media.removeEventListener("change", start);
      stop();
    };
  }, []);

  return <div ref={stage} className={s.stage} aria-hidden="true" data-cinema-stage="" data-cinema-state="static">
    <div className={s.film} data-cinema-film="" data-film-shot="closed" data-film-motion="still" data-film-visible="true">
      <div className={s.filmPoster} style={{
        "--film-closed": `url("${filmUrls.closed}")`,
        "--film-ajar": `url("${filmUrls.ajar}")`,
        "--film-open": `url("${filmUrls.open}")`,
      } as React.CSSProperties} />
      <video playsInline muted preload="none" disablePictureInPicture data-film-track="forward" />
      <video playsInline muted preload="none" disablePictureInPicture data-film-track="reverse" />
    </div>
  </div>;
}
