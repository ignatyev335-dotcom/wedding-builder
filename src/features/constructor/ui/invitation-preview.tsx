"use client";

import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gift,
  ImagePlus,
  MapPin,
  MessageSquareText,
  Music2,
  Pause,
  Phone,
  Shirt,
  Users,
  Volume2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type {
  PersonalizedGuest,
  CountdownStyleCode,
  LanguageCode,
} from "@/entities/wedding/model";
import { rsvpText } from "@/entities/wedding/questionnaire";
import { coordinatorNumber } from "@/entities/wedding/coordinator";
import { isVillaSamplePhoto } from "@/features/constructor/lib/cover-photo";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { effectiveDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import {
  getDesignThemeFontFace,
  getInvitationDesignStyle,
} from "@/features/constructor/lib/design-theme-style";
import { RsvpQuestionnaire } from "@/features/constructor/ui/rsvp-questionnaire";
import { RsvpSuccessActions } from "@/features/constructor/ui/rsvp-success-actions";
import type { CoverPreviewFeed } from "@/features/constructor/lib/cover-preview-feed";
import { InvitationCover, isCoverTheme } from "./theme/invitation-cover";
import collectionStyle from "./theme/collection.module.css";
import { afterWedding, ceremonyStart, invitationDay } from "./theme/invitation-time";
import {
  InteractiveYandexMap, InvitationGuide, OrderedChapters, WeddingDateCard,
} from "./theme/guest-experience";
import { giftDestination, resolveCountdownStyle } from "./theme/guest-flow";
import { CountdownArt } from "./theme/countdown-art";
import { defaultPhotoChapterIcons } from "@/features/constructor/lib/photo-chapters";
import { defaultPhotoChapterFinish } from "@/features/constructor/lib/photo-composer";
import { PhotoChapterIcon } from "./theme/photo-chapter-icon";
import { chapterSurface, ChapterEmblem, type IllustratedChapter } from "./theme/chapters";
import themeStyle from "./theme/invitation.module.css";
import { demoPortraitFor } from "@/features/onboarding/lib/demo-portraits";
import { WhisperMapMotif, WhisperSprig, whisperArt } from "./theme/whisper";
import whisperStyle from "./theme/whisper.module.css";
import { WhisperChapterIcon, WhisperMoment } from "./theme/whisper-icons";
import { FirebirdInvitation } from "./firebird/invitation";
import { VillaNarrativeInvitation } from "./villa-narrative-invitation";
import { VillaColophon, VillaCountdown, VillaEmblem, VillaLandscape, VillaPhone } from "./theme/villa-chapters";
import villaStyle from "./theme/villa-chapters.module.css";
import { VillaProgram, VillaAlbum } from "./villa-keepsakes";
import folkStyle from "./theme/folk-edition.module.css";
import folkFaq from "./theme/folk-faq.module.css";
import { folkBloomEdition } from "./theme/folk-bloom";
import { folkFrostEdition } from "./theme/folk-frost";
import { folkLinenEdition } from "./theme/folk-linen";
import { isFolkCollectionTheme } from "@/features/onboarding/lib/editorial-themes";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";

const monthFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function InvitationPreview({
  personalizedGuest = null,
  previewMode,
  guestPreview = false,
  onChooseCover,
  sectionControl,
  coverPreviewFeed,
  isPublic = false,
  previewAfterWedding = false,
  rehearsalLanguage,
  motionCover = false,
  allowVillaIntro = false,
  walletAvailable = false,
}: {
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
  sectionControl?: (block: import("@/features/studio/sections").StudioBlock | "HERO") => ReactNode;
  coverPreviewFeed?: CoverPreviewFeed;
}) {
  const draft = useWeddingStore();
  const edition = useMemo(() => effectiveDesign(draft), [draft]);
  const {
    slug,
    partnerOneName,
    partnerTwoName,
    weddingDate,
    ceremonyTime,
    venueName,
    venueAddress,
    mapLatitude,
    mapLongitude,
    currentTheme,
    designTheme,
    decorativeAsset,
    platformContent,
    fontCode,
    customFont,
    blockOrder,
    moduleVisibility,
    hiddenBlocks,
    musicTrackUrl,
    musicTrackTitle,
    customMusicDataUrl,
    customMusicName,
    countdownTitle,
    countdownStyle,
    timerStyle,
    calendarStyle,
    timelineEvents: timelineSource,
    colorPalette,
    dressMoodboard: dressSources,
    faqItems: faqSource,
    heroImageDesktop,
    heroImageMobile,
    coverPhoto,
    coverFont,
    coverLayout,
    photoComposer,
    coverFocusDesktop,
    coverFocusMobile,
    galleryPhotos: gallerySources,
    wishlistText,
    wishlistItems,
    giftPaymentLink,
    coordinatorName,
    coordinatorRole,
    coordinatorPhoto: coordinatorSource,
    coordinatorPhone,
    photoMask,
    cardStyle,
    noFlowersEnabled,
    noFlowersText,
    transferDescription,
    transferTime,
    transferMeetingPoint,
    invitationText,
    postWeddingMode,
    postWeddingAutoEnabled,
    postWeddingHeroImage,
    postWeddingPhotoUrl,
    postWeddingThankYouText,
    language: invitationLanguage,
    removeBranding,
  } = edition;
  const language = rehearsalLanguage ?? invitationLanguage;
  const t = weddingCopy[language];
  const contactNumber = coordinatorNumber(coordinatorPhone);
  const chapterId = useId();
  const selectedAudioSource = customMusicDataUrl ?? musicTrackUrl;
  const selectedAudioName =
    customMusicName ?? musicTrackTitle ?? "Музыка приглашения";
  const [receipt, setReceipt] = useState<PersonalizedGuest | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [isRsvpOpen, setIsRsvpOpen] = useState(Boolean(rehearsalLanguage || personalizedGuest));
  const [isRsvpSent, setIsRsvpSent] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activePostWeddingMode = useMemo(() => {
    if (postWeddingMode || (!isPublic && previewAfterWedding)) return true;
    if (!postWeddingAutoEnabled || !weddingDate) return false;

    return afterWedding(weddingDate, now);
  }, [isPublic, now, postWeddingAutoEnabled, postWeddingMode, previewAfterWedding, weddingDate]);

  const activeHeroImageDesktop =
    activePostWeddingMode && postWeddingHeroImage
      ? postWeddingHeroImage
      : heroImageDesktop;
  const activeHeroImageMobile =
    activePostWeddingMode && postWeddingHeroImage
      ? postWeddingHeroImage
      : heroImageMobile;

  const actualDate = invitationDay(weddingDate);
  const formattedDate = actualDate
    ? monthFormatter.format(actualDate)
    : "Дата вашей свадьбы";
  const hasDesignedCover = isCoverTheme(currentTheme);
  const folk = currentTheme === "FOLK";
  const whisper = currentTheme === "WHISPER";
  const villa = currentTheme === "VILLA_TOSCANA";
  const timelineEvents = villa ? timelineSource.filter(event => event.title.trim()) : timelineSource;
  const faqItems = villa ? faqSource.filter(item => item.question.trim() || item.answer.trim()) : faqSource;
  const cleanMedia = (value: string | null | undefined) => villa && value && isVillaSamplePhoto(value) ? null : value;
  const galleryPhotos = villa ? gallerySources.filter(value => !isVillaSamplePhoto(value)) : gallerySources;
  const dressMoodboard = villa ? dressSources.filter(value => !isVillaSamplePhoto(value)) : dressSources;
  const coordinatorPhoto = cleanMedia(coordinatorSource);
  const venuePhoto = cleanMedia(draft.venuePhoto) ?? (whisper && draft.siteId === "quiz-draft" && coverPhoto ? whisperArt + "venue-demo.webp" : null);
  const folkCollection = isFolkCollectionTheme(currentTheme);
  const folkEdition = folk ? folkStyle.edition : currentTheme === "FOLK_BLOOM" ? folkBloomEdition
    : currentTheme === "FOLK_FROST" ? folkFrostEdition : currentTheme === "FOLK_LINEN" ? folkLinenEdition : "";

  const swappedAfterWedding = Boolean(activePostWeddingMode && postWeddingHeroImage);
  const cover = coverSources({
    heroImageDesktop: cleanMedia(activeHeroImageDesktop) ?? null, heroImageMobile: cleanMedia(activeHeroImageMobile) ?? null,
    coverPhoto: cleanMedia(coverPhoto) ?? null,
    casketCrop: swappedAfterWedding ? undefined : edition.casketCrop,
    casketMobileCrop: swappedAfterWedding ? undefined : edition.casketMobileCrop,
    coverFocusDesktop: swappedAfterWedding ? null : coverFocusDesktop,
    coverFocusMobile: swappedAfterWedding ? null : coverFocusMobile,
  }, previewMode);
  const reply = !isRsvpOpen ? (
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
  const music = selectedAudioSource && (
    <InvitationMusic
      key={selectedAudioSource}
      source={selectedAudioSource}
      title={selectedAudioName}
      language={language}
    />
  );
  if (currentTheme === "FIREBIRD") {
    return <FirebirdInvitation data={edition} language={language} prefix={chapterId} cover={cover} feed={coverPreviewFeed}
      guest={personalizedGuest} editing={Boolean(previewMode && !guestPreview)} rehearsal={Boolean(rehearsalLanguage)}
      after={activePostWeddingMode} control={isPublic ? undefined : sectionControl}
      music={music} reply={reply} question={rsvpText(draft.rsvpQuestionSettings, "attendance", t.attendingQuestion)}/>;
  }
  const composer = currentTheme === "EDITORIAL" ? photoComposer : undefined;
  // The example exists only in the editing pane, never in the store or guest preview.
  const sample = onChooseCover && !isPublic && !activePostWeddingMode && currentTheme === "EDITORIAL" && !cover.photo
    ? demoPortraitFor(currentTheme) : null;
  const universalDesign = isUniversalDesign(currentTheme, draft.designPolicy);
  // A published wedding keeps its previous chapter layout until republished.
  const chapterStyle = universalDesign ? composer?.chapterIcons ?? (isPublic ? undefined : defaultPhotoChapterIcons) : undefined;
  const modernChapters = chapterStyle !== undefined;
  const journal = modernChapters && composer?.chapterFinish === "JOURNAL";
  const showDecorativeIcons = !villa && !whisper && chapterStyle !== "NONE";
  const chapterRubrics = !villa && !whisper && !folkCollection && !modernChapters;
  const greetingName = personalizedGuest?.name
    ? [personalizedGuest.name, personalizedGuest.isCouple && personalizedGuest.partnerName].filter(Boolean).join(" & ")
    : null;
  const ornament = (chapter: IllustratedChapter) => {
    if (villa) return <VillaEmblem chapter={chapter} language={language}/>;
    if (whisper) return chapter === "WELCOME" ? <WhisperSprig/> : <WhisperChapterIcon chapter={chapter}/>;
    if (!hasDesignedCover || chapterStyle === "NONE") return null;
    return chapterStyle
      ? <figure data-emblem={chapter} aria-hidden="true"><PhotoChapterIcon chapter={chapter} pack={chapterStyle}/></figure>
      : <ChapterEmblem theme={currentTheme} chapter={chapter} />;
  };
  const customFontFace = getDesignThemeFontFace(designTheme, customFont);

  const coordinatorPortrait = coordinatorPhoto ? (
    <Image
      className="coordinator-avatar"
      src={coordinatorPhoto}
      alt={coordinatorName}
      width={112}
      height={112}
      unoptimized
    />
  ) : !modernChapters ? <Users size={28} /> : null;

  const guestCanReply = !activePostWeddingMode && platformContent.rsvpEnabled && moduleVisibility.RSVP;
  const rsvpSection = (
    <section
      data-vowly-block="RSVP"
      className="wedding-module wedding-rsvp"
    >
      {showDecorativeIcons && <Users size={19} />}
      {ornament("RSVP")}
      {chapterRubrics && <span>{language === "RU" ? "Ответ на приглашение" : t.survey}</span>}
      <h2>{rsvpText(draft.rsvpQuestionSettings, "attendance", t.attendingQuestion)}</h2>
      {reply}
      {!isPublic && sectionControl?.("RSVP")}
    </section>
  );

  const invitationChapters = <>
      {!hiddenBlocks?.includes("GALLERY") && galleryPhotos.length > 0 && (
        <section className="wedding-module wedding-gallery" data-vowly-block="GALLERY">
          {ornament("GALLERY")}
          {chapterRubrics && <span>Love Story</span>}
          <h2>{villa || whisper ? {RU:"Наша история",EN:"Our story",ZH:"我们的故事"}[language] : "Моменты нашей истории"}</h2>
          {whisper ? <ul className={whisperStyle.story} aria-label={{RU:"Фотографии нашей истории",EN:"Our story photos",ZH:"我们的照片"}[language]}>
            {galleryPhotos.map((photo, i) => <li key={i}><Image src={photo} alt={`${i + 1}`} fill unoptimized loading="lazy"
              sizes="(max-width: 650px) 90vw, 320px" /></li>)}
          </ul> : <LoveStoryGallery photos={galleryPhotos} villaLanguage={villa ? language : undefined}/>}
          {villa && <p data-villa-gallery-hint="">{{RU:"Нажмите на фото, чтобы открыть его",EN:"Tap a photo to open it",ZH:"点击照片查看大图"}[language]}</p>}
          {!isPublic && sectionControl?.("GALLERY")}
        </section>
      )}

      {activePostWeddingMode && (
        <section className="wedding-module post-wedding-thanks" data-vowly-block="POST_WEDDING">
          {ornament("POST_WEDDING")}
          {showDecorativeIcons && <ImagePlus size={19} />}
          {chapterRubrics && <span>Спасибо, что были рядом</span>}
          <h2>{villa ? {RU:"Какой это был день!",EN:"What a wonderful day!",ZH:"多么美好的一天！"}[language] : "Этот день стал особенным благодаря вам"}</h2>
          {villa && <VillaLandscape afterWedding photo={cleanMedia(postWeddingHeroImage)} language={language}/>}
          <p>{postWeddingThankYouText}</p>
          {postWeddingPhotoUrl ? (
            <a
              href={postWeddingPhotoUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
            >
              <ImagePlus size={19} />
              {villa ? {RU:"Смотреть фотографии",EN:"View wedding photos",ZH:"查看婚礼照片"}[language] : "Скачать фотографии со свадьбы"}
              <ExternalLink size={13} />
            </a>
          ) : (
            <small>{villa ? {RU:"Фотографии появятся здесь чуть позже.",EN:"The photos will be here soon.",ZH:"照片即将在此发布。"}[language] : "Ссылка на готовые фотографии скоро появится"}</small>
          )}
        </section>
      )}

      {!activePostWeddingMode && moduleVisibility.COUNTDOWN && (
        <section
          data-vowly-block="COUNTDOWN"
          className="wedding-module wedding-countdown"
        >
          {ornament("COUNTDOWN")}
          {showDecorativeIcons && <CalendarDays size={19} />}
          {chapterRubrics && <span>{language === "EN" ? "Until we meet" : language === "ZH" ? "距离我们相聚还有" : "До нашей встречи"}</span>}
          <h2>{countdownTitle}</h2>
          <Countdown
            weddingDate={weddingDate}
            ceremonyTime={ceremonyTime}
            style={resolveCountdownStyle(currentTheme, timerStyle, countdownStyle)}
            language={language}
            collection={universalDesign}
            villa={villa}
          />
          {!isPublic && sectionControl?.("COUNTDOWN")}
        </section>
      )}

      {!activePostWeddingMode &&
        platformContent.timelineEnabled &&
        moduleVisibility.TIMELINE && (!villa || timelineEvents.length > 0) && (
        <section
          data-vowly-block="TIMELINE"
          className="wedding-module"
        >
          {villa ? <VillaProgram events={timelineEvents} language={language}/> : folk ? (
            <>
              <div className={folkStyle.programHeading}>
                {ornament("TIMELINE")}
                <h2>{{ RU: "Программа дня", EN: "Wedding day schedule", ZH: "婚礼日程" }[language]}</h2>
              </div>
              <ol className={folkStyle.program} role="list">
                {timelineEvents.map((event) => (
                  <li className={folkStyle.moment} data-folk-moment="" key={event.id}>
                    <time dateTime={event.time}>{event.time}</time>
                    <p>{event.title}</p>
                    <svg aria-hidden="true" viewBox="0 0 25 36" width="25" height="36" fill="none">
                      <path d="M12.5 34V2m0 23C2 23 3 14 2 11c7 1 11 8 10.5 14Zm0-6c8-1 11-7 10.5-12-7 1-10 7-10.5 12ZM9 8l3.5-5L16 8m-7 20 3.5 5 3.5-5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <>
              {ornament("TIMELINE")}
              {showDecorativeIcons && <CalendarDays size={19} />}
              {chapterRubrics && <span>{{ RU: "Наш день", EN: "Our day", ZH: "婚礼当天" }[language]}</span>}
              <h2>{{ RU: folkCollection || whisper || villa ? "Программа дня" : "Программа", EN: "Schedule", ZH: "安排" }[language]}</h2>
              <div className="timeline-row">
                {timelineEvents.map((event) => (
                  <div className="timeline-preview-event" key={event.id}>
                    {whisper && <WhisperMoment title={event.title}/>}
                    <time dateTime={event.time}>{event.time}</time>
                    <p>{event.title}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          {!isPublic && sectionControl?.("TIMELINE")}
        </section>
      )}

      {!activePostWeddingMode &&
        platformContent.dressCodeEnabled &&
        moduleVisibility.DRESS_CODE && (
        <section
          data-vowly-block="DRESS_CODE"
          className="wedding-module wedding-dress"
        >
          {ornament("DRESS_CODE")}
          {showDecorativeIcons && <Shirt size={19} />}
          {chapterRubrics && <span>{{ RU: "Дресс-код", EN: "Dress code", ZH: "着装要求" }[language]}</span>}
          <h2>{villa ? {RU:"Дресс-код",EN:"Dress code",ZH:"着装要求"}[language] : { RU: "Цвета нашей свадьбы", EN: "Our wedding colours", ZH: "婚礼配色" }[language]}</h2>
          {villa && colorPalette.length > 0 && <p>{{RU:"Будем рады, если вы выберете для праздника один из этих оттенков.",EN:"We’d love to see you in one of these shades.",ZH:"欢迎您挑选以下色调的服装参加婚礼。"}[language]}</p>}
          <div className="preview-palette">
            {colorPalette.map((color, index) => (
              <i key={`${color}-${index}`} style={{ backgroundColor: color }} />
            ))}
          </div>
          {dressMoodboard.length > 0 && (
            <div className="dress-moodboard">
              {dressMoodboard.map((photo, index) => (
                <figure key={`${photo.slice(-16)}-${index}`}>
                  <Image
                    src={photo}
                    alt={villa ? {RU:"Пример дресс-кода",EN:"Dress code example",ZH:"着装示例"}[language] + " " + (index + 1) : `Референс дресс-кода ${index + 1}`}
                    fill
                    unoptimized
                  />
                </figure>
              ))}
            </div>
          )}
          {!isPublic && sectionControl?.("DRESS_CODE")}
        </section>
      )}

      {!activePostWeddingMode && platformContent.mapEnabled && moduleVisibility.MAP && (
        <section
          data-vowly-block="MAP"
          className="wedding-module wedding-location"
        >
          {villa && <>
            {ornament("MAP")}
            <h2>{{RU:"Где мы встретимся",EN:"Where we’ll meet",ZH:"我们相聚的地方"}[language]}</h2>
            <VillaLandscape photo={venuePhoto} language={language}/>
            {venueName && venueName !== "Место проведения" && <h3>{venueName}</h3>}
          </>}
          {!villa && !venuePhoto && <>
            {showDecorativeIcons && <MapPin size={19} />}
            {ornament("MAP")}
          </>}
          {chapterRubrics && <span>{{ RU: "Место проведения", EN: "Venue", ZH: "婚礼场地" }[language]}</span>}
          {!villa && (venuePhoto ? (
            <figure className={themeStyle.venuePhoto} data-venue-photo="">
              <Image src={venuePhoto} alt={{ RU:"Фото площадки", EN:"Venue photo", ZH:"场地照片" }[language]}
                width={900} height={560} unoptimized loading="lazy" />
            </figure>
          ) : whisper ? <div className={whisperStyle.venueMedia}><WhisperMapMotif /></div> : null)}
          {!villa && <h2>{venueName || "До встречи на празднике"}</h2>}
          <p>{venueAddress || { RU: "Адрес сообщим позже", EN: "Address to follow", ZH: "地址稍后公布" }[language]}</p>
          {(venueAddress || (mapLatitude !== null && mapLongitude !== null)) && (
            <InteractiveYandexMap
              address={venueAddress}
              language={language}
              latitude={mapLatitude}
              longitude={mapLongitude}
              villa={villa}
            />
          )}
          {!isPublic && sectionControl?.("MAP")}
        </section>
      )}

      {!activePostWeddingMode && moduleVisibility.TRANSFER && (
        <section
          data-vowly-block="TRANSFER"
          className="wedding-module"
        >
          {ornament("TRANSFER")}
          {showDecorativeIcons && <CalendarDays size={19} />}
          {chapterRubrics && <span>{{ RU: "Как добраться", EN: "Getting there", ZH: "交通安排" }[language]}</span>}
          <h2>{{ RU: "Трансфер", EN: "Shuttle service", ZH: "接驳车" }[language]}</h2>
          {transferDescription?.trim() && <p>{transferDescription}</p>}
          {transferTime || transferMeetingPoint?.trim() ? (
            <div className="transfer-details">
              <span>
                <strong>{transferTime || { RU: "Уточним", EN: "To follow", ZH: "待定" }[language]}</strong>
                <small>{{ RU: "время сбора", EN: "pick-up time", ZH: "集合时间" }[language]}</small>
              </span>
              <span>
                <strong>{transferMeetingPoint?.trim() || { RU: "Уточним", EN: "To follow", ZH: "待定" }[language]}</strong>
                <small>{{ RU: "место сбора", EN: "meeting point", ZH: "集合地点" }[language]}</small>
              </span>
            </div>
          ) : !transferDescription?.trim() && (
            <p>{{ RU: "Время и место сбора сообщим позже.", EN: "Pick-up details will follow.", ZH: "集合时间和地点将另行通知。" }[language]}</p>
          )}
          {!isPublic && sectionControl?.("TRANSFER")}
        </section>
      )}

      {!activePostWeddingMode && !hiddenBlocks?.includes("WISHLIST") && ((villa ? wishlistText?.trim() : wishlistText) || wishlistItems.length > 0 || noFlowersEnabled) && (
        <section
          data-vowly-block="WISHLIST"
          className="wedding-module wedding-wishlist"
        >
          {ornament("WISHLIST")}
          {showDecorativeIcons && <Gift size={19} />}
          {chapterRubrics && <span>Подарки</span>}
          <h2>{villa ? {RU:"Пожелания",EN:"Our wishes",ZH:"我们的心愿"}[language] : "Ваше присутствие — уже подарок"}</h2>
          <p>{wishlistText}</p>
          {noFlowersEnabled && (
            <blockquote className="no-flowers-note">
              <span>{{ RU: "О цветах", EN: "Flowers", ZH: "关于鲜花" }[language]}</span>
              <p>{noFlowersText}</p>
            </blockquote>
          )}
          {wishlistItems.length > 0 && (
            <div>
              {wishlistItems.map((item) => {
                const url = giftDestination(item, giftPaymentLink);
                const title = item.title || { RU: "Подарок", EN: "Gift", ZH: "礼物" }[language];
                if (!url) return <p key={item.id}>{title}</p>;
                return (
                  <a key={item.id} href={url} target="_blank" rel="noopener noreferrer"
                    onClick={(event) => event.stopPropagation()}>
                    <Gift size={15} />
                    <span>
                      {title}
                      <small>
                        {item.type === "EXPERIENCE"
                          ? { RU: "Подарить впечатление", EN: "Give an experience", ZH: "赠送体验" }[language]
                          : { RU: "Открыть подарок", EN: "View gift", ZH: "查看礼物" }[language]}
                      </small>
                    </span>
                    <ExternalLink size={12} />
                  </a>
                );
              })}
            </div>
          )}
          {!isPublic && sectionControl?.("WISHLIST")}
        </section>
      )}

      {!activePostWeddingMode && !hiddenBlocks?.includes("COORDINATOR") && coordinatorName?.trim() && (
        <section
          data-vowly-block="COORDINATOR"
          className="wedding-module wedding-coordinator"
        >
          {ornament("COORDINATOR")}
          {villa && <h2>{{RU:"Координатор",EN:"Coordinator",ZH:"婚礼协调人"}[language]}</h2>}
          {villa ? coordinatorPhoto ? coordinatorPortrait : <VillaPhone/> : !modernChapters && coordinatorPortrait}
          {chapterRubrics && <span>{{ RU: "По всем вопросам", EN: "Questions?", ZH: "如有疑问" }[language]}</span>}
          {villa ? <h3>{coordinatorName}</h3> : <h2>{coordinatorName}</h2>}
          <p>{coordinatorRole?.trim() || { RU: "Координатор свадьбы", EN: "Wedding coordinator", ZH: "婚礼协调人" }[language]}</p>
          {modernChapters && coordinatorPortrait}
          {contactNumber && (
            <div className="coordinator-actions">
              <a href={`tel:${contactNumber}`} onClick={event => event.stopPropagation()}>
                <Phone size={17} aria-hidden="true"/>
                {{ RU: "Позвонить", EN: "Call", ZH: "拨打电话" }[language]}
              </a>
              <a href={`sms:${contactNumber}`} onClick={event => event.stopPropagation()}
                aria-label={{ RU: "Написать SMS", EN: "Text by SMS", ZH: "发送短信" }[language]}>
                <MessageSquareText size={17} aria-hidden="true"/>
                {{ RU: "Написать", EN: "Text", ZH: "发送短信" }[language]}
              </a>
            </div>
          )}
          {!isPublic && sectionControl?.("COORDINATOR")}
        </section>
      )}

      {!activePostWeddingMode && !hiddenBlocks?.includes("FAQ") && faqItems.length > 0 && (
        <section
          data-vowly-block="FAQ"
          className="wedding-module wedding-faq"
        >
          {ornament("FAQ")}
          {chapterRubrics && <span>Полезно знать</span>}
          <h2>{villa ? {RU:"Частые вопросы",EN:"Questions and answers",ZH:"常见问题"}[language] : "Частые вопросы"}</h2>
          <div className={folk ? folkFaq.folio : "faq-accordion"} data-folk-faq={folk ? "" : undefined}>
            {faqItems.map((item) => (
              <details key={item.id}>
                <summary>
                  <span>{item.question || (villa ? {RU:"Вопрос",EN:"Question",ZH:"问题"}[language] : "Вопрос")}</span>
                  {folk ? (
                    <span className={folkFaq.clasp} aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" focusable="false">
                        <path d="M3 7Q5 6 8 8L12 11.5 16 8Q19 6 21 7L12 18Z"/>
                      </svg>
                    </span>
                  ) : <ChevronDown size={16} />}
                </summary>
                <p>{item.answer || (villa ? {RU:"Ответ скоро появится.",EN:"An answer will follow.",ZH:"答案将稍后公布。"}[language] : "Ответ скоро появится.")}</p>
              </details>
            ))}
          </div>
          {!isPublic && sectionControl?.("FAQ")}
        </section>
      )}

  </>;
  const closing = journal && !activePostWeddingMode && partnerOneName && partnerTwoName ? (
    <footer className={themeStyle.signoff}>
      <span>{({ RU:"С любовью", EN:"With love", ZH:"致以爱意" })[language]}</span>
      <p dir="auto">{partnerOneName} <i>&amp; {partnerTwoName}</i></p>
      {actualDate && <time dateTime={weddingDate}>{actualDate.toLocaleDateString(
        ({ RU:"ru-RU", EN:"en-GB", ZH:"zh-CN" })[language], { timeZone:"UTC", day:"2-digit", month:"2-digit", year:"numeric" }
      )}</time>}
    </footer>
  ) : villa && !activePostWeddingMode && <VillaColophon first={partnerOneName} second={partnerTwoName} date={actualDate} language={language}/>;
  const signature = !removeBranding && (
        <footer className="vowly-signature">
          {whisper && <div className={whisperStyle.colophon}><span>{[partnerOneName,partnerTwoName].map(name => Array.from(name.trim())[0]).filter(Boolean).join(" & ")}</span><WhisperSprig/></div>}
          {platformContent.footerText}
          {!platformContent.footerText.toLowerCase().includes("vowly") && (
            <>
              {" "}
              <Link href="/" onClick={(event) => event.stopPropagation()}>
                Vowly
              </Link>
            </>
          )}
        </footer>
      );

  if (villa) {
    return <VillaNarrativeInvitation data={edition} language={language} prefix={chapterId}
      previewMode={previewMode} activePostWedding={activePostWeddingMode}
      openEnvelope={allowVillaIntro && !personalizedGuest}
      introKey={(isPublic || slug === "villa-toscana-demo") && slug ? slug : undefined}
      rehearsalLanguage={rehearsalLanguage} personalizedGuest={personalizedGuest}
      isPublic={isPublic} walletAvailable={walletAvailable} guestCanReply={guestCanReply}
      chapters={invitationChapters.props.children} music={music} closing={closing} signature={signature}/>;
  }

  const invitation = (
    <article
      className={`${themeStyle.invitation} ${chapterSurface} ${collectionStyle.invitation} ${folkEdition} ${whisper ? whisperStyle.edition : ""} ${hasDesignedCover ? themeStyle.composed : ""} wedding-site-preview wedding-theme-${currentTheme.toLowerCase()} wedding-font-${fontCode.toLowerCase()} photo-mask-${photoMask.toLowerCase()} card-style-${cardStyle.toLowerCase()} ${
        designTheme ? "has-dynamic-theme" : ""
      }`}
      style={getInvitationDesignStyle(designTheme, customFont, composer)}
      data-invitation-theme={currentTheme}
      data-chronology-finish={universalDesign ? "relief" : undefined}
      data-composer-palette={composer?.palette}
      data-photo-chapters={chapterStyle}
      data-chapter-finish={modernChapters ? composer?.chapterFinish ?? defaultPhotoChapterFinish : undefined}
      lang={language.toLowerCase()}
    >
      {customFontFace && <style>{customFontFace}</style>}
      {folk && <div className={folkStyle.velvet} aria-hidden="true"/>}
      {rehearsalLanguage ? (
        <OrderedChapters order={blockOrder} prefix={chapterId}>{rsvpSection}</OrderedChapters>
      ) : <>
      {music}

      {decorativeAsset && (
        <Image
          className={`wedding-decorative-asset asset-${decorativeAsset.type.toLowerCase()}`}
          src={decorativeAsset.url}
          width={112}
          height={112}
          unoptimized
          alt=""
        />
      )}

      {whisper && !activePostWeddingMode && (
        <nav className={whisperStyle.weddingNav} aria-label={{RU:"Разделы приглашения",EN:"Wedding navigation",ZH:"邀请导航"}[language]}>
          <a href={"#" + chapterId + "HERO"}>{{RU:"Приглашение",EN:"Invitation",ZH:"邀请"}[language]}</a>
          {platformContent.timelineEnabled && moduleVisibility.TIMELINE && <a href={"#" + chapterId + "TIMELINE"}>{{RU:"Программа",EN:"Schedule",ZH:"安排"}[language]}</a>}
          {platformContent.mapEnabled && moduleVisibility.MAP && <a href={"#" + chapterId + "MAP"}>{{RU:"Для гостей",EN:"Venue",ZH:"地点"}[language]}</a>}
          {faqItems.length > 0 && !hiddenBlocks?.includes("FAQ") && <a href={"#" + chapterId + "FAQ"}>FAQ</a>}
        </nav>
      )}
      {hasDesignedCover ? (
        <section id={whisper ? chapterId + "HERO" : undefined} data-vowly-block="HERO" className={`wedding-hero ${themeStyle.hero}`}>
          <InvitationCover
            coverPreviewFeed={coverPreviewFeed}
            plainCaption={universalDesign && !isPublic}
            mobileComposition={universalDesign}
            theme={currentTheme}
            partnerOneName={partnerOneName}
            partnerTwoName={partnerTwoName}
            weddingDate={weddingDate}
            venueName={moduleVisibility.MAP && platformContent.mapEnabled && venueName !== "Место проведения" ? venueName : undefined}
            language={language}
            {...cover}
            photo={cover.photo || sample}
            coverFont={coverFont}
            coverLayout={coverLayout}
            photoComposer={composer}
            composerDevice={previewMode}
            postWedding={activePostWeddingMode}
            motion={motionCover}
            replyTo={whisper && guestCanReply ? "#" + chapterId + "RSVP" : undefined}

          />
          {sample && <button type="button" className={themeStyle.examplePhoto} onClick={onChooseCover}>
            Пример · <strong>Добавить фото</strong>
          </button>}
          {!isPublic && sectionControl?.("HERO")}
        </section>
      ) : (
        <section
          data-vowly-block="HERO"
          className={`wedding-hero break-words hyphens-auto overflow-hidden ${
            activeHeroImageDesktop || activeHeroImageMobile || coverPhoto ? "has-cover" : ""
          }`}
        >
          {(activeHeroImageDesktop || activeHeroImageMobile || coverPhoto) && (
            <>
              {previewMode ? (
                <Image
                  className="wedding-cover"
                  src={
                    previewMode === "mobile"
                      ? activeHeroImageMobile ?? activeHeroImageDesktop ?? coverPhoto!
                      : activeHeroImageDesktop ?? activeHeroImageMobile ?? coverPhoto!
                  }
                  alt=""
                  fill
                  priority
                  unoptimized
                />
              ) : (
                <>
                  <Image
                    className="wedding-cover hidden md:block"
                    src={activeHeroImageDesktop ?? activeHeroImageMobile ?? coverPhoto!}
                    alt=""
                    fill
                    priority
                    unoptimized
                  />
                  <Image
                    className="wedding-cover block md:hidden"
                    src={activeHeroImageMobile ?? activeHeroImageDesktop ?? coverPhoto!}
                    alt=""
                    fill
                    priority
                    unoptimized
                  />
                </>
              )}
              <div className="wedding-cover-overlay" />
            </>
          )}
          <span className="wedding-kicker">
            {activePostWeddingMode ? "Этот день останется с нами" : t.invitation}
          </span>
          <div className="boho-sun" aria-hidden="true" />
          <h1 className="wedding-couple-names flex max-w-full flex-col items-center overflow-hidden break-words px-2 text-center leading-none tracking-tight">
            <span className="wedding-couple-name text-3xl sm:text-5xl md:text-6xl lg:text-7xl">
              {partnerOneName}
            </span>
            <i className="text-2xl md:text-3xl" aria-hidden="true">
              &amp;
            </i>
            <span className="wedding-couple-name text-3xl sm:text-5xl md:text-6xl lg:text-7xl">
              {partnerTwoName}
            </span>
          </h1>
          <p>{activePostWeddingMode ? "Спасибо, что были с нами!" : formattedDate}</p>
          <span className="wedding-scroll-line" />
          {!isPublic && sectionControl?.("HERO")}
        </section>
      )}

      {hasDesignedCover && !folkCollection && !modernChapters && !whisper && !activePostWeddingMode && (
        <InvitationGuide
          order={blockOrder}
          prefix={chapterId}
          language={language}
          visible={{
            TIMELINE: platformContent.timelineEnabled && moduleVisibility.TIMELINE,
            MAP: platformContent.mapEnabled && moduleVisibility.MAP,
            RSVP: platformContent.rsvpEnabled && moduleVisibility.RSVP,
          }}
        />
      )}

      {!activePostWeddingMode && !hiddenBlocks?.includes("WELCOME") && platformContent.greetingEnabled && (
        <section className="wedding-welcome" data-vowly-block="WELCOME">
          <div className={themeStyle.salutation}>
            {folk && (partnerOneName || partnerTwoName) ? <div className={folkStyle.seal} data-emblem="WELCOME" aria-hidden="true">
              {[partnerOneName,partnerTwoName].map(name => Array.from(name.trim())[0]).filter(Boolean).join("·")}
            </div> : ornament("WELCOME")}
            {modernChapters || whisper ? (
              <>
                <h2>{greetingName || t.dearGuests}</h2>
                <p>{invitationText.trim() ? invitationText : t.welcome}</p>
              </>
            ) : (
              <>
                {greetingName ? <span className={folk ? folkStyle.salute : undefined}>{greetingName}</span>
                  : chapterRubrics && <span>{t.dearGuests}</span>}
                <h2>{t.welcome}</h2>
                <p>{invitationText}</p>
              </>
            )}
          </div>
          {hasDesignedCover && actualDate && (
            <WeddingDateCard
              date={actualDate}
              language={language}
              theme={currentTheme}
              calendarStyle={calendarStyle}
            />
          )}
          {!isPublic && sectionControl?.("WELCOME")}
        </section>
      )}

      <OrderedChapters order={blockOrder} prefix={chapterId}>
        {invitationChapters.props.children}
        {guestCanReply && rsvpSection}
      </OrderedChapters>
      {closing}
      {folk && (partnerOneName || partnerTwoName) && <footer className={folkStyle.farewell}>
        <p>{{RU:"С любовью", EN:"With love", ZH:"爱你们的"}[language]}</p>
        <div>{[partnerOneName,partnerTwoName].filter(Boolean).join(language === "RU" ? " да " : " & ")}</div>
      </footer>}
      {signature}
      </>}
    </article>
  );

  if (!rehearsalLanguage) return invitation;
  return (
    <div
      className={`public-invitation ${themeStyle.publicSurface} ${designTheme ? "has-dynamic-theme" : ""}`}
      style={getInvitationDesignStyle(designTheme, customFont, composer)}
      data-public-theme={currentTheme}
      data-invitation-ready="true"
    >
      {!guestCanReply && (
        <p data-rsvp-hidden="">
          {activePostWeddingMode
            ? "После свадьбы гости не видят анкету."
            : "Анкета сейчас скрыта в приглашении. Здесь её можно проверить."}
        </p>
      )}
      {invitation}
    </div>
  );
}

function InvitationMusic({ source, title, language }: {
  source: string;
  title: string;
  language: LanguageCode;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const labels = {
    RU: ["Включить музыку", "Поставить музыку на паузу", "Не удалось воспроизвести. Попробуйте ещё раз."],
    EN: ["Play music", "Pause music", "Could not play audio. Please try again."],
    ZH: ["播放音乐", "暂停音乐", "播放失败，请重试。"],
  }[language];

  async function togglePlayer() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setFailed(false);
    try {
      await audio.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }

  return (
    <div className={themeStyle.player} data-cover-audio="">
      <audio ref={audioRef} src={source} loop preload="none"
        onPlaying={() => { setIsPlaying(true); setFailed(false); }}
        onPause={() => setIsPlaying(false)}
        onError={() => { setFailed(true); setIsPlaying(false); }}
      />
      <button
        type="button"
        aria-label={isPlaying ? labels[1] : labels[0]}
        aria-pressed={isPlaying}
        title={title}
        onClick={() => void togglePlayer()}
      >
        {isPlaying ? <Pause size={17} /> : <Music2 size={17} />}
        {isPlaying ? <Volume2 size={13} /> : <span>{title}</span>}
      </button>
      {failed && <span role="alert">{labels[2]}</span>}
    </div>
  );
}

function LoveStoryGallery({ photos, villaLanguage }: { photos: string[]; villaLanguage?: LanguageCode }) {
  const carouselWords = villaLanguage ? {
    RU: ["Открыть фотографию", "Предыдущая фотография", "Следующая фотография", "Закрыть галерею", "Полноэкранная галерея"],
    EN: ["Open photograph", "Previous photograph", "Next photograph", "Close gallery", "Full-screen gallery"],
    ZH: ["打开照片", "上一张照片", "下一张照片", "关闭相册", "全屏相册"],
  }[villaLanguage] : null;
  const dialog = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const isVillaDialog = Boolean(villaLanguage && lightboxIndex !== null);
  useEffect(() => {
    if (!isVillaDialog || !dialog.current) return;
    const node = dialog.current;
    const opener = trigger.current;
    const focusables = () => [...node.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
    focusables()[0]?.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const all = focusables();
      const first = all.at(0), last = all.at(-1);
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !node.contains(active))) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && (active === last || !node.contains(active))) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [isVillaDialog]);
  const showPrevious = useCallback(() =>
    setLightboxIndex((index) =>
      index === null ? null : (index - 1 + photos.length) % photos.length,
    ), [photos.length]);
  const showNext = useCallback(() =>
    setLightboxIndex((index) =>
      index === null ? null : (index + 1) % photos.length,
    ), [photos.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxIndex(null);
      if (event.key === "ArrowLeft") showPrevious();
      if (event.key === "ArrowRight") showNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, showNext, showPrevious]);

  const scrollToPhoto = (index: number) => {
    const carousel = carouselRef.current;
    const slide = carousel?.children.item(index) as HTMLElement | null;

    if (!carousel || !slide) {
      return;
    }

    carousel.scrollTo({
      left: slide.offsetLeft,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  const updateActivePhoto = () => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const center = carousel.scrollLeft + carousel.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    Array.from(carousel.children).forEach((child, index) => {
      const slide = child as HTMLElement;
      const slideCenter = slide.offsetLeft + slide.clientWidth / 2;
      const distance = Math.abs(center - slideCenter);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    setActivePhoto(closestIndex);
  };

  return (
    <div className="love-story-carousel">
      {carouselWords ? <VillaAlbum photos={photos} labels={carouselWords} open={(index, button) => {
        trigger.current = button;
        setLightboxIndex(index);
      }}/> : <>
      <div
        className="love-story-track"
        ref={carouselRef}
        onScroll={updateActivePhoto}
      >
        {photos.map((photo, index) => (
          <figure key={`${photo.slice(-20)}-${index}`}>
            <button
              className="love-story-open"
              type="button"
              aria-label={carouselWords ? carouselWords[0] + " " + (index + 1) : `Открыть фотографию ${index + 1} на весь экран`}
              onClick={(event) => {
                event.stopPropagation();
                setLightboxIndex(index);
              }}
            >
              <Image
                src={photo}
                alt={`Love Story ${index + 1}`}
                width={560}
                height={700}
                unoptimized
              />
            </button>
          </figure>
        ))}
      </div>
      <div className="love-story-controls">
        <button
          type="button"
          aria-label={carouselWords?.[1] ?? "Предыдущая фотография"}
          disabled={activePhoto === 0}
          onClick={(event) => {
            event.stopPropagation();
            scrollToPhoto(Math.max(0, activePhoto - 1));
          }}
        >
          <ChevronLeft size={16} />
        </button>
        <span>
          {activePhoto + 1} / {photos.length}
        </span>
        <button
          type="button"
          aria-label={carouselWords?.[2] ?? "Следующая фотография"}
          disabled={activePhoto === photos.length - 1}
          onClick={(event) => {
            event.stopPropagation();
            scrollToPhoto(Math.min(photos.length - 1, activePhoto + 1));
          }}
        >
          <ChevronRight size={16} />
        </button>
      </div>
      </>}
      {lightboxIndex !== null &&
        createPortal(
          <div
            className={`love-story-lightbox ${villaLanguage ? villaStyle.lightbox : ""}`}
            ref={villaLanguage ? dialog : undefined}
            role="dialog"
            aria-modal="true"
            aria-label={carouselWords?.[4] ?? "Полноэкранная галерея Love Story"}
            onClick={() => setLightboxIndex(null)}
          >
            <button
              className="lightbox-close"
              type="button"
              aria-label={carouselWords?.[3] ?? "Закрыть галерею"}
              onClick={() => setLightboxIndex(null)}
            >
              <X size={22} />
            </button>
            {(!villaLanguage || photos.length > 1) && <button
              className="lightbox-previous"
              type="button"
              aria-label={carouselWords?.[1] ?? "Предыдущая фотография"}
              onClick={(event) => {
                event.stopPropagation();
                showPrevious();
              }}
            >
              <ChevronLeft size={26} />
            </button>}
            <div
              className="lightbox-stage"
              onClick={(event) => event.stopPropagation()}
              onTouchStart={(event) => {
                touchStartX.current = event.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(event) => {
                if (touchStartX.current === null) return;
                const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
                const delta = endX - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(delta) < 45) return;
                if (delta > 0) showPrevious();
                else showNext();
              }}
            >
              <Image
                key={`${lightboxIndex}-${photos[lightboxIndex]}`}
                src={photos[lightboxIndex]}
                alt={`Love Story ${lightboxIndex + 1}`}
                width={1600}
                height={1200}
                unoptimized
              />
              <span aria-live={villaLanguage ? "polite" : undefined}>{lightboxIndex + 1} / {photos.length}</span>
            </div>
            {(!villaLanguage || photos.length > 1) && <button
              className="lightbox-next"
              type="button"
              aria-label={carouselWords?.[2] ?? "Следующая фотография"}
              onClick={(event) => {
                event.stopPropagation();
                showNext();
              }}
            >
              <ChevronRight size={26} />
            </button>}
          </div>,
          document.body,
        )}
    </div>
  );
}

function Countdown({
  weddingDate,
  ceremonyTime,
  style,
  language,
  collection,
  villa = false,
}: {
  weddingDate: string;
  ceremonyTime: string;
  style: Exclude<CountdownStyleCode, "AUTO">;
  language: LanguageCode;
  collection: boolean;
  villa?: boolean;
}) {
  const target = useMemo(
    () => ceremonyStart(weddingDate, ceremonyTime),
    [ceremonyTime, weddingDate],
  );
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, target - Date.now()),
  );

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, target - Date.now()));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [target]);

  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining / 3_600_000) % 24);
  const minutes = Math.floor((remaining / 60_000) % 60);
  const seconds = Math.floor((remaining / 1000) % 60);

  if (villa) return <VillaCountdown values={[days, hours, minutes, seconds]} language={language}/>;
  return <CountdownArt style={style} values={[days, hours, minutes, seconds]} language={language} collection={collection} />;
}
