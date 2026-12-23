"use client";

import { type ReactNode, useEffect, useId, useMemo, useState } from "react";
import type { LanguageCode, PersonalizedGuest, WeddingBuilderData } from "@/entities/wedding/model";
import { rsvpText } from "@/entities/wedding/questionnaire";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { effectiveDesign } from "@/features/constructor/lib/design-editions";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { RsvpQuestionnaire } from "@/features/constructor/ui/rsvp-questionnaire";
import { RsvpSuccessActions } from "@/features/constructor/ui/rsvp-success-actions";
import type { CoverPreviewFeed } from "@/features/constructor/lib/cover-preview-feed";
import { afterWedding } from "./theme/invitation-time";
import { InvitationMusic } from "./invitation-music";
import { BookPresentation } from "./book-presentation";
import { FirebirdInvitation } from "./firebird/invitation";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { rendererFor } from "@/invitations/registry";
import { defaultPlatformContent } from "../lib/platform-content";
import { StandardInvitation } from "./standard-invitation";
import { GalleryPositions } from "@/invitations/gallery-frame";
import { DuetPresentation } from "./duet-presentation";

export type PreviewOptions = {
  /** Mount just the open guest chapter. This mode is never allowed to submit. */
  rehearsalLanguage?: LanguageCode;
  /** Studio-only view. A preview never changes the draft or the published schedule. */
  previewAfterWedding?: boolean;
  isPublic?: boolean;
  motionCover?: boolean;
  allowVillaIntro?: boolean;
  walletAvailable?: boolean;
  personalizedGuest?: PersonalizedGuest | null;
  previewMode?: "mobile" | "desktop";
  guestPreview?: boolean;
  onChooseCover?: () => void;
  sectionControl?: (block: import("@/features/studio/workflow").Target["block"]) => ReactNode;
  coverPreviewFeed?: CoverPreviewFeed;
  initial?: WeddingBuilderData;
};

