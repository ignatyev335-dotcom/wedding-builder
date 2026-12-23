import { archivedDesign, isCanvas, fixedSlug } from "@/invitations/registry";
import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import { IllustratedInvitation } from "@/invitations/illustrated-invitation";
import uzor from "@/invitations/uzor/uzor.module.css";
import { OperaInvitation } from "@/invitations/opera/invitation";
import { GardenInvitation } from "@/invitations/garden/invitation";
import { designPreset } from "@/invitations/presets";
import { KadrInvitation } from "@/invitations/kadr/invitation";
import { BlueInvitation } from "@/invitations/blue/invitation";
import { HydrangeaInvitation } from "@/invitations/hydrangea/invitation";
import { RivieraInvitation } from "@/invitations/riviera/invitation";
import { SweetInvitation } from "@/invitations/sweet/invitation";
import { VinylInvitation } from "@/invitations/vinyl/invitation";
import { SvetInvitation } from "@/invitations/svet/invitation";
import { WindInvitation } from "@/invitations/wind/invitation";
import { PaperInvitation } from "@/invitations/paper/invitation";
import { Zemlyanika } from "@/invitations/zemlyanika/invitation";
import { FlashInvitation } from "@/invitations/flash/invitation";
import { OrangerieInvitation } from "@/invitations/orangerie/invitation";
import { SeaInvitation } from "@/invitations/sea/invitation";
import { AmalfiInvitation } from "@/invitations/amalfi/invitation";
import { LimonaiaInvitation } from "@/invitations/limonaia/invitation";
import { MeadowInvitation } from "@/invitations/meadow/invitation";
import { FieldsInvitation } from "@/invitations/fields/invitation";
import { centeredCrop, cropFit, cropPosition, cropZoom } from "../lib/photo-composer";
import type { WeddingBuilderData } from "@/entities/wedding/model";
import { MinimalCover } from "@/invitations/duet/minimal";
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
};

