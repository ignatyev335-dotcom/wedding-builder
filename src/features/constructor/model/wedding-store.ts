"use client";

import { isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { designPreset, designOrder } from "@/invitations/presets";
import { create } from "zustand";
import { defaultThanks, type HeadingCode, contentBlockCodes, dressColorLimit, normalizeBlockOrder, galleryPositions, type GalleryFocus } from "@/entities/wedding/model";

import type {
  BuilderModule,
  EventIconCode,
  CalendarStyleCode,
  CoverFocus,
  CoverLayoutCode,
  CardStyleCode,
  ContentBlockCode,
  ExtraBlockCode,
  CountdownStyleCode,
  CrewTimingItem,
  CustomFontOption,
  DesignThemeOption,
  FontCode,
  FaqItem,
  GuestResponse,
  PackageCode,
  PhotoMaskCode,
  MediaAssetOption,
  PremiumFeatureCode,
  RsvpQuestionKey,
  TelegramProfile,
  ThemeCode,
  WeddingBuilderData,
  WishlistItem,
} from "@/entities/wedding/model";
import { defaultPlatformContent } from "@/features/constructor/lib/platform-content";
import { defaultPhotoComposer, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { defaultNoFlowersText, legacyNoFlowersText } from "@/entities/wedding/invitation-defaults";
import { retimeCeremony } from "@/features/constructor/lib/ceremony-time";

type WeddingStore = WeddingBuilderData & {
  initializedSiteId: string | null;
  ceremonyBeforeClear: string | null;
  initialize: (data: WeddingBuilderData) => void;
  setNames: (partnerOneName: string, partnerTwoName: string) => void;
  setWeddingDate: (weddingDate: string) => void;
  setCeremonyTime: (ceremonyTime: string) => void;
  setVenueName: (venueName: string) => void;
  setVenueAddress: (venueAddress: string, point?: { latitude: number; longitude: number }) => void;
  setMapCoordinates: (
    mapLatitude: number | null,
    mapLongitude: number | null,
  ) => void;
  setCurrentTheme: (theme: ThemeCode) => void;
  setDesignTheme: (theme: DesignThemeOption | null) => void;
  setDecorativeAsset: (asset: MediaAssetOption | null) => void;
  setFontCode: (fontCode: FontCode) => void;
  setCoverFont: (coverFont: FontCode | null) => void;
  setCoverLayout: (coverLayout: CoverLayoutCode) => void;
  setPhotoComposer: (photoComposer?: PhotoComposer) => void;
  setCoverFocusDesktop: (coverFocusDesktop: CoverFocus | null) => void;
  setCoverFocusMobile: (coverFocusMobile: CoverFocus | null) => void;
  setCalendarStyle: (calendarStyle: CalendarStyleCode) => void;
  setTimerStyle: (timerStyle: CountdownStyleCode) => void;
  setCustomFont: (customFont: CustomFontOption | null) => void;
  reorderBlocks: (active: ContentBlockCode, over: ContentBlockCode) => void;
  toggleModule: (module: BuilderModule) => void;
  toggleExtraBlock: (block: ExtraBlockCode) => void;
  setMusicTrack: (
    track: { id: string; fileUrl: string; title: string } | null,
  ) => void;
  setCustomMusic: (dataUrl: string | null, name: string | null) => void;
  setCountdownTitle: (countdownTitle: string) => void;
  setStoryText: (storyText: string) => void;
  setBlockHeading: (code: HeadingCode, value: string) => void;
  setCountdownStyle: (countdownStyle: CountdownStyleCode) => void;
  addTimelineEvent: () => void;
  setProgramEventTime: (id: string, value: string) => void;
  setEventIcon: (id: string, icon?: EventIconCode) => void;
  updateTimelineEvent: (
    id: string,
    field: "time" | "title",
    value: string,
  ) => void;
  removeTimelineEvent: (id: string) => void;
  setPaletteColor: (index: number, color: string) => void;
  setColorPalette: (colors: string[]) => void;
  addPaletteColor: () => void;
  removePaletteColor: (index: number) => void;
  togglePremiumFeature: (feature: PremiumFeatureCode) => void;
  setSelectedPackage: (selectedPackage: PackageCode) => void;
  setRemoveBranding: (removeBranding: boolean) => void;
  setTelegramProfile: (profile: TelegramProfile) => void;
  addGuest: (
    guest: Omit<
      GuestResponse,
      | "id"
      | "respondedAt"
      | "phone"
      | "magicToken"
      | "invitationUrl"
    >,
  ) => void;
  setGuests: (guests: GuestResponse[]) => void;
  prependGuest: (guest: GuestResponse) => void;
  updateGuest: (guest: GuestResponse) => void;
  setCoverPhoto: (coverPhoto: string | null) => void;
  setVenuePhoto: (venuePhoto: string | null) => void;
  setHeroImageDesktop: (image: string | null) => void;
  setHeroImageMobile: (image: string | null) => void;
  addGalleryPhotos: (photos: string[]) => void;
  setGalleryFocus: (index: number, position: GalleryFocus) => void;
  removeGalleryPhoto: (index: number) => void;
  reorderGalleryPhotos: (activeIndex: number, overIndex: number) => void;
  addDressMoodboardPhotos: (photos: string[]) => void;
  removeDressMoodboardPhoto: (index: number) => void;
  addFaqItem: (examples?: readonly Omit<FaqItem, "id">[]) => void;
  updateFaqItem: (
    id: string,
    field: keyof Pick<FaqItem, "question" | "answer">,
    value: string,
  ) => void;
  removeFaqItem: (id: string) => void;
  setGiftPaymentLink: (value: string) => void;
  setGiftQrCode: (value: string | null) => void;
  setCoordinatorField: (
    field:
      | "coordinatorName"
      | "coordinatorRole"
      | "coordinatorPhoto"
      | "coordinatorTelegram"
      | "coordinatorWhatsapp"
      | "coordinatorPhone"
      | "coordinatorMapLink",
    value: string | null,
  ) => void;
  setPhotoMask: (value: PhotoMaskCode) => void;
  setCardStyle: (value: CardStyleCode) => void;
  setPrivateSite: (value: boolean) => void;
  setPinCode: (value: string) => void;
  addCrewTiming: () => void;
  updateCrewTiming: (
    id: string,
    field: keyof Pick<
      CrewTimingItem,
      "time" | "description" | "contactPerson"
    >,
    value: string,
  ) => void;
  removeCrewTiming: (id: string) => void;
  setInvitationText: (invitationText: string) => void;
  setWishlistText: (wishlistText: string) => void;
  setNoFlowersEnabled: (noFlowersEnabled: boolean) => void;
  setNoFlowersText: (noFlowersText: string) => void;
  setTransferDescription: (transferDescription: string) => void;
  setTransferTime: (transferTime: string) => void;
  setTransferMeetingPoint: (transferMeetingPoint: string) => void;
  addWishlistItem: () => void;
  updateWishlistItem: (
    id: string,
    field: keyof Pick<WishlistItem, "title" | "url" | "type">,
    value: string,
  ) => void;
  removeWishlistItem: (id: string) => void;
  setPostWeddingAutoEnabled: (postWeddingAutoEnabled: boolean) => void;
  setPostWeddingHeroImage: (postWeddingHeroImage: string | null) => void;
  setPostWeddingPhotoUrl: (postWeddingPhotoUrl: string) => void;
  setPostWeddingThankYouText: (value: string) => void;
  setRsvpQuestionSetting: (key: RsvpQuestionKey, value: boolean) => void;
  setCustomQuestions: (questions: WeddingBuilderData["customQuestions"]) => void;
};

const defaultVisibility: Record<BuilderModule, boolean> = {
  RSVP: true,
  DRESS_CODE: true,
  TIMELINE: true,
  TRANSFER: false,
  MAP: true,
  COUNTDOWN: true,
};

const initialState: WeddingBuilderData = {
  isPremium: false,
  removeBranding: false,
  partnerOneName: "Анна",
  partnerTwoName: "Антон",
  weddingDate: "2026-09-12",
  ceremonyTime: "17:00",
  venueName: "Усадьба «Лесная»",
  venueAddress: "Московская область",
  mapLatitude: null,
  mapLongitude: null,
  currentTheme: "MINIMAL",
  designTheme: null,
  decorativeAsset: null,
  platformContent: defaultPlatformContent,
  fontCode: "PLAYFAIR",
  customFont: null,
  blockOrder: [...contentBlockCodes],
  moduleVisibility: defaultVisibility,
  hiddenBlocks: [],
  musicTrack: null,
  musicTrackUrl: null,
  musicTrackTitle: null,
  customMusicDataUrl: null,
  customMusicName: null,
  countdownTitle: "До свадьбы осталось",
  countdownStyle: "MINIMAL",
  timelineEvents: [
    { id: "arrival", time: "17:00", title: "Сбор гостей" },
    { id: "ceremony", time: "17:30", title: "Церемония" },
    { id: "dinner", time: "18:00", title: "Ужин и танцы" },
  ],
  colorPalette: ["#E9E1D4", "#CDBBA7", "#9D8F7D", "#62675C", "#F7F3EA"],
  premiumFeatures: {
    PREMIUM_STYLE: false,
    RSVP_AUTOMATION: false,
    PERSONALIZATION: false,
    PREMIUM_MEDIA: false,
  },
  selectedPackage: "BASIC",
  telegramProfile: null,
  guests: [],
  heroImageDesktop: null,
  heroImageMobile: null,
  coverPhoto: null,
  venuePhoto: null,
  galleryPhotos: [],
  dressMoodboard: [],
  faqItems: [],
  giftPaymentLink: "",
  giftQrCode: null,
  coordinatorName: "",
  coordinatorRole: "Координатор свадьбы",
  coordinatorPhoto: null,
  coordinatorTelegram: "",
  coordinatorWhatsapp: "",
  coordinatorPhone: "",
  coordinatorMapLink: "",
  photoMask: "RECTANGLE",
  cardStyle: "PLAIN",
  pinCode: "",
  isPrivate: false,
  language: "RU",
  crewTimings: [],
  invitationText: "",
  wishlistText: "Лучший подарок для нас — вклад в нашу семейную мечту.",
  wishlistItems: [],
  noFlowersEnabled: false,
  noFlowersText: defaultNoFlowersText,
  transferDescription: "",
  transferTime: "",
  transferMeetingPoint: "",
  postWeddingMode: false,
  postWeddingAutoEnabled: false,
  postWeddingHeroImage: null,
  postWeddingPhotoUrl: "",
  postWeddingThankYouText:
    defaultThanks,
  rsvpQuestionSettings: {
    plusOne: true,
    food: true,
    alcohol: true,
    transport: true,
    music: true,
  },
  customQuestions: [],
};

// Retire the old shared cache: it mixed projects and included private guest data.
// Persistent writes now originate exclusively in a mounted owner editor.
if (typeof window !== "undefined") {
  try {
    window.localStorage.removeItem("wedding-builder-constructor");
  } catch {
    // Storage can be disabled. Editing and server saves still work.
  }
}

function soundtrackChoice(state: WeddingBuilderData, selected: boolean) {
  return isUniversalDesign(state.currentTheme, state.designPolicy)
    ? { photoComposer: { ...(state.photoComposer ?? defaultPhotoComposer), soundtrack: selected } }
    : {};
}

export const useWeddingStore = create<WeddingStore>()((set) => ({
  ...initialState,
  initializedSiteId: null,
  ceremonyBeforeClear: null,
  initialize: (data) => {
    const siteKey = data.siteId ?? "quiz-draft";

    set({
      siteId: undefined,
      slug: undefined,
      status: undefined,
      draftVersion: undefined,
      designPolicy: undefined,
      russianEdition: undefined,
      minimalEdition: undefined,
      hiddenBlocks: [],
      blockHeadings: undefined,
      storyText: "",
      templateLayout: undefined, templateLayouts: undefined,
      stripPhotos: undefined,
      galleryFocus: undefined,
      coverFont: null,
      coverLayout: undefined,
      photoComposer: undefined,
      casketCrop: undefined,
      casketMobileCrop: undefined,
      coverFocusDesktop: null,
      coverFocusMobile: null,
      venuePhoto: null,
      calendarStyle: "AUTO",
      timerStyle: undefined,
      ...data,
      language: "RU",
      blockOrder: normalizeBlockOrder(data.blockOrder),
      initializedSiteId: siteKey,
      ceremonyBeforeClear: null,
    });
  },
  setNames: (partnerOneName, partnerTwoName) =>
    set({ partnerOneName, partnerTwoName }),
  setWeddingDate: (weddingDate) => set({ weddingDate }),
  // A native time input can briefly emit "" between two valid values.
  // Retain the old comparison value without changing a manually timed event.
  setCeremonyTime: (ceremonyTime) => set((state) => {
    const previous = state.ceremonyTime || state.ceremonyBeforeClear || "";
    return {
      ceremonyTime,
      ceremonyBeforeClear: ceremonyTime ? null : previous,
      timelineEvents: retimeCeremony(state.timelineEvents, previous, ceremonyTime),
    };
  }),
  setVenueName: (venueName) => set({ venueName }),
  // The guest map prefers coordinates to the address. Replace both atomically.
  setVenueAddress: (venueAddress, point) => set({
    venueAddress,
    mapLatitude: point?.latitude ?? null,
    mapLongitude: point?.longitude ?? null,
  }),
  setMapCoordinates: (mapLatitude, mapLongitude) =>
    set({ mapLatitude, mapLongitude }),
  // An explicitly chosen palette is independent of the invitation layout.
  setCurrentTheme: (currentTheme) => set({ currentTheme }),
  setDesignTheme: (designTheme) => set({ designTheme }),
  setDecorativeAsset: (decorativeAsset) => set({ decorativeAsset }),
  setFontCode: (fontCode) => set({ fontCode }),
  setCoverFont: (coverFont) => set({ coverFont }),
  setCoverLayout: (coverLayout) => set({ coverLayout }),
  setPhotoComposer: (photoComposer) => set({ photoComposer }),
  setCoverFocusDesktop: (coverFocusDesktop) => set({ coverFocusDesktop }),
  setCoverFocusMobile: (coverFocusMobile) => set({ coverFocusMobile }),
  setCalendarStyle: (calendarStyle) => set({ calendarStyle }),
  setTimerStyle: (timerStyle) => set({ timerStyle }),
  setCustomFont: (customFont) => set({ customFont }),
  reorderBlocks: (active, over) =>
    set((state) => {
      const pinned = designPreset(state.currentTheme === "EDITORIAL" ? state.photoComposer?.edition : undefined).pinned;
      if (pinned.includes(active) || pinned.includes(over)) return state;
      const order = designOrder(state);
      const from = order.indexOf(active);
      const to = order.indexOf(over);

      if (from < 0 || to < 0 || from === to) {
        return state;
      }

      const blockOrder = [...order];
      const [moved] = blockOrder.splice(from, 1);
      blockOrder.splice(to, 0, moved);
      return { blockOrder };
    }),
  toggleModule: (module) =>
    set((state) => ({
      moduleVisibility: {
        ...state.moduleVisibility,
        [module]: !state.moduleVisibility[module],
      },
    })),
  toggleExtraBlock: (block) =>
    set(({ hiddenBlocks = [] }) => ({
      hiddenBlocks: hiddenBlocks.includes(block)
        ? hiddenBlocks.filter((item) => item !== block)
        : [...hiddenBlocks, block],
    })),
  setMusicTrack: (track) =>
    set(state => ({
      ...soundtrackChoice(state, Boolean(track)),
      musicTrack: track?.id ?? null,
      musicTrackUrl: track?.fileUrl ?? null,
      musicTrackTitle: track?.title ?? null,
      customMusicDataUrl: null,
      customMusicName: null,
    })),
  setCustomMusic: (customMusicDataUrl, customMusicName) =>
    set(state => ({
      ...soundtrackChoice(state, Boolean(customMusicDataUrl)),
      customMusicDataUrl,
      customMusicName,
      musicTrack: null,
      musicTrackUrl: null,
      musicTrackTitle: null,
    })),
  setCountdownTitle: (countdownTitle) => set({ countdownTitle }),
  setStoryText: (storyText) => set({ storyText }),
  setBlockHeading: (code, value) => set(state => {
    const blockHeadings = { ...state.blockHeadings };
    if (value) blockHeadings[code] = value;
    else delete blockHeadings[code];
    return { blockHeadings };
  }),
  setCountdownStyle: (countdownStyle) => set({ countdownStyle }),
  addTimelineEvent: () =>
    set((state) => ({
      timelineEvents: [
        ...state.timelineEvents,
        {
          id: crypto.randomUUID(),
          time: "19:00",
          title: "Новое событие",
        },
      ],
    })),
  setProgramEventTime: (id, value) =>
    set((state) => {
      if (!state.timelineEvents.some(event => event.id === id)) return state;
      const isCeremony = id === "ceremony" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
      return {
        ...(isCeremony && { ceremonyTime: value, ceremonyBeforeClear: null }),
        timelineEvents: state.timelineEvents.map(event => event.id === id ? { ...event, time: value } : event),
      };
    }),
  setEventIcon: (id, icon) => set(state => ({
    timelineEvents: state.timelineEvents.map(event => event.id === id ? { ...event, icon } : event),
  })),
  updateTimelineEvent: (id, field, value) =>
    set((state) => ({
      timelineEvents: state.timelineEvents.map((event) =>
        event.id === id ? { ...event, [field]: value } : event,
      ),
    })),
  removeTimelineEvent: (id) =>
    set((state) => ({
      timelineEvents: state.timelineEvents.filter((event) => event.id !== id),
    })),
  setPaletteColor: (index, color) =>
    set((state) => ({
      colorPalette: state.colorPalette.map((currentColor, currentIndex) =>
        currentIndex === index ? color : currentColor,
      ),
    })),
  setColorPalette: (colorPalette) =>
    set({ colorPalette: colorPalette.slice(0, dressColorLimit) }),
  addPaletteColor: () =>
    set((state) => ({
      colorPalette:
        state.colorPalette.length >= dressColorLimit
          ? state.colorPalette
          : [...state.colorPalette, "#D8C9B8"],
    })),
  removePaletteColor: (index) =>
    set((state) => ({
      colorPalette:
        state.colorPalette.length <= 3
          ? state.colorPalette
          : state.colorPalette.filter(
              (_, currentIndex) => currentIndex !== index,
            ),
    })),
  togglePremiumFeature: (feature) =>
    set((state) => ({
      premiumFeatures: {
        ...state.premiumFeatures,
        [feature]: !state.premiumFeatures[feature],
      },
    })),
  setSelectedPackage: (selectedPackage) => set({ selectedPackage }),
  setRemoveBranding: (removeBranding) => set({ removeBranding }),
  setTelegramProfile: (telegramProfile) => set({ telegramProfile }),
  addGuest: (guest) =>
    set((state) => ({
      guests: [
        {
          ...guest,
          id: crypto.randomUUID(),
          phone: "",
          magicToken: null,
          invitationUrl: null,
          respondedAt: new Date().toISOString(),
        },
        ...state.guests,
      ],
    })),
  setGuests: (guests) => set({ guests }),
  prependGuest: (guest) =>
    set((state) => ({
      guests: [guest, ...state.guests.filter((item) => item.id !== guest.id)],
    })),
  updateGuest: (guest) =>
    set((state) => ({
      guests: state.guests.map((item) => (item.id === guest.id ? guest : item)),
    })),
  setCoverPhoto: (coverPhoto) => set({ coverPhoto }),
  setVenuePhoto: (venuePhoto) => set({ venuePhoto }),
  setHeroImageDesktop: (heroImageDesktop) => set({ heroImageDesktop }),
  setHeroImageMobile: (heroImageMobile) => set({ heroImageMobile }),
  addGalleryPhotos: (photos) =>
    set((state) => {
      const galleryPhotos = [...state.galleryPhotos, ...photos].slice(0, 30);
      return { galleryPhotos, galleryFocus: galleryPositions(galleryPhotos, state.galleryFocus) };
    }),
  setGalleryFocus: (index, position) => set(state => {
    if (!state.galleryPhotos[index]) return state;
    const galleryFocus = galleryPositions(state.galleryPhotos, state.galleryFocus);
    galleryFocus[index] = position;
    return { galleryFocus };
  }),
  removeGalleryPhoto: (index) =>
    set((state) => ({
      galleryFocus: state.galleryFocus?.filter((_, i) => i !== index),
      galleryPhotos: state.galleryPhotos.filter(
        (_, currentIndex) => currentIndex !== index,
      ),
    })),
  reorderGalleryPhotos: (activeIndex, overIndex) =>
    set((state) => {
      if (
        activeIndex === overIndex ||
        activeIndex < 0 ||
        overIndex < 0 ||
        activeIndex >= state.galleryPhotos.length ||
        overIndex >= state.galleryPhotos.length
      ) {
        return state;
      }

      const galleryPhotos = [...state.galleryPhotos];
      const [movedPhoto] = galleryPhotos.splice(activeIndex, 1);
      galleryPhotos.splice(overIndex, 0, movedPhoto);
      const galleryFocus = galleryPositions(state.galleryPhotos, state.galleryFocus);
      const [movedFocus] = galleryFocus.splice(activeIndex, 1);
      galleryFocus.splice(overIndex, 0, movedFocus);
      return { galleryPhotos, galleryFocus };
    }),
  addDressMoodboardPhotos: (photos) =>
    set((state) => ({
      dressMoodboard: [...state.dressMoodboard, ...photos].slice(0, 4),
    })),
  removeDressMoodboardPhoto: (index) =>
    set((state) => ({
      dressMoodboard: state.dressMoodboard.filter(
        (_, currentIndex) => currentIndex !== index,
      ),
    })),
  addFaqItem: (items = [{question:"", answer:""}]) =>
    set((state) => ({
      faqItems: [
        ...state.faqItems,
        ...items.slice(0, 12 - state.faqItems.length).map(item => ({ ...item, id:crypto.randomUUID() })),
      ],
    })),
  updateFaqItem: (id, field, value) =>
    set((state) => ({
      faqItems: state.faqItems.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    })),
  removeFaqItem: (id) =>
    set((state) => ({
      faqItems: state.faqItems.filter((item) => item.id !== id),
    })),
  setGiftPaymentLink: (giftPaymentLink) => set({ giftPaymentLink }),
  setGiftQrCode: (giftQrCode) => set({ giftQrCode }),
  setCoordinatorField: (field, value) =>
    set({ [field]: value } as Partial<WeddingBuilderData>),
  setPhotoMask: (photoMask) => set({ photoMask }),
  setCardStyle: (cardStyle) => set({ cardStyle }),
  setPrivateSite: (isPrivate) =>
    set((state) => ({
      isPrivate,
      pinCode: isPrivate ? state.pinCode : "",
    })),
  setPinCode: (pinCode) => set({ pinCode }),
  addCrewTiming: () =>
    set((state) => ({
      crewTimings: [
        ...state.crewTimings,
        {
          id: crypto.randomUUID(),
          time: "12:00",
          description: "Новая задача",
          contactPerson: "Координатор",
        },
      ],
    })),
  updateCrewTiming: (id, field, value) =>
    set((state) => ({
      crewTimings: state.crewTimings.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    })),
  removeCrewTiming: (id) =>
    set((state) => ({
      crewTimings: state.crewTimings.filter((item) => item.id !== id),
    })),
  setInvitationText: (invitationText) => set({ invitationText }),
  setWishlistText: (wishlistText) => set({ wishlistText }),
  setNoFlowersEnabled: (noFlowersEnabled) => set((state) => ({
    noFlowersEnabled,
    noFlowersText: noFlowersEnabled && !state.noFlowersEnabled && state.noFlowersText === legacyNoFlowersText
      ? defaultNoFlowersText : state.noFlowersText,
  })),
  setNoFlowersText: (noFlowersText) => set({ noFlowersText }),
  setTransferDescription: (transferDescription) =>
    set({ transferDescription }),
  setTransferTime: (transferTime) => set({ transferTime }),
  setTransferMeetingPoint: (transferMeetingPoint) =>
    set({ transferMeetingPoint }),
  addWishlistItem: () =>
    set((state) => ({
      wishlistItems:
        state.wishlistItems.length >= 8
          ? state.wishlistItems
          : [
              ...state.wishlistItems,
              {
                id: crypto.randomUUID(),
                title: "Подарок",
                url: "",
                type: "ITEM",
              },
            ],
    })),
  updateWishlistItem: (id, field, value) =>
    set((state) => ({
      wishlistItems: state.wishlistItems.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    })),
  removeWishlistItem: (id) =>
    set((state) => ({
      wishlistItems: state.wishlistItems.filter((item) => item.id !== id),
    })),
  setPostWeddingAutoEnabled: (postWeddingAutoEnabled) =>
    set({ postWeddingAutoEnabled }),
  setPostWeddingHeroImage: (postWeddingHeroImage) =>
    set({ postWeddingHeroImage }),
  setPostWeddingPhotoUrl: (postWeddingPhotoUrl) =>
    set({ postWeddingPhotoUrl }),
  setPostWeddingThankYouText: (postWeddingThankYouText) =>
    set({ postWeddingThankYouText }),
  setRsvpQuestionSetting: (key, value) =>
    set((state) => ({
      rsvpQuestionSettings: {
        ...state.rsvpQuestionSettings,
        [key]: value,
      },
    })),
  setCustomQuestions: (customQuestions) => set({ customQuestions }),
}));
