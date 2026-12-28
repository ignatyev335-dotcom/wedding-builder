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
import { rendererFor } from "@/invitations/registry";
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
  useEffect(() => {
    initialize(initialData);
    const frame = window.requestAnimationFrame(() => setReady(true));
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
        'section[data-vowly-block]:not([data-vowly-block="HERO"], [data-vowly-block="POST_WEDDING"]), [data-sea-chapters] > section, :scope > footer',
      )
      : surface.querySelectorAll<HTMLElement>(".wedding-welcome, .wedding-gallery, .wedding-sortable-blocks > .wedding-module");
    if (!chapters.length || edition?.querySelector('[data-vowly-block="POST_WEDDING"]')) return;

    const pending = new Set(chapters);
    const last = chapters[chapters.length - 1];
    let frame = 0;
    let previousY = window.scrollY;
    let previousTime = performance.now();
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

    function check(now: number) {
      frame = 0;
      const height = window.innerHeight;
      const y = window.scrollY;
      const atEnd = y + height >= document.documentElement.scrollHeight - 2;
      // A pause to read shouldn't count towards the duration of the next swipe.
      const elapsed = Math.min(64, Math.max(16, now - previousTime));
      const fast = (y - previousY) / elapsed > height / 460;
      previousTime = now;
      previousY = y;
      started ||= y > 0;
      const visible = [];
      for (const scene of pending) {
        const { top, bottom } = scene.getBoundingClientRect();
        const direct = reduce.matches || scene.matches(":focus-within, :target, :has(:target)");
        // Keep a short cover alone until the first scroll. A short footer may
        // never reach the entry line, especially in the demo under its toolbar.
        if (direct || atEnd || (started && (top <= height * .75 || (scene === last && bottom <= height + 1)))) {
          visible.push({scene, skip: direct || top < height * .16, quick: fast || top < height * .48});
        }
      }
      for (const {scene, skip, quick} of visible) {
        pending.delete(scene);
        scene.classList.remove(invitationStyle.pending);
        if (!skip) {
          scene.classList.add(invitationStyle.enter);
          if (quick) scene.classList.add(invitationStyle.quick);
        }
      }
      if (!pending.size) stop();
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(check);
    }
    function finish(event: FocusEvent) {
      if (event.target instanceof Element) {
        event.target.closest("." + invitationStyle.enter)?.classList.remove(invitationStyle.enter);
      }
    }

    // Mark chapters before first paint; without JS or with reduced motion
    // there is no hiding rule on the server-rendered page.
    for (const scene of pending) scene.classList.add(invitationStyle.pending);
    const resize = new ResizeObserver(schedule);
    resize.observe(surface);
    window.addEventListener("scroll", schedule, { passive:true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    document.addEventListener("focusin", schedule);
    surface.addEventListener("focusin", finish);
    reduce.addEventListener("change", schedule);
    check(previousTime);
    return () => {
      stop();
      surface.removeEventListener("focusin", finish);
      for (const scene of chapters) {
        scene.classList.remove(invitationStyle.pending, invitationStyle.enter, invitationStyle.quick);
      }
    };
  }, [initialData, ready]);

  const renderer = rendererFor(initialData);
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
      data-firebird-demo={initialData.currentTheme === "FIREBIRD" && initialData.siteId === "quiz-draft" || undefined}
      data-invitation-ready={ready ? "true" : "false"}
    >
      {ready || renderer === "book" || renderer === "album" ? (
        <InvitationPreview initial={ready ? undefined : initialData} motionCover allowVillaIntro={initialData.siteId !== "quiz-draft" || initialData.slug === "villa-toscana-demo"}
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