export function InvitationPreview(options: PreviewOptions) {
  const {
    personalizedGuest = null, previewMode, guestPreview = false, sectionControl, coverPreviewFeed,
    isPublic = false, previewAfterWedding = false, rehearsalLanguage, walletAvailable = false,
  } = options;
  const store = useWeddingStore();
  const draft = options.initial ?? store;
  const edition = useMemo(() => {
    const data = effectiveDesign(draft);
    if (data.platformContent.footerText !== "Создано на Vowly") return data;
    return {...data, platformContent:{...data.platformContent, footerText:defaultPlatformContent.footerText}};
  }, [draft]);
  const {
    language: invitationLanguage, platformContent, weddingDate, slug,
    postWeddingMode, postWeddingAutoEnabled, postWeddingHeroImage,
    customMusicDataUrl, musicTrackUrl, customMusicName, musicTrackTitle,
  } = edition;
  const language = rehearsalLanguage ?? invitationLanguage;
  const t = weddingCopy[language];
  const chapterId = useId();
  const selectedAudioSource = customMusicDataUrl ?? musicTrackUrl;
  const selectedAudioName =
    customMusicName ?? musicTrackTitle ?? "Музыка приглашения";
  const [receipt, setReceipt] = useState<PersonalizedGuest | null>(null);
  // Static demos can be hours old. Start their clock only after hydration.
  const [now, setNow] = useState(() => options.initial ? 0 : Date.now());
  const [isRsvpOpen, setIsRsvpOpen] = useState(Boolean(rehearsalLanguage || personalizedGuest ||
    (edition.siteId === "quiz-draft" && (edition.photoComposer?.edition === "GARDEN" || edition.photoComposer?.edition === "FLASH" || edition.photoComposer?.edition === "PAPER" || edition.photoComposer?.edition === "ZEMLYANIKA" || edition.photoComposer?.edition === "ORANGERIE" || edition.photoComposer?.edition === "SEA" || edition.photoComposer?.edition === "MEADOW"))));
  const [isRsvpSent, setIsRsvpSent] = useState(false);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const frame = window.requestAnimationFrame(tick);
    const timer = window.setInterval(tick, 60_000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, []);

  const activePostWeddingMode = useMemo(() => {
    if (postWeddingMode || (!isPublic && previewAfterWedding)) return true;
    if (!postWeddingAutoEnabled || !weddingDate) return false;

    return now !== 0 && afterWedding(weddingDate, now);
  }, [isPublic, now, postWeddingAutoEnabled, postWeddingMode, previewAfterWedding, weddingDate]);

  const reply = !isRsvpOpen && !["wind","svet","kadr","vinyl","sweet","riviera","blue","hydrangea"].includes(rendererFor(edition)) ? (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        setIsRsvpOpen(true);
        setIsRsvpSent(false);
      }}
    >
      {(language === "RU" && platformContent.primaryButtonText) || t.confirm}
    </button>
  ) : isRsvpSent && receipt ? (
    <RsvpSuccessActions
      walletAvailable={walletAvailable}
      magicToken={receipt.magicToken}
      slug={slug}
      language={language}
      attending={receipt.status === "ACCEPTED"}
      onEdit={() => setIsRsvpSent(false)}
      onAnother={personalizedGuest ? undefined : () => {
        setReceipt(null);
        setIsRsvpSent(false);
      }}
    />
  ) : (
    <RsvpQuestionnaire
      isPublic={isPublic && !rehearsalLanguage}
      languageOverride={rehearsalLanguage}
      personalizedGuest={receipt ?? personalizedGuest}
      fallbackErrorText={platformContent.errorText}
      onComplete={(guest: PersonalizedGuest) => {
        setReceipt(guest);
        setIsRsvpSent(true);
      }}
    />
  );
  const music = !rehearsalLanguage && selectedAudioSource && (
    <InvitationMusic
      key={selectedAudioSource}
      source={selectedAudioSource}
      title={selectedAudioName}
      autoStart={isPublic}
      slug={slug}
    />
  );
  const renderer=rendererFor(edition);
  if (renderer === "duet" || renderer === "limonaia" || renderer === "meadow" || renderer === "fields" || renderer === "amalfi" || renderer === "opera" || renderer === "uzor" || renderer === "garden" || renderer === "flash" || renderer === "wind" || renderer === "kadr" || renderer === "vinyl" || renderer === "hydrangea" || renderer === "blue" || renderer === "riviera" || renderer === "sweet" || renderer === "svet" || renderer === "paper" || renderer === "zemlyanika" || renderer === "orangerie" || renderer === "sea") {
    return <>{music}<GalleryPositions.Provider value={edition.galleryFocus}><DuetPresentation {...options} data={edition} prefix={chapterId} after={activePostWeddingMode}
      reply={reply} question={rsvpText(draft.rsvpQuestionSettings, "attendance", t.attendingQuestion)}/></GalleryPositions.Provider></>;
  }
  if (renderer==="album" || renderer==="book" || renderer==="archived-book") {
    const Page = renderer==="archived-book" ? FirebirdInvitation : BookPresentation;
    const cover = coverSources(activePostWeddingMode && postWeddingHeroImage ? {
      ...edition, heroImageDesktop:postWeddingHeroImage, heroImageMobile:postWeddingHeroImage,
      casketCrop:undefined, casketMobileCrop:undefined, coverFocusDesktop:null, coverFocusMobile:null,
    } : edition, previewMode);
    return <>{music}<Page data={edition} language={language} prefix={chapterId} cover={cover} feed={coverPreviewFeed}
      guest={personalizedGuest} editing={Boolean(previewMode && !guestPreview)} rehearsal={Boolean(rehearsalLanguage)}
      now={now} after={activePostWeddingMode} control={isPublic ? undefined : sectionControl}
      reply={reply} question={rsvpText(draft.rsvpQuestionSettings, "attendance", t.attendingQuestion)}/></>;
  }
  return <StandardInvitation {...options} edition={edition} chapterId={chapterId}
    activePostWeddingMode={activePostWeddingMode} music={music} reply={reply}/>;
}