export function DuetPresentation({data, after, prefix, reply, question, personalizedGuest,
  previewMode, isPublic, rehearsalLanguage, sectionControl, onChooseCover, coverPreviewFeed}:Props) {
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
  const opera = settings.edition==="OPERA";
  const amalfi = settings.edition==="AMALFI";
  const sample = !designPreset(settings.edition).optionalPhoto && onChooseCover && !isPublic && !after && !cover.photo ? demoPortraitFor("EDITORIAL",fixedSlug(settings.edition)) : null;
  const d = toInvitation(data,cover,personalizedGuest ?? null,question,after,demo);
  const day = invitationDay(d.date);
  const icons = settings.chapterIcons ?? defaultPhotoChapterIcons;
  const venue = data.moduleVisibility.MAP && data.platformContent.mapEnabled && d.venue.name !== "Место проведения";
  const map = (d.venue.address.trim() || (data.mapLatitude != null && data.mapLongitude != null)) &&
    <InteractiveYandexMap direct={!archivedDesign(fixedSlug(settings.edition))} address={d.venue.address} language="RU" latitude={data.mapLatitude} longitude={data.mapLongitude}/>;
  if (fixedSlug(settings.edition)) {
    const crops: Partial<typeof settings> = after ? {} : {...settings,...live?.patch};
    function portrait(phone:boolean): import("@/invitations/contract").Portrait | undefined {
      const url = (phone && cover.mobilePhoto) || cover.photo || sample;
      const crop = (phone ? crops.cropMobile : crops.cropDesktop) ?? centeredCrop;
      if (url && settings?.edition==="ORANGERIE" && (demo || sample)) return {url,fit:"cover",position:"50% 32%",zoom:1};
      if (url && settings?.edition==="MEADOW" && demo && !phone) return {url,fit:"cover",position:"50% 19%",zoom:1};
      return url ? { url, fit:cropFit(crop), zoom:cropZoom(crop), position:opera && (demo || sample) ? "50% 36%" : amalfi && (demo || sample) ? "50% 8%" : cropPosition(crop) } : undefined;
    }
    const layout = settings.edition && data.templateLayouts?.[settings.edition];
    const props = {
      layout,
      invitation:after ? d : {...d,portrait:portrait(false),mobilePortrait:portrait(true)},
      prefix, reply, demo, rehearsal:!!rehearsalLanguage, map,
      choose:sample ? onChooseCover : undefined, edit:isPublic ? undefined : sectionControl,
    };
    if (settings.edition==="MINIMAL" || isCanvas(settings.edition)) return <Duet {...props} finish="MINIMAL"
      palette={{}} ornament={()=>null} calendar={null} clock={null}
      album={<LoveStoryGallery photos={d.gallery}/>}
      cover={<>
        <MinimalCover data={props.invitation} layout={layout}/>
        {sample && <button type="button" onClick={onChooseCover}>Выбрать фото</button>}
      </>}/>;
    if (settings.edition==="UZOR" || settings.edition==="UZOR7") {
      return <IllustratedInvitation {...props} s={uzor} edition="uzor" layered={settings.edition==="UZOR7"}/>;
    }
    if (settings.edition==="GARDEN") return <GardenInvitation {...props}/>;
    if (settings.edition==="LIMONAIA") return <LimonaiaInvitation {...props}/>;
    if (settings.edition==="MEADOW") return <MeadowInvitation {...props}/>;
    if (settings.edition==="KADR") return <KadrInvitation {...props} layout={data.templateLayout} exampleAlbum={demo && after && !d.thanks?.url ? [data.postWeddingHeroImage,...data.galleryPhotos].filter((src):src is string=>!!src) : undefined}/>;
    if (settings.edition==="HYDRANGEA") return <HydrangeaInvitation {...props} exampleAlbum={demo && after && !d.thanks?.url ? [data.postWeddingHeroImage,...data.galleryPhotos].filter((src):src is string=>!!src) : undefined}/>;
    if (settings.edition==="BLUE") return <BlueInvitation {...props} onPhoto={crops.cropDesktop?.onPhoto} onPhone={crops.cropMobile?.onPhoto}
      exampleAlbum={demo && after && !d.thanks?.url ? [data.postWeddingHeroImage,...data.galleryPhotos].filter((src):src is string=>!!src) : undefined}/>;
    if (settings.edition==="RIVIERA") return <RivieraInvitation {...props} exampleAlbum={demo && after && !d.thanks?.url ? [data.postWeddingHeroImage,...data.galleryPhotos].filter((src):src is string=>!!src) : undefined}/>;
    if (settings.edition==="SWEET") return <SweetInvitation {...props} exampleAlbum={demo && after && !d.thanks?.url ? [data.coverPhoto,...data.galleryPhotos].filter((src):src is string=>!!src) : undefined}/>;
    if (settings.edition==="VINYL") return <VinylInvitation {...props} exampleAlbum={demo && after && !d.thanks?.url ? [data.coverPhoto,...data.galleryPhotos].filter((src):src is string=>!!src) : undefined}/>;
    if (settings.edition==="SVET") return <SvetInvitation {...props} exampleAlbum={demo && after && !d.thanks?.url ? [data.coverPhoto,...data.galleryPhotos].filter((src):src is string=>!!src) : undefined}/>;
    if (settings.edition==="WIND") return <WindInvitation {...props}/>;
    if (settings.edition==="PAPER") return <PaperInvitation {...props}/>;
    if (settings.edition==="ZEMLYANIKA") return <Zemlyanika {...props}/>;
    if (settings.edition==="FLASH") return <FlashInvitation {...props}/>;
    if (settings.edition==="ORANGERIE") return <OrangerieInvitation {...props}/>;
    if (settings.edition==="SEA") return <SeaInvitation {...props}/>;
    if (opera) return <OperaInvitation {...props}/>;
    return amalfi ? <AmalfiInvitation {...props}/> :
      <FieldsInvitation {...props} album={<LoveStoryGallery photos={d.gallery}/>}/>;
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
