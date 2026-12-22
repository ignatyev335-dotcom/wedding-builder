"use client";

import { useEffect, useId, useRef, useState } from "react";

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

  useEffect(() => {
    if (!ready || !rootRef.current || !("IntersectionObserver" in window)) return;

    const edition = rootRef.current.querySelector("article[data-edition]");
    if (edition) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // Percentage root margins use width, not height. Keep the trigger within
      // the first lines of a chapter on both phones and landscape screens.
      const inset = Math.min(112, Math.round(window.innerHeight * 0.12));
      const pending = new Set<Element>();
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const scene = entry.target;
          observer.unobserve(scene);
          pending.delete(scene);
          scene.classList.remove(invitationStyle.pending);
          if (scene.matches(":focus-within, :target") || scene.querySelector(":target")) continue;
          const interactive = scene.querySelector("a[href], button, input, select, textarea, summary");
          scene.classList.add(interactive ? invitationStyle.fade : invitationStyle.rise);
        }
      }, { rootMargin: `0px 0px -${inset}px 0px` });
      for (const scene of edition.querySelectorAll(
        'section[data-vowly-block]:not([data-vowly-block="HERO"], [data-vowly-block="POST_WEDDING"]), [data-sea-chapters] > section, :scope > footer',
      )) {
        const bounds = scene.getBoundingClientRect();
        if (bounds.top >= window.innerHeight && bounds.height > inset) pending.add(scene);
      }
      for (const scene of pending) {
        scene.classList.add(invitationStyle.pending);
        observer.observe(scene);
      }
      return () => {
        observer.disconnect();
        for (const scene of pending) scene.classList.remove(invitationStyle.pending);
      };
    }

    // Animating a moving touch target can cause the first tap to miss. Leave real
    // controls stable; the cover and non-interactive blocks retain their motion.
    const elements = [...rootRef.current.querySelectorAll<HTMLElement>(
      ".wedding-hero, .wedding-welcome, .wedding-gallery, .wedding-sortable-blocks > .wedding-module",
    )].filter((element) => !element.querySelector("a[href], button, input, select, textarea, summary"));
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // A tall RSVP, deep link or keyboard focus must never be stranded behind an entrance animation.
    elements.forEach((element) => {
      if (element.matches(".wedding-hero") || element.getBoundingClientRect().top <= window.innerHeight) {
        element.classList.add("is-revealed");
      }
      element.classList.add("scroll-reveal");
    });

    if (reduceMotion) {
      elements.forEach((element) => element.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );

    elements.forEach((element, index) => {
      element.style.setProperty("--reveal-delay", `${Math.min(index, 4) * 45}ms`);
      observer.observe(element);
    });

    return () => observer.disconnect();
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
