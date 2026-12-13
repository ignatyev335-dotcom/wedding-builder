"use client";

import { useLayoutEffect, useRef } from "react";
import { cleanCoverFocus, type CoverFocus, type CoverLayoutCode } from "@/entities/wedding/model";
import { placeCover } from "@/features/constructor/lib/cover-layout";
import css from "./photo-hero.module.css";

type Props = {
  layout: CoverLayoutCode;
  compact: boolean;
  focus?: CoverFocus | null;
  mobileFocus?: CoverFocus | null;
};

/**
 * The server renders a complete, uncropped photo and separate caption. Enhance
 * only the selected source once its dimensions and the real typeset are known.
 * No face recognition, pixel read-back, duplicate data URI or network request.
 */
export function CoverPlacement({ layout, compact, focus, mobileFocus }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const backdrop = ref.current;
    const hero = backdrop?.parentElement;
    const photo = hero?.querySelector<HTMLImageElement>("[data-cover-portrait] img");
    const text = hero?.querySelector<HTMLElement>("[data-photo-content]");
    if (!hero || !photo || !text || !backdrop) return;
    let pending = 0;
    let selected: CoverFocus | null = null;
    const reset = () => {
      delete hero.dataset.coverOverlay;
      delete hero.dataset.coverPlacement;
      delete hero.dataset.coverPanorama;
      hero.style.removeProperty("--cover-column");
      hero.style.removeProperty("--cover-position");
    };
    const measure = () => {
      if (!photo.complete || !photo.naturalWidth || !hero.clientWidth) {
        reset();
        return;
      }
      // Try the same overlay box for each direction. This measurement is
      // synchronous so an unsafe trial composition is never painted.
      if ((layout !== "AUTO" || selected) && layout !== "BELOW") {
        hero.dataset.coverOverlay = "";
        delete hero.dataset.coverPlacement;
      }
      const result = placeCover({
        layout, compact, focus: selected,
        frame: { width: hero.clientWidth, height: hero.clientHeight },
        image: { width: photo.naturalWidth, height: photo.naturalHeight },
        caption: { width: text.offsetWidth, height: text.offsetHeight },
      });
      if ("cropX" in result) {
        hero.style.setProperty("--cover-position", result.cropX * 100 + "% " + result.cropY * 100 + "%");
      } else {
        delete hero.dataset.coverOverlay;
        if ("column" in result) hero.style.setProperty("--cover-column", result.column * 100 + "%");
      }
      hero.toggleAttribute("data-cover-panorama", result.placement === "BELOW"
        && photo.naturalWidth > photo.naturalHeight && hero.clientWidth < 720 && !compact);
      hero.dataset.coverPlacement = result.placement;
    };
    const schedule = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(measure);
    };
    const loaded = () => {
      // currentSrc also handles the studio, which supplies the preferred
      // image directly, and old projects which duplicate a single picture.
      selected = cleanCoverFocus(photo.currentSrc && photo.currentSrc !== photo.src ? mobileFocus : focus);
      if (photo.complete && photo.naturalWidth) {
        // A tiny colour wash extends behind the clear photo. The original
        // photograph appears just once, without resampling or stretching.
        backdrop.getContext("2d")?.drawImage(photo, 0, 0, backdrop.width, backdrop.height);
      }
      measure();
    };
    photo.addEventListener("load", loaded);
    photo.addEventListener("error", reset);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    observer?.observe(hero);
    observer?.observe(text);
    window.addEventListener("resize", schedule);
    document.fonts?.addEventListener("loadingdone", schedule);
    loaded();
    return () => {
      cancelAnimationFrame(pending);
      observer?.disconnect();
      photo.removeEventListener("load", loaded);
      photo.removeEventListener("error", reset);
      window.removeEventListener("resize", schedule);
      document.fonts?.removeEventListener("loadingdone", schedule);
      reset();
    };
  }, [layout, compact, focus, mobileFocus]);

  return <canvas className={css.wash} width={8} height={8} ref={ref} aria-hidden="true" />;
}
