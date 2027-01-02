"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import type {
  PersonalizedGuest,
  WeddingBuilderData,
} from "@/entities/wedding/model";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { getInvitationDesignStyle } from "@/features/constructor/lib/design-theme-style";
import { InvitationPreview } from "@/features/constructor/ui/invitation-preview";
import { isCatalogueEdition, rendererFor } from "@/invitations/registry";
import { VillaNarrativeOpening } from "./villa-narrative-invitation";
import invitationStyle from "./theme/invitation.module.css";
import { InvitationCover, isCoverTheme } from "@/features/constructor/ui/theme/invitation-cover";

export function PublicInvitation({
  initialData,
  personalizedGuest,
  walletAvailable = false,
}: {
  initialData: WeddingBuilderData;
  personalizedGuest: PersonalizedGuest | null;
  walletAvailable?: boolean;
}) {
  const initialize = useWeddingStore((state) => state.initialize);
  const [ready, setReady] = useState(false);
  const initialHeroId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const visibleWelcome = useRef<HTMLElement | null>(null);
  const renderer = rendererFor(initialData);
  const catalogue = initialData.currentTheme === "EDITORIAL" && isCatalogueEdition(initialData.photoComposer?.edition);
  const continuous = ["vow","table","windows","kiss","lake","bloom","luna"].includes(renderer);
  useEffect(() => {
    initialize(initialData);
    const frame = window.requestAnimationFrame(() => {
      // The CSS fallback may have shown the introduction on a slow connection.
      const welcome = rootRef.current?.querySelector<HTMLElement>(':scope[data-await-scroll] [data-vowly-block="WELCOME"]');
      visibleWelcome.current = welcome && welcome.getBoundingClientRect().top < window.innerHeight
        && Number(getComputedStyle(welcome).opacity) > 0 ? welcome : null;
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [initialData, initialize]);

  useLayoutEffect(() => {
    if (!ready || !rootRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || !window.ResizeObserver || !CSS.supports("selector(:has(*))")) return;
    const surface = rootRef.current;
    const edition = surface.querySelector("article[data-edition]");
    const chapters = edition
      ? edition.querySelectorAll<HTMLElement>(
        'section[data-vowly-block]:not([data-unfold], [data-vowly-block="HERO"], [data-vowly-block="POST_WEDDING"]), [data-sea-chapters] > section, :scope > footer',
      )
      : surface.querySelectorAll<HTMLElement>(".wedding-welcome, .wedding-gallery, .wedding-sortable-blocks > .wedding-module");
    if (!chapters.length || edition?.querySelector('[data-vowly-block="POST_WEDDING"]')) return;

    // These editions share a continuous painted edge. Reveal their content in place,
    // before the reader reaches it, without lifting the whole sheet off the previous one.
    const pending = new Set(chapters);
    if (visibleWelcome.current) pending.delete(visibleWelcome.current);
    // Don't blank what a reader reached while the scripts were still downloading.
    if (catalogue && window.scrollY > 0) {
      for (const scene of pending) {
        if (scene.getBoundingClientRect().top < window.innerHeight) pending.delete(scene);
      }
    }
    if (!pending.size) return;
    const last = chapters[chapters.length - 1];
    const moving = new Map<HTMLElement, { elapsed: number; duration: number }>();
    let frame = 0;
    let measure = true;
    let previousY = window.scrollY;
    let previousTime = performance.now();
    let lastFrame = previousTime;
    let started = previousY > 0;

    function stop() {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      document.removeEventListener("focusin", schedule);
      reduce.removeEventListener("change", schedule);
      resize.disconnect();
    }

    function finish(scene: HTMLElement) {
      pending.delete(scene);
      moving.delete(scene);
      scene.classList.remove(invitationStyle.pending, invitationStyle.enter, invitationStyle.continuous);
      scene.style.removeProperty("--chapter-opacity");
      scene.style.removeProperty("--chapter-offset");
    }

    function check(now: number) {
      frame = 0;
      // Cold artwork can take several frames to rasterise. Never skip the
      // middle of the fade to catch up with the wall clock after a stall.
      const dt = Math.max(0, Math.min(34, now - lastFrame));
      lastFrame = now;
      if (measure) {
        measure = false;
        const height = window.innerHeight;
        const y = window.scrollY;
        const atEnd = y + height >= document.documentElement.scrollHeight - 2;
        const speed = (y - previousY) / Math.min(64, Math.max(16, now - previousTime));
        previousTime = now;
        previousY = y;
        started ||= y > 0;
        const visible = [];
        for (const scene of pending) {
          const { top, bottom } = scene.getBoundingClientRect();
          const direct = reduce.matches || scene.matches(":focus-within, :target, :has(:target)");
          if (direct || atEnd || (continuous && top <= height * .96) || (started && (top <= height * .75 || (scene === last && bottom <= height + 1)))) {
            visible.push({ scene, skip: direct || top < height * .16 || (continuous && top < height * .5), quick: continuous || speed > height / 460 || top < height * .48 });
          }
        }
        for (const [scene] of moving) {
          if (reduce.matches || scene.matches(":focus-within, :target, :has(:target)") || scene.getBoundingClientRect().bottom < 0) finish(scene);
        }
        for (const { scene, skip, quick } of visible) {
          if (skip) finish(scene);
          else {
            pending.delete(scene);
            scene.classList.replace(invitationStyle.pending, invitationStyle.enter);
            moving.set(scene, { elapsed: 0, duration: quick ? 580 : 860 });
          }
        }
      }

      for (const [scene, motion] of moving) {
        motion.elapsed += dt;
        const t = motion.elapsed / motion.duration;
        if (t >= 1) finish(scene);
        else {
          scene.style.setProperty("--chapter-opacity", String(t * t * (3 - 2 * t)));
          scene.style.setProperty("--chapter-offset", String((1 - t) ** 3));
        }
      }
      if (moving.size) frame = requestAnimationFrame(check);
      else if (!pending.size) stop();
    }

    function schedule() {
      measure = true;
      if (!frame) frame = requestAnimationFrame(check);
    }

    for (const scene of pending) {
      if (continuous) scene.classList.add(invitationStyle.continuous);
      scene.classList.add(invitationStyle.pending);
    }
    const resize = new ResizeObserver(schedule);
    resize.observe(surface);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    document.addEventListener("focusin", schedule);
    reduce.addEventListener("change", schedule);
    check(previousTime);
    return () => {
      stop();
      pending.forEach(finish);
      moving.forEach((_, scene) => finish(scene));
    };
  }, [catalogue, continuous, initialData, ready]);

  const afterCover = (initialData.currentTheme === "VILLA_TOSCANA" || initialData.currentTheme === "FIREBIRD") && initialData.postWeddingMode
    ? initialData.postWeddingHeroImage : null;
  const initialCover = coverSources(afterCover ? {
    ...initialData, heroImageDesktop: afterCover, heroImageMobile: afterCover,
    coverFocusDesktop: null, coverFocusMobile: null, casketCrop: undefined, casketMobileCrop: undefined,
  } : initialData);
  return (
    <main
      className={`public-invitation ${invitationStyle.publicSurface} preloader-theme-${initialData.currentTheme.toLowerCase()} ${
        initialData.designTheme ? "has-dynamic-theme" : ""
      }`}
      style={getInvitationDesignStyle(initialData.designTheme, initialData.customFont,
        initialData.currentTheme === "EDITORIAL" ? initialData.photoComposer : undefined)}
      ref={rootRef}
      data-public-theme={initialData.currentTheme}
      data-catalogue={catalogue || undefined}
      data-await-scroll={catalogue && !continuous && !ready || undefined}
      data-firebird-demo={initialData.currentTheme === "FIREBIRD" && initialData.siteId === "quiz-draft" || undefined}
      data-invitation-ready={ready ? "true" : "false"}
    >
      {ready || catalogue || renderer === "book" || renderer === "album" ? (
        <InvitationPreview initial={ready ? undefined : initialData} deferReply={catalogue && !ready}
          motionCover allowVillaIntro={initialData.siteId !== "quiz-draft" || initialData.slug === "villa-toscana-demo"}
          isPublic={initialData.siteId !== "quiz-draft"} personalizedGuest={personalizedGuest} walletAvailable={walletAvailable} />
      ) : initialData.currentTheme === "VILLA_TOSCANA" ? (
        <VillaNarrativeOpening data={initialData} language="RU" id={initialHeroId}
          postWedding={initialData.postWeddingMode}/>
      ) : isCoverTheme(initialData.currentTheme) ? (
        <InvitationCover
          theme={initialData.currentTheme}
          book={initialData.russianEdition === "BOOK"}
          summer={initialData.russianEdition === "SUMMER"}
          partnerOneName={initialData.partnerOneName}
          partnerTwoName={initialData.partnerTwoName}
          weddingDate={initialData.weddingDate}
            venueName={initialData.moduleVisibility.MAP && initialData.platformContent.mapEnabled && initialData.venueName !== "Место проведения" ? initialData.venueName : undefined}
          postWedding={initialData.postWeddingMode}
          mobileComposition={isUniversalDesign(initialData.currentTheme, initialData.designPolicy)}
          language="RU"
          {...initialCover}
          coverFont={initialData.coverFont}
          coverLayout={initialData.coverLayout}
          templateLayout={initialData.photoComposer?.edition==="KADR" ? initialData.templateLayout : initialData.templateLayouts?.[initialData.photoComposer?.edition ?? ""]} stripPhotos={initialData.stripPhotos}
          photoComposer={initialData.photoComposer}
        />
      ) : (
        <section className="wedding-hero">
          <h1>{initialData.partnerOneName} и {initialData.partnerTwoName}</h1>
          <p>{initialData.weddingDate}</p>
          {initialData.moduleVisibility.MAP && <p>{initialData.venueName}</p>}
        </section>
      )}
    </main>
  );
}
