import { defaultInvitationText } from "@/entities/wedding/invitation-defaults";
import { answered, guestVenue, guestWishes, hasTransfer } from "@/entities/wedding/guest-sections";
import { defaultThanks, legacyThanks, cleanHeadings, type PersonalizedGuest, type WeddingBuilderData } from "@/entities/wedding/model";
import { designOrder, designPreset, separateCalendar, timerTitle, opensWithStory, supportsGuestLetters } from "@/invitations/presets";
import { attendanceDefaults } from "@/invitations/attendance";
import { coordinatorNumber } from "@/entities/wedding/coordinator";
import { cropFit, cropPosition, cropZoom, type CoverCrop } from "@/features/constructor/lib/photo-composer";
import type { coverSources } from "@/features/constructor/lib/cover-sources";
import { giftDestination } from "@/features/constructor/ui/theme/guest-flow";
import { ceremonyStart, invitationDay } from "@/features/constructor/ui/theme/invitation-time";
import type { StudioChapter, Invitation, Portrait } from "./contract";

function portrait(url?: string | null, crop?: CoverCrop): Portrait | undefined {
  return url ? { url, position: crop ? cropPosition(crop) : "50% 50%", zoom: cropZoom(crop), fit: cropFit(crop) } : undefined;
}

export function toInvitation(d: WeddingBuilderData, cover: ReturnType<typeof coverSources>,
  guest: PersonalizedGuest | null, question: string, after: boolean, demo: boolean): Invitation {
  const { platformContent: platform, moduleVisibility: on, hiddenBlocks: hidden } = d;
  const schedule = d.timelineEvents.filter(event => event.title.trim()).map(({time,title,icon})=>({time,title,icon}));
  const current = separateCalendar(d);
  const venue = guestVenue(d);
  const faq = d.faqItems.filter(item => current ? answered(item) : item.question.trim() || item.answer.trim()).map(({question,answer})=>({question,answer}));
  const wishes = current ? guestWishes(d) : { text:d.wishlistText, flowers:d.noFlowersEnabled ? d.noFlowersText : "", items:d.wishlistItems };
  const welcome = platform.greetingEnabled && !hidden?.includes("WELCOME");
  const personal = !after && welcome && d.currentTheme === "EDITORIAL" && supportsGuestLetters(d.photoComposer?.edition)
    ? guest?.personalLetter?.trim() : undefined;
  const openWithStory = !after && !personal && opensWithStory(d);
  const story = d.currentTheme === "EDITORIAL" && !after && !hidden?.includes("GALLERY") && !openWithStory
    ? d.storyText?.trim() : undefined;
  const visible: Record<StudioChapter, boolean> = {
    WELCOME: welcome,
    GALLERY: !hidden?.includes("GALLERY") && !!(d.galleryPhotos.length || story),
    CALENDAR: !hidden?.includes("CALENDAR") && !!invitationDay(d.weddingDate),
    COUNTDOWN: on.COUNTDOWN && !!ceremonyStart(d.weddingDate,d.ceremonyTime),
    TIMELINE: platform.timelineEnabled && on.TIMELINE && schedule.length > 0,
    DRESS_CODE: platform.dressCodeEnabled && on.DRESS_CODE && !!(d.colorPalette.length || d.dressMoodboard.length),
    MAP: platform.mapEnabled && on.MAP && (!current || venue.visible),
    TRANSFER: on.TRANSFER && (!current || hasTransfer(d)),
    WISHLIST: !hidden?.includes("WISHLIST") && !!(wishes.text || wishes.flowers || wishes.items.length),
    COORDINATOR: !hidden?.includes("COORDINATOR") && !!d.coordinatorName.trim(),
    FAQ: !hidden?.includes("FAQ") && faq.length > 0,
    RSVP: platform.rsvpEnabled && on.RSVP,
  };
  const names = guest ? [guest.name,guest.isCouple && guest.partnerName].filter(Boolean).join(" и ") : "";
  const thankYouOnly = after && d.currentTheme === "EDITORIAL";
  const order = designOrder(d);
  const chapters = thankYouOnly ? [] : order.filter(key => visible[key] && (!after || key === "GALLERY"));
  const edition = d.photoComposer?.edition;
  const { coverLimit } = designPreset(edition);
  const strip = !thankYouOnly && coverLimit > 1
    ? [d.heroImageDesktop || d.coverPhoto || d.heroImageMobile, ...(d.stripPhotos ?? [])]
      .slice(0, coverLimit).map((src,i) => portrait(src, d.photoComposer?.stripCrops?.[i])).filter((p): p is Portrait => !!p)
    : undefined;
  const photo = thankYouOnly ? d.postWeddingHeroImage?.trim() : undefined;
  const headings = cleanHeadings(d.blockHeadings);
  // Some designs draw the question as the chapter title, others as part of the form.
  if (current && question && attendanceDefaults(edition)) headings.RSVP ||= question;
  const url = (!thankYouOnly || photo) && d.postWeddingPhotoUrl?.trim();
  return {
    couple: [d.partnerOneName.trim(), d.partnerTwoName.trim()],
    date: d.weddingDate, startsAt: ceremonyStart(d.weddingDate,d.ceremonyTime),
    ...(strip && { strip }),
    ...(edition === "VOW" && strip?.length === 3 && d.photoComposer?.vowLines && { vowLines:d.photoComposer.vowLines }),
    portrait: thankYouOnly ? portrait(photo) : portrait(cover.photo,cover.casketCrop),
    mobilePortrait: thankYouOnly ? undefined : portrait(cover.mobilePhoto,cover.casketMobileCrop),
    hideFooter: hidden?.includes("FOOTER"),
    colorPhotos: d.photoComposer?.colorPhotos,
    flashEdition: edition === "FLASH" ? d.photoComposer?.flashEdition : undefined,
    seaEdition: edition === "SEA" ? d.photoComposer?.seaEdition : undefined,
    footerPhoto: (edition === "FLASH" || (edition === "SEA" && d.photoComposer?.seaEdition === "PIER")) && !after && !hidden?.includes("FOOTER") ? d.footerPhoto || undefined : undefined,
    headings,
    greeting: guest?.salutation || names || d.blockHeadings?.WELCOME?.trim() || (demo ? "Дорогие Анна и Илья!" : "Дорогие гости!"),
    message: personal || (openWithStory && d.storyText?.trim()) || d.invitationText.trim() || defaultInvitationText,
    countdown: current ? timerTitle(d.countdownTitle) : d.countdownTitle || "До нашей встречи",
    gallery: !thankYouOnly && visible.GALLERY ? d.galleryPhotos : [],
    storyText: story || undefined,
    schedule, faq, question,
    venue: { name:current ? venue.name : d.venueName, address:current ? venue.address : d.venueAddress, photo:d.venuePhoto },
    travel: { time:d.transferTime, from:d.transferMeetingPoint, details:d.transferDescription },
    dress: { colors:d.colorPalette, photos:d.dressMoodboard },
    wishes: { text:wishes.text, flowers:wishes.flowers, gifts:wishes.items.map(item=>({
      title:item.title || "Подарок", href:giftDestination(item,d.giftPaymentLink),
    })) },
    contact: { name:d.coordinatorName, role:d.coordinatorRole, text:d.coordinatorText?.trim(), photo:d.coordinatorPhoto,
      phone:demo ? undefined : coordinatorNumber(d.coordinatorPhone) },
    chapters,
    thanks: after ? { text:thankYouOnly && d.postWeddingThankYouText === legacyThanks ? defaultThanks : d.postWeddingThankYouText, url:url && /^https?:\/\//i.test(url) ? url : undefined } : undefined,
    signature:d.removeBranding ? undefined : platform.footerText,
  };
}
