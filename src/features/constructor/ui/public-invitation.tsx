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
    if (!ready || !rootRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    const edition = rootRef.current.querySelector("article[data-edition]");
    const chapters = edition
      ? edition.querySelectorAll<HTMLElement>(
        'section[data-vowly-block]:not([data-vowly-block="HERO"], [data-vowly-block="POST_WEDDING"]), [data-sea-chapters] > section, :scope > footer',
      )
      : rootRef.current.querySelectorAll<HTMLElement>(".wedding-welcome, .wedding-gallery, .wedding-sortable-blocks > .wedding-module");
    const pending = new Set([...chapters].filter(node =>
      node.getBoundingClientRect().top > window.innerHeight * .66));
    if (!pending.size) return;
    const entered = new Set<HTMLElement>();
    let frame = 0;

    function stop() {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      document.removeEventListener("focusin", schedule);
      reduce.removeEventListener("change", schedule);
    }
    function check() {
      frame = 0;
      const height = window.innerHeight;
      // A short final chapter may never reach the normal entry line.
      const atEnd = window.scrollY + height >= document.documentElement.scrollHeight - 2;
      const visible = [];
      for (const scene of pending) {
        const { top, bottom } = scene.getBoundingClientRect();
        const skip = reduce.matches || top < 0 || scene.matches(":focus-within, :target, :has(:target)");
        if (skip || atEnd || bottom <= height + 1 || top <= height * .66) visible.push({scene, skip});
      }
      for (const {scene, skip} of visible) {
        pending.delete(scene);
        scene.classList.remove(invitationStyle.pending);
        if (!skip) {
          entered.add(scene);
          scene.classList.add(invitationStyle.enter);
          scene.addEventListener("focusin", clearEntrance, {once:true});
        }
      }
      if (!pending.size) stop();
    }
    function clearEntrance(event: FocusEvent) {
      (event.currentTarget as HTMLElement).classList.remove(invitationStyle.enter);
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(check);
    }
    for (const scene of pending) scene.classList.add(invitationStyle.pending);
    window.addEventListener("scroll", schedule, { passive:true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    document.addEventListener("focusin", schedule);
    reduce.addEventListener("change", schedule);
    schedule();
    return () => {
      stop();
      for (const scene of pending) scene.classList.remove(invitationStyle.pending);
      for (const scene of entered) {
        scene.removeEventListener("focusin", clearEntrance);
        scene.classList.remove(invitationStyle.enter);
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
