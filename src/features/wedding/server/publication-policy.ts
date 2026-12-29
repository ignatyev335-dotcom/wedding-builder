import { answered, guestVenue, guestWishes, hasTransfer } from "@/entities/wedding/guest-sections";
import type {
  CrewTimingItem,
  LanguageCode,
  WeddingBuilderData,
} from "@/entities/wedding/model";
import { designPreset, separateCalendar, studioDefaults, vowOpensWithStory } from "@/invitations/presets";
import { cleanHeadings, galleryPositions, normalizeBlockOrder, storyLimit, type HeadingCode, tieredDesignPolicy } from "@/entities/wedding/model";
import { coordinatorNumber, coordinatorTextLimit } from "@/entities/wedding/coordinator";
import { guestRsvpSettings, visibleRsvpQuestions } from "@/entities/wedding/questionnaire";
import { isCoverPhoto, isFooterPhoto, isVillaSamplePhoto } from "@/features/constructor/lib/cover-photo";
import { effectiveDesign } from "@/features/constructor/lib/design-editions";
import { photoComposerSchema } from "@/features/constructor/lib/photo-composer";

export function publicationMode(status: string, preview: boolean, editor: boolean) {
  if (preview) return editor ? "preview" : "deny";
  return status === "PUBLISHED" ? "live" : "deny";
}

export function guestLanguage(value: string | null | undefined, fallback: LanguageCode) {
  return value === "RU" || value === "EN" || value === "ZH" ? value : fallback;
}

type InvitationSource = Omit<WeddingBuilderData,
  "siteId" | "guests" | "crewTimings" | "pinCode" | "telegramProfile" |
  "selectedPackage" | "premiumFeatures" | "isPremium" | "isPrivate" |
  "coordinatorTelegram" | "coordinatorWhatsapp" | "coordinatorMapLink"
>;

