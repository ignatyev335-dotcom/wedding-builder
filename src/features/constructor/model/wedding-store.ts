"use client";

import { isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { designPreset, designOrder } from "@/invitations/presets";
import { create } from "zustand";
import { type HeadingCode, dressColorLimit, normalizeBlockOrder } from "@/entities/wedding/model";

import type {
  BuilderModule,
  CalendarStyleCode,
  CoverFocus,
  CoverLayoutCode,
  CardStyleCode,
  ContentBlockCode,
  ExtraBlockCode,
  CountdownStyleCode,
  CustomFontOption,
  DesignThemeOption,
  FontCode,
  FaqItem,
  GuestResponse,
  PhotoMaskCode,
  RsvpQuestionKey,
  TelegramProfile,
  ThemeCode,
  WeddingBuilderData,
  WishlistItem,
} from "@/entities/wedding/model";
import { defaultPhotoComposer, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { defaultNoFlowersText, legacyNoFlowersText } from "@/entities/wedding/invitation-defaults";
import { initialState } from "@/features/constructor/model/initial-wedding";
import { galleryActions, type GalleryActions } from "@/features/constructor/model/gallery-actions";
import { scheduleActions, type ScheduleActions } from "@/features/constructor/model/schedule-actions";

type WeddingStore = WeddingBuilderData & GalleryActions & ScheduleActions & {
  initializedSiteId: string | null;
  ceremonyBeforeClear: string | null;
  initialize: (data: WeddingBuilderData) => void;
  setNames: (partnerOneName: string, partnerTwoName: string) => void;
  setWeddingDate: (weddingDate: string) => void;
  setVenueName: (venueName: string) => void;
  setVenueAddress: (venueAddress: string, point?: { latitude: number; longitude: number }) => void;
  setMapCoordinates: (
    mapLatitude: number | null,
    mapLongitude: number | null,
  ) => void;
  setCurrentTheme: (theme: ThemeCode) => void;
  setDesignTheme: (theme: DesignThemeOption | null) => void;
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
  setPaletteColor: (index: number, color: string) => void;
  setColorPalette: (colors: string[]) => void;
  addPaletteColor: () => void;
  removePaletteColor: (index: number) => void;
  setTelegramProfile: (profile: TelegramProfile) => void;
  setGuests: (guests: GuestResponse[]) => void;
  updateGuest: (guest: GuestResponse) => void;
  setVenuePhoto: (venuePhoto: string | null) => void;
  setHeroImageDesktop: (image: string | null) => void;
  addFaqItem: (examples?: readonly Omit<FaqItem, "id">[]) => void;
  updateFaqItem: (
    id: string,
    field: keyof Pick<FaqItem, "question" | "answer">,
    value: string,
  ) => void;
  removeFaqItem: (id: string) => void;
  setCoordinatorField: (
    field:
      | "coordinatorName"
      | "coordinatorRole"
      | "coordinatorText"
      | "coordinatorPhoto"
      | "coordinatorTelegram"
      | "coordinatorWhatsapp"
      | "coordinatorPhone"
      | "coordinatorMapLink",
    value: string | null,
  ) => void;
  setPhotoMask: (value: PhotoMaskCode) => void;
  setCardStyle: (value: CardStyleCode) => void;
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
  ...galleryActions(set),
  ...scheduleActions(set),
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
      coordinatorText: undefined,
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
      footerPhoto: null,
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
  setTelegramProfile: (telegramProfile) => set({ telegramProfile }),
  setGuests: (guests) => set({ guests }),
  updateGuest: (guest) =>
    set((state) => ({
      guests: state.guests.map((item) => (item.id === guest.id ? guest : item)),
    })),
  setVenuePhoto: (venuePhoto) => set({ venuePhoto }),
  setHeroImageDesktop: (heroImageDesktop) => set({ heroImageDesktop }),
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
  setCoordinatorField: (field, value) =>
    set({ [field]: value } as Partial<WeddingBuilderData>),
  setPhotoMask: (photoMask) => set({ photoMask }),
  setCardStyle: (cardStyle) => set({ cardStyle }),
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
