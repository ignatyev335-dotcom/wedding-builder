import { cleanHeadings, normalizeBlockOrder, type PersonalizedGuest, type WeddingBuilderData } from "@/entities/wedding/model";
import { coordinatorNumber } from "@/entities/wedding/coordinator";
import { cropFit, cropPosition, cropZoom, type CoverCrop } from "@/features/constructor/lib/photo-composer";
import type { coverSources } from "@/features/constructor/lib/cover-sources";
import { giftDestination } from "@/features/constructor/ui/theme/guest-flow";
import { ceremonyStart } from "@/features/constructor/ui/theme/invitation-time";
import type { Chapter, Invitation, Portrait } from "./contract";

function portrait(url?: string | null, crop?: CoverCrop): Portrait | undefined {
  return url ? { url, position: crop ? cropPosition(crop) : "50% 50%", zoom: cropZoom(crop), fit: cropFit(crop) } : undefined;
}

export function toInvitation(d: WeddingBuilderData, cover: ReturnType<typeof coverSources>,
  guest: PersonalizedGuest | null, question: string, after: boolean, demo: boolean): Invitation {
  const { platformContent: platform, moduleVisibility: on, hiddenBlocks: hidden } = d;
  const schedule = d.timelineEvents.filter(event => event.title.trim()).map(({time,title})=>({time,title}));
  const faq = d.faqItems.filter(item => item.question.trim() || item.answer.trim()).map(({question,answer})=>({question,answer}));
  const flowers = d.noFlowersEnabled ? d.noFlowersText : "";
  const visible: Record<Chapter, boolean> = {
    WELCOME: platform.greetingEnabled && !hidden?.includes("WELCOME"),
    GALLERY: !hidden?.includes("GALLERY") && d.galleryPhotos.length > 0,
    COUNTDOWN: on.COUNTDOWN && !!ceremonyStart(d.weddingDate,d.ceremonyTime),
    TIMELINE: platform.timelineEnabled && on.TIMELINE && schedule.length > 0,
    DRESS_CODE: platform.dressCodeEnabled && on.DRESS_CODE && !!(d.colorPalette.length || d.dressMoodboard.length),
    MAP: platform.mapEnabled && on.MAP,
    TRANSFER: on.TRANSFER,
    WISHLIST: !hidden?.includes("WISHLIST") && !!(d.wishlistText || flowers || d.wishlistItems.length),
    COORDINATOR: !hidden?.includes("COORDINATOR") && !!d.coordinatorName.trim(),
    FAQ: !hidden?.includes("FAQ") && faq.length > 0,
    RSVP: platform.rsvpEnabled && on.RSVP,
  };
  const names = guest ? [guest.name,guest.isCouple && guest.partnerName].filter(Boolean).join(" и ") : "";
  const url = d.postWeddingPhotoUrl?.trim();
  return {
    couple: [d.partnerOneName.trim(), d.partnerTwoName.trim()],
    date: d.weddingDate, startsAt: ceremonyStart(d.weddingDate,d.ceremonyTime),
    portrait: portrait(cover.photo,cover.casketCrop),
    mobilePortrait: portrait(cover.mobilePhoto,cover.casketMobileCrop),
    headings: cleanHeadings(d.blockHeadings),
    greeting: guest?.salutation || names || d.blockHeadings?.WELCOME?.trim() || (demo ? "Дорогие Анна и Илья!" : "Дорогие гости!"),
    message: d.invitationText.trim() || "Приглашаем вас разделить с нами день нашей свадьбы!",
    countdown: d.countdownTitle || "До нашей встречи",
    gallery: visible.GALLERY ? d.galleryPhotos : [],
    schedule, faq, question,
    venue: { name:d.venueName, address:d.venueAddress, photo:d.venuePhoto },
    travel: { time:d.transferTime, from:d.transferMeetingPoint, details:d.transferDescription },
    dress: { colors:d.colorPalette, photos:d.dressMoodboard },
    wishes: { text:d.wishlistText, flowers, gifts:d.wishlistItems.map(item=>({
      title:item.title || "Подарок", href:giftDestination(item,d.giftPaymentLink),
    })) },
    contact: { name:d.coordinatorName, role:d.coordinatorRole, photo:d.coordinatorPhoto,
      phone:demo ? undefined : coordinatorNumber(d.coordinatorPhone) },
    chapters: normalizeBlockOrder(d.blockOrder).filter(key=>visible[key] && (!after || key==="GALLERY")),
    thanks: after ? { text:d.postWeddingThankYouText, url:url && /^https?:\/\//i.test(url) ? url : undefined } : undefined,
    signature:d.removeBranding ? undefined : platform.footerText,
  };
}