// Do not spread an editor DTO into server-rendered guest props. Selecting the fields
// here also prevents new private/editor-only fields from leaking into old snapshots.
export function guestView(input: InvitationSource): WeddingBuilderData {
  // Keep inactive style choices and private uploads in the owner's draft only.
  const data = effectiveDesign(input);
  const isVilla = data.currentTheme === "VILLA_TOSCANA";
  const isVillaMedia = (value: unknown): value is string =>
    typeof value === "string" && Boolean(value.trim()) && !isVillaSamplePhoto(value) &&
    !/\/vowly\/villa\/(portrait|courtyard|narrative\/arch(-mobile)?)\.webp(?:[?#]|$)/i.test(value);
  const media = (value: string | null | undefined) => !isVilla || isVillaMedia(value) ? value : null;
  const photos = (values: string[]) => !isVilla ? values : Array.isArray(values) ? values.filter(isVillaMedia) : [];
  const venuePhoto = media(data.venuePhoto);
  const defaults = studioDefaults(data);
  const hidden = new Set(defaults.hiddenBlocks ?? data.hiddenBlocks ?? []);
  const current = separateCalendar(data);
  const venue = guestVenue(data);
  const flags = current ? { ...data.moduleVisibility,
    MAP: data.moduleVisibility.MAP && venue.visible,
    TRANSFER: data.moduleVisibility.TRANSFER && hasTransfer(data),
  } : data.moduleVisibility;
  const faq = current ? data.faqItems?.filter(answered) ?? [] : data.faqItems;
  const platform = data.platformContent;
  const map = flags.MAP && platform.mapEnabled;
  const wishes = guestWishes(data);
  const gifts = !hidden.has("WISHLIST") && (!current || wishes.visible);
  const contact = !hidden.has("COORDINATOR") && typeof data.coordinatorName === "string" && data.coordinatorName.trim();
  const after = data.postWeddingAutoEnabled;
  // Titles belong to the same visibility boundary as their chapter's content.
  const headings = cleanHeadings(data.blockHeadings);
  const story = data.currentTheme === "EDITORIAL" && !hidden.has("GALLERY") && typeof data.storyText === "string"
    ? data.storyText.slice(0, storyLimit).trim() : "";
  const showTitle: Record<HeadingCode, boolean> = {
    WELCOME: platform.greetingEnabled && !hidden.has("WELCOME"),
    GALLERY: !hidden.has("GALLERY") && !!(data.galleryPhotos?.length || story),
    TIMELINE: flags.TIMELINE && platform.timelineEnabled && !!data.timelineEvents?.some(event => event.title.trim()),
    MAP: map, TRANSFER: flags.TRANSFER,
    DRESS_CODE: flags.DRESS_CODE && platform.dressCodeEnabled,
    WISHLIST: gifts && !!(data.wishlistText || data.wishlistItems?.length || (data.noFlowersEnabled && data.noFlowersText)),
    COORDINATOR: !!contact,
    FAQ: !hidden.has("FAQ") && !!faq?.some(item => item.question.trim() || item.answer.trim()),
    RSVP: flags.RSVP && platform.rsvpEnabled,
    POST_WEDDING: !!after,
    FOOTER: !hidden.has("FOOTER") && data.currentTheme === "EDITORIAL" && !!data.photoComposer?.edition,
  };
  for (const key of Object.keys(headings) as HeadingCode[]) if (!showTitle[key]) delete headings[key];
  // Snapshots can predate validation. Never publish an unused draft caption
  // when a couple has hidden the text or switched to a different design.
  const composer = data.currentTheme === "EDITORIAL" && data.photoComposer
    ? photoComposerSchema.safeParse(data.photoComposer).data : undefined;
  // safeParse returns a clone: a hidden headline stays in the owner's draft only.
  const coverLimit = designPreset(composer?.edition).coverLimit;
  const stripPhotos = coverLimit > 1 ? photos(data.stripPhotos ?? []).slice(0, coverLimit - 1) : undefined;
  if (composer && !stripPhotos) delete composer.stripCrops;
  if (composer && (composer.edition !== "VOW" || !data.heroImageDesktop && !data.coverPhoto && !data.heroImageMobile ||
      stripPhotos?.filter(Boolean).length !== 2)) delete composer.vowLines;
  const storyIntro = vowOpensWithStory({ ...data, photoComposer: composer, storyText: story });
  if (composer && !storyIntro) delete composer.vowStoryIntro;
  if (composer && composer.edition !== "FLASH") delete composer.flashEdition;
  if (composer && composer.edition !== "SEA") delete composer.seaEdition;
  if (composer && !["FLASH","PARTY","OPERA"].includes(composer.edition ?? "")) delete composer.colorPhotos;
  if (composer && composer.textMode !== "DETAILS") delete composer.kicker;
  // The straight divider is the historic default; choosing it explicitly
  // with no other edits should not imply a different guest page.
  if (composer && (data.designPolicy !== tieredDesignPolicy || composer.chapterFinish === "LINE")) {
    delete composer.chapterFinish;
  }
  return {
    slug: data.slug,
    // These are inert values required by the shared renderer. No membership,
    // credential, raw site identifier or team data is included in guest props.
    siteId: undefined, guests: [], crewTimings: [], pinCode: "", telegramProfile: null,
    isPremium: false, isPrivate: false, selectedPackage: "BASIC",
    premiumFeatures: {
      PREMIUM_STYLE: false, RSVP_AUTOMATION: false,
      PERSONALIZATION: false, PREMIUM_MEDIA: false,
    },
    removeBranding: data.removeBranding,
    partnerOneName: data.partnerOneName,
    partnerTwoName: data.partnerTwoName,
    weddingDate: data.weddingDate,
    ceremonyTime: data.ceremonyTime,
    venueName: map ? (current ? venue.name : data.venueName) : "",
    venueAddress: map ? (current ? venue.address : data.venueAddress) : "",
    ...(map && isCoverPhoto(venuePhoto) && { venuePhoto }),
    ...(showTitle.FOOTER && (composer?.edition === "FLASH" || composer?.seaEdition === "PIER") && isFooterPhoto(data.footerPhoto)
      && { footerPhoto: data.footerPhoto }),
    mapLatitude: map ? data.mapLatitude : null,
    mapLongitude: map ? data.mapLongitude : null,
    currentTheme: data.currentTheme,
    ...(data.designPolicy === tieredDesignPolicy && { designPolicy: data.designPolicy }),
    designTheme: data.designTheme,
    decorativeAsset: data.decorativeAsset,
    platformContent: platform,
    fontCode: data.fontCode,
    coverFont: data.coverFont,
    coverLayout: data.coverLayout,
    photoComposer: composer && {
      ...composer,
      customText: composer.textMode === "CUSTOM" ? composer.customText : "",
    },
    ...(data.currentTheme === "FIREBIRD" && {
      ...(data.russianEdition && { russianEdition: data.russianEdition }),
      casketCrop: data.casketCrop, casketMobileCrop: data.casketMobileCrop,
    }),
    ...(data.currentTheme === "WHISPER" && data.minimalEdition === "ALBUM" && { minimalEdition: data.minimalEdition }),
    coverFocusDesktop: data.coverFocusDesktop,
    coverFocusMobile: data.coverFocusMobile,
    calendarStyle: data.calendarStyle,
    timerStyle: data.timerStyle,
    customFont: data.customFont,
    blockOrder: defaults.blockOrder ?? normalizeBlockOrder(data.blockOrder),
    ...(Object.keys(headings).length && { blockHeadings: headings }),
    hiddenBlocks: [...hidden],
    moduleVisibility: flags,
    musicTrack: data.musicTrack,
    musicTrackUrl: data.musicTrackUrl,
    musicTrackTitle: data.musicTrackTitle,
    customMusicDataUrl: data.customMusicDataUrl,
    customMusicName: data.customMusicName,
    countdownTitle: flags.COUNTDOWN ? defaults.countdownTitle ?? data.countdownTitle : "",
    countdownStyle: data.countdownStyle,
    timelineEvents: flags.TIMELINE && platform.timelineEnabled ? data.timelineEvents : [],
    colorPalette: data.colorPalette,
    heroImageDesktop: media(data.heroImageDesktop) ?? null,
    heroImageMobile: media(data.heroImageMobile) ?? null,
    coverPhoto: media(data.coverPhoto) ?? null,
    ...(composer?.edition && data.templateLayouts?.[composer.edition] && {
      templateLayouts:{[composer.edition]:data.templateLayouts[composer.edition]},
    }),
    ...(composer?.edition === "KADR" && { templateLayout: data.templateLayout }),
    ...(stripPhotos && { stripPhotos }),
    galleryPhotos: hidden.has("GALLERY") ? [] : photos(data.galleryPhotos),
    ...(data.currentTheme === "EDITORIAL" && !hidden.has("GALLERY") && data.galleryPhotos?.length && data.galleryFocus &&
      { galleryFocus: galleryPositions(data.galleryPhotos, data.galleryFocus) }),
    ...(story && { storyText: story }),
    dressMoodboard: flags.DRESS_CODE && platform.dressCodeEnabled ? photos(data.dressMoodboard) : [],
    faqItems: hidden.has("FAQ") ? [] : faq,
    giftPaymentLink: gifts ? data.giftPaymentLink : "",
    giftQrCode: gifts ? data.giftQrCode : null,
    coordinatorName: contact ? data.coordinatorName : "",
    coordinatorRole: contact ? data.coordinatorRole : "",
    coordinatorText: contact && typeof data.coordinatorText === "string" ? data.coordinatorText.slice(0, coordinatorTextLimit).trim() : "",
    coordinatorPhoto: contact ? media(data.coordinatorPhoto) ?? null : null,
    coordinatorPhone: contact ? coordinatorNumber(data.coordinatorPhone) : "",
    // Legacy links remain in drafts only, including for previously published snapshots.
    coordinatorTelegram: "", coordinatorWhatsapp: "", coordinatorMapLink: "",
    photoMask: data.photoMask,
    cardStyle: data.cardStyle,
    language: data.language,
    // Keep an inactive alternative in the owner's draft only.
    invitationText: showTitle.WELCOME && !storyIntro ? data.invitationText : "",
    wishlistText: gifts ? data.wishlistText : "",
    wishlistItems: gifts ? (current ? wishes.items : data.wishlistItems) : [],
    noFlowersEnabled: gifts && data.noFlowersEnabled,
    noFlowersText: gifts && data.noFlowersEnabled ? data.noFlowersText : "",
    transferDescription: flags.TRANSFER ? data.transferDescription : "",
    transferTime: flags.TRANSFER ? data.transferTime : "",
    transferMeetingPoint: flags.TRANSFER ? data.transferMeetingPoint : "",
    postWeddingMode: false,
    postWeddingAutoEnabled: after,
    postWeddingHeroImage: after ? media(data.postWeddingHeroImage) ?? null : null,
    postWeddingPhotoUrl: after ? data.postWeddingPhotoUrl : "",
    postWeddingThankYouText: after ? data.postWeddingThankYouText : "",
    rsvpQuestionSettings: data.rsvpQuestionSettings
      ? guestRsvpSettings(data.rsvpQuestionSettings, flags.RSVP && platform.rsvpEnabled)
      : data.rsvpQuestionSettings,
    customQuestions: flags.RSVP && platform.rsvpEnabled ? visibleRsvpQuestions(data.customQuestions ?? []) : [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// A missing snapshot identifies legacy rows. A malformed or newer snapshot must
// never silently fall through to the (potentially private) current draft.
export function publishedView(value: unknown): WeddingBuilderData | null {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.invitation)) return null;
  const doc = value.invitation;
  if (!isRecord(doc.moduleVisibility) || !isRecord(doc.platformContent) ||
      typeof doc.slug !== "string" || typeof doc.partnerOneName !== "string" ||
      typeof doc.partnerTwoName !== "string" || typeof doc.weddingDate !== "string" ||
      typeof doc.currentTheme !== "string" || !Array.isArray(doc.timelineEvents) ||
      !Array.isArray(doc.galleryPhotos) || !Array.isArray(doc.hiddenBlocks)) return null;
  return guestView(doc as InvitationSource);
}

export function crewView(value: unknown): CrewTimingItem[] {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.crew)) return [];
  return value.crew.filter((item): item is CrewTimingItem =>
    isRecord(item) && typeof item.id === "string" && typeof item.time === "string" &&
    typeof item.description === "string" && typeof item.contactPerson === "string",
  );
}

// Hiding the public map should not remove the team's logistical information.
export function teamVenue(value: unknown) {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.teamVenue)) return {};
  const { name, address } = value.teamVenue;
  return typeof name === "string" && typeof address === "string"
    ? { venueName: name, venueAddress: address } : {};
}
