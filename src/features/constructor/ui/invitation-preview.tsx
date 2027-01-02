"use client";

import { type ReactNode, useEffect, useId, useMemo, useState } from "react";
import type { EditableBlock, LanguageCode, PersonalizedGuest, WeddingBuilderData } from "@/entities/wedding/model";
import { rsvpText } from "@/entities/wedding/questionnaire";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { attendanceDefaults } from "@/invitations/attendance";
import { designOrder } from "@/invitations/presets";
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
import { demoRsvpOpen, inlineRsvp, isEditorialRenderer, rendererFor } from "@/invitations/registry";
import { defaultPlatformContent } from "../lib/platform-content";
import { StandardInvitation } from "./standard-invitation";
import { GalleryPositions } from "@/invitations/gallery-frame";
import { DuetPresentation } from "./duet-presentation";
import { TableReceipt, TableSeats } from "@/invitations/table/reply";
import { VowEnvelope, VowPlaces } from "@/invitations/vow/reply";
import { LunaGuests, LunaReceipt } from "@/invitations/luna/reply";
import { BloomGuests, BloomReceipt } from "@/invitations/bloom/reply";
import { LakeGuests, LakeReceipt } from "@/invitations/lake/reply";
import { KissReceipt, KissSeats } from "@/invitations/kiss/reply";
import { WindowsLight, WindowsReceipt, WindowsSeats } from "@/invitations/windows/reply";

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
  sectionControl?: (block: EditableBlock) => ReactNode;
  coverPreviewFeed?: CoverPreviewFeed;
  initial?: WeddingBuilderData;
  /** A public form reads its questions from the browser store only after initialization. */
  deferReply?: boolean;
};

export function InvitationPreview(options: PreviewOptions) {
  const {
    personalizedGuest = null, previewMode, guestPreview = false, sectionControl, coverPreviewFeed,
    isPublic = false, previewAfterWedding = false, rehearsalLanguage, walletAvailable = false,
  } = options;
  const store = useWeddingStore();
  const draft = options.initial ?? store;
  const edition = useMemo(() => {
    const design = effectiveDesign(draft);
    const blockOrder = designOrder(design);
    const data = blockOrder === design.blockOrder ? design : {...design, blockOrder};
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
    (edition.siteId === "quiz-draft" && demoRsvpOpen(edition.photoComposer?.edition))));
  const [replyState, setReplyState] = useState<"initial" | "editing" | "sent">("initial");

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

  const renderer = rendererFor(edition);
  const receiptArt = (attending: boolean) => renderer === "luna"
    ? <LunaReceipt attending={attending} language={language}/>
    : renderer === "bloom"
    ? <BloomReceipt attending={attending} language={language}/>
    : renderer === "lake"
    ? <LakeReceipt attending={attending} language={language}/>
    : renderer === "kiss"
    ? <KissReceipt attending={attending} language={language}/>
    : renderer === "table"
    ? <TableReceipt attending={attending} language={language}/>
    : renderer === "windows"
    ? <WindowsReceipt attending={attending} language={language}/>
    : renderer === "vow"
    ? <VowEnvelope names={[edition.partnerOneName, edition.partnerTwoName]} /> : null;
  const attendance = language === "RU" && isEditorialRenderer(renderer) ? attendanceDefaults(edition.photoComposer?.edition) : undefined;
  const reply = options.deferReply ? (
    <noscript>Чтобы отправить ответ, включите JavaScript или свяжитесь с парой.</noscript>
  ) : !isRsvpOpen && !inlineRsvp(renderer) ? (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        setIsRsvpOpen(true);
        setReplyState("editing");
      }}
    >
      {(language === "RU" && platformContent.primaryButtonText) || t.confirm}
    </button>
  ) : replyState === "sent" && receipt ? (
    <>
      {receiptArt(receipt.status === "ACCEPTED")}
      <RsvpSuccessActions
        compactAttendance={!!attendance}
        walletAvailable={walletAvailable}
        magicToken={receipt.magicToken}
        slug={slug}
        language={language}
        attending={receipt.status === "ACCEPTED"}
        onEdit={() => setReplyState("editing")}
        onAnother={personalizedGuest ? undefined : () => {
          setReceipt(null);
          setReplyState("editing");
        }}
      />
    </>
  ) : (
    <RsvpQuestionnaire
      focusOnMount={replyState === "editing"}
      compactAttendance={!!attendance}
      couplePicker={renderer === "luna" ? LunaGuests : renderer === "bloom" ? BloomGuests : renderer === "lake" ? LakeGuests : renderer === "kiss" ? KissSeats : renderer === "windows" ? WindowsSeats : renderer === "table" ? TableSeats : renderer === "vow" ? VowPlaces : undefined}
      acceptArt={renderer === "windows" ? <WindowsLight/> : undefined}
      wrapSelection={renderer === "lake" || renderer === "kiss" || renderer === "table" || renderer === "windows"}
      previewArt={receiptArt}
      isPublic={isPublic && !rehearsalLanguage}
      languageOverride={rehearsalLanguage}
      personalizedGuest={receipt ?? personalizedGuest}
      fallbackErrorText={platformContent.errorText}
      onComplete={(guest, state) => {
        setReceipt(guest);
        setReplyState(state);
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
  if (isEditorialRenderer(renderer)) {
    return <>{music}<GalleryPositions.Provider value={edition.galleryFocus}><DuetPresentation {...options} data={edition} prefix={chapterId} after={activePostWeddingMode}
      reply={reply} question={rsvpText(draft.rsvpQuestionSettings, "attendance", attendance?.attendance ?? t.attendingQuestion)}/></GalleryPositions.Provider></>;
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
