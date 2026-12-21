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
  const [previewData, setPreviewData] = useState(initialData);
  const [ready, setReady] = useState(false);
  const initialHeroId = useId();
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    initialize(previewData);
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, [previewData, initialize]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (initialData.siteId !== "quiz-draft" || !params.has("editorPreview") || window.parent === window) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type !== "VOWLY_EDITOR_DRAFT") return;

      setPreviewData((current) => ({
        ...current,
        ...event.data.draft,
      }));
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const block = target?.closest<HTMLElement>("[data-vowly-block]");
      if (!block) return;

      event.preventDefault();
      event.stopPropagation();

      rootRef.current
        ?.querySelectorAll(".vowly-editor-selected")
        .forEach((element) => element.classList.remove("vowly-editor-selected"));
      block.classList.add("vowly-editor-selected");

      window.parent.postMessage(
        {
          type: "VOWLY_EDITOR_SELECT",
          block: block.dataset.vowlyBlock,
        },
        window.location.origin,
      );
    };

    window.addEventListener("message", handleMessage);
    document.addEventListener("click", handleClick, true);
    window.parent.postMessage({ type: "VOWLY_EDITOR_READY" }, window.location.origin);

    return () => {
      window.removeEventListener("message", handleMessage);
      document.removeEventListener("click", handleClick, true);
    };
  }, [initialData.siteId]);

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
  }, [previewData, ready]);

  const renderer = rendererFor(initialData);
  const afterCover = (initialData.currentTheme === "VILLA_TOSCANA" || initialData.currentTheme === "FIREBIRD") && initialData.postWeddingMode
    ? initialData.postWeddingHeroImage : null;
  const initialCover = coverSources(afterCover ? {
    ...initialData, heroImageDesktop: afterCover, heroImageMobile: afterCover,
    coverFocusDesktop: null, coverFocusMobile: null, casketCrop: undefined, casketMobileCrop: undefined,
  } : initialData);
  return (
    <main
      className={`public-invitation ${invitationStyle.publicSurface} preloader-theme-${previewData.currentTheme.toLowerCase()} ${
        previewData.designTheme ? "has-dynamic-theme" : ""
      }`}
      style={getInvitationDesignStyle(previewData.designTheme, previewData.customFont,
        previewData.currentTheme === "EDITORIAL" ? previewData.photoComposer : undefined)}
      ref={rootRef}
      data-public-theme={previewData.currentTheme}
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
