import { FixedInvitation } from "@/invitations/fixed-invitation";
import { hasLegacyLayout, fixedSlug } from "@/invitations/registry";
import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import { designPreset } from "@/invitations/presets";
import { coverPortrait } from "@/invitations/cover-frame";
import type { WeddingBuilderData } from "@/entities/wedding/model";
import { Duet } from "@/invitations/duet/invitation";
import { toInvitation } from "@/invitations/adapt";
import { demoPortraitFor } from "@/features/onboarding/lib/demo-portraits";
import { coverSources } from "../lib/cover-sources";
import { getInvitationDesignStyle } from "../lib/design-theme-style";
import { defaultPhotoChapterIcons } from "../lib/photo-chapters";
import type { PreviewOptions } from "./invitation-preview";
import { LoveStoryGallery, Countdown } from "./invitation-widgets";
import { PhotoComposerCover } from "./theme/photo-composer-cover";
import { PhotoChapterIcon } from "./theme/photo-chapter-icon";
import { InteractiveYandexMap, WeddingDateCard } from "./theme/guest-experience";
import { resolveCountdownStyle } from "./theme/guest-flow";
import { invitationDay } from "./theme/invitation-time";

type Props = PreviewOptions & {
  data: WeddingBuilderData;
  after: boolean;
  prefix: string;
  reply: ReactNode;
  question: string;
  editing?: boolean;
};

export function DuetPresentation({data, after, prefix, reply, question, personalizedGuest,
  previewMode, guestPreview, editing = !!previewMode && !guestPreview, isPublic, rehearsalLanguage, sectionControl, onChooseCover, coverPreviewFeed}:Props) {
  const settings = data.photoComposer;
  const live = useSyncExternalStore(coverPreviewFeed?.subscribe ?? (()=>()=>{}),
    coverPreviewFeed?.getSnapshot ?? (()=>null),()=>null);
  if (!settings) return null;
  const demo = data.siteId === "quiz-draft";
  const cover = coverSources(after ? {
    ...data, coverPhoto:null, heroImageDesktop:data.postWeddingHeroImage, heroImageMobile:null,
    casketCrop:undefined, casketMobileCrop:undefined,
    coverFocusDesktop:null, coverFocusMobile:null,
  } : data, previewMode);
  const slug = fixedSlug(settings.edition);
  const sample = !designPreset(settings.edition).optionalPhoto && onChooseCover && !isPublic && !after && !cover.photo ? demoPortraitFor("EDITORIAL",slug) : null;
  const d = toInvitation(data,cover,personalizedGuest ?? null,question,after,demo);
  const day = invitationDay(d.date);
  const icons = settings.chapterIcons ?? defaultPhotoChapterIcons;
  const venue = data.moduleVisibility.MAP && data.platformContent.mapEnabled && d.venue.name !== "Место проведения";
  const map = (d.venue.address.trim() || (data.mapLatitude != null && data.mapLongitude != null)) &&
    <InteractiveYandexMap direct={!hasLegacyLayout(slug)} address={d.venue.address} language="RU" latitude={data.mapLatitude} longitude={data.mapLongitude}/>;
  if (slug && settings.edition && settings.edition !== "DUET") {
    const crops: Partial<typeof settings> = after ? {} : {...settings,...live?.patch};
    function portrait(phone:boolean): import("@/invitations/contract").Portrait | undefined {
      const url = (phone && cover.mobilePhoto) || cover.photo || sample;
      const crop = phone ? crops.cropMobile : crops.cropDesktop;
      return url ? coverPortrait(settings?.edition, url, crop, phone, demo, !!sample) : undefined;
    }
    const layout = data.templateLayouts?.[settings.edition];
    const props = {
      layout,
      invitation:after ? d : {...d,portrait:portrait(false),mobilePortrait:portrait(true)},
      prefix, reply, demo, editing, rehearsal:!!rehearsalLanguage, map,
      choose:sample ? onChooseCover : undefined, edit:isPublic ? undefined : sectionControl,
    };
    return <FixedInvitation edition={settings.edition} props={props} after={after}
      album={<LoveStoryGallery photos={d.gallery}/>} stripLayout={data.templateLayout}
      gallery={data.galleryPhotos} coverPhoto={data.coverPhoto} thanksPhoto={data.postWeddingHeroImage}
      onPhoto={crops.cropDesktop?.onPhoto} onPhone={crops.cropMobile?.onPhoto}/>;
  }
  return <Duet invitation={d} prefix={prefix} reply={reply} demo={demo} rehearsal={!!rehearsalLanguage}
    edit={isPublic ? undefined : sectionControl}
    palette={getInvitationDesignStyle(data.designTheme,data.customFont,settings) ?? {}}
    finish={settings.chapterFinish ?? "JOURNAL"}
    ornament={chapter=>icons !== "NONE" && <PhotoChapterIcon chapter={chapter} pack={icons}/>}
    cover={<>
      <PhotoComposerCover {...cover} slug="in-frame" first={d.couple[0]} second={d.couple[1]}
        photo={cover.photo || sample} settings={settings} device={previewMode} previewFeed={coverPreviewFeed}
        plainCaption={!isPublic} mobileComposition language="RU" weddingDate={d.date} coverFont={data.coverFont}
        postWedding={after} venueName={venue ? d.venue.name : undefined}/>
      {sample && <button type="button" onClick={onChooseCover}>Пример фото</button>}
    </>}
    album={<LoveStoryGallery photos={d.gallery}/>}
    calendar={day && <WeddingDateCard date={day} language="RU" theme="EDITORIAL" calendarStyle={data.calendarStyle}/>}
    clock={<Countdown weddingDate={d.date} ceremonyTime={data.ceremonyTime} language="RU" collection
      style={resolveCountdownStyle("EDITORIAL",data.timerStyle,data.countdownStyle)}/>}
    map={map}
  />;
}
