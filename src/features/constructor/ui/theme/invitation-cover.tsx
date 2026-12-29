import type { CoverPreviewFeed } from "@/features/constructor/lib/cover-preview-feed";
import { LemonCard } from "@/invitations/limonaia/card";
import { MeadowCard } from "@/invitations/meadow/card";
import { MinimalCard } from "@/invitations/duet/minimal";
import { LunaCard } from "@/invitations/luna/card";
import { BloomCard } from "@/invitations/bloom/card";
import { LakeCard } from "@/invitations/lake/card";
import { KissCard } from "@/invitations/kiss/card";
import { WindowsCard } from "@/invitations/windows/card";
import { TableCard } from "@/invitations/table/card";
import { VowCard } from "@/invitations/vow/card";
import { KadrCard } from "@/invitations/kadr/card";
import { KeepsakeCard } from "@/invitations/keepsakes/cover";
import { BlueCard } from "@/invitations/blue/card";
import { HydrangeaCard } from "@/invitations/hydrangea/card";
import { TeremCard } from "@/invitations/terem/card";
import { ScarfCard } from "@/invitations/scarf/card";
import { EmbossCard } from "@/invitations/emboss/card";
import { PartyCard } from "@/invitations/party/card";
import { LilacCard } from "@/invitations/lilac/card";
import { RivieraCard } from "@/invitations/riviera/card";
import { SweetCard } from "@/invitations/sweet/card";
import { VinylCard } from "@/invitations/vinyl/card";
import { SvetCard } from "@/invitations/svet/card";
import { WindCard } from "@/invitations/wind/card";
import { PaperCard } from "@/invitations/paper/card";
import { SummerCard } from "@/invitations/zemlyanika/card";
import { FlashCard } from "@/invitations/flash/card";
import { IrisCard } from "@/invitations/iris/cover";
import { OrangerieCard } from "@/invitations/orangerie/card";
import { SeaCard } from "@/invitations/sea/card";
import type { CSSProperties } from "react";
import Image from "next/image";

import type { CoverFocus, CoverLayoutCode, FontCode, LanguageCode, ThemeCode } from "@/entities/wedding/model";
import { isCanvas } from "@/invitations/registry";
import { editorialThemes, getEditorialTheme, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import { BindingPrint, BookOpening } from "@/invitations/russian-book/binding";
import { FirebirdCover } from "../firebird/cover";
import { FolkWindow } from "./folk-window";
import { FolkBloom } from "./folk-bloom";
import { FolkFrost } from "./folk-frost";
import { FolkLinen } from "./folk-linen";
import { AtelierB } from "./atelier-b";
import { PhotoHero } from "./photo-hero";
import { PhotoComposerCover } from "./photo-composer-cover";
import type { CoverCrop, PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { Keepsake } from "./illustrations";
import { invitationDay } from "./invitation-time";
import css from "./cover.module.css";
import { WhisperCover } from "./whisper";
import { VillaNarrativeHero } from "../villa-narrative-hero";

const portraitCards: Partial<Record<NonNullable<PhotoComposer["edition"]>, typeof TableCard>> = {
  TABLE: TableCard, WINDOWS: WindowsCard, KISS: KissCard, LAKE: LakeCard, BLOOM: BloomCard, LUNA: LunaCard,
};

const covers = {
  CLASSIC: "letter",
  EDITORIAL: "in-frame",
  BOTANICAL: "garden-plan",
} as const;

export type CoverTheme = ThemeCode;
export function isCoverTheme(theme: ThemeCode): theme is CoverTheme {
  return editorialThemes.some((item) => item.code === theme);
}

const locale = { RU: "ru-RU", EN: "en-GB", ZH: "zh-CN" };
const noDate = { RU: "Дата свадьбы", EN: "Wedding date", ZH: "婚礼日期" };
const thanks = { RU: "Спасибо, что были с нами", EN: "Thank you for joining us", ZH: "感谢您的到来" };

type Slug = (typeof editorialThemes)[number]["slug"];
type CoverProps = {
  theme: ThemeCode | Slug | `vowly-${Slug}`;
  partnerOneName: string;
  partnerTwoName: string;
  weddingDate: string;
  venueName?: string;
  coverFocusDesktop?: CoverFocus | null;
  coverFocusMobile?: CoverFocus | null;
  coverFont?: FontCode | null;
  coverLayout?: CoverLayoutCode;
  casketCrop?: CoverCrop;
  summer?: boolean;
  book?: boolean;
  casketMobileCrop?: CoverCrop;
  templateLayout?: import("@/invitations/kadr/layout").Layout;
  stripPhotos?: string[];
  photoComposer?: PhotoComposer;
  coverPreviewFeed?: CoverPreviewFeed;
  plainCaption?: boolean;
  composerDevice?: "mobile" | "desktop";
  photo?: string | null;
  mobilePhoto?: string | null;
  language?: LanguageCode;
  postWedding?: boolean;
  mobileComposition?: boolean;
  compact?: boolean;
  motion?: boolean;
  replyTo?: string;
  villaIntro?: boolean;
  villaIntroKey?: string;
  villaScrollTo?: string;
};

function nameSize(text: string, coverFont?: FontCode | null) {
  // Support compound and wide names without locking the composition to a particular couple.
  const length = Array.from(text).reduce((sum, char) =>
    sum + (/[ЖМШЩЫЮW]/i.test(char) ? 1.28 : /[\sіli]/.test(char) ? .55 : 1), 0);
  const target = coverFont === "MONTSERRAT" ? 6.4 : 7.1;
  return Math.min(1, Math.max(.31, target / Math.max(length, 1)));
}

/** Shared by the gallery, the live editor, the demo and the public link. */
export function InvitationCover({
  theme, partnerOneName, partnerTwoName, weddingDate, language = "RU", venueName, summer = true, book = true,
  coverLayout, coverFocusDesktop, coverFocusMobile, casketCrop, casketMobileCrop, coverFont,
  photo, mobilePhoto, compact = false, postWedding = false, motion = false, photoComposer, templateLayout, stripPhotos, composerDevice, coverPreviewFeed, plainCaption, mobileComposition, replyTo, villaIntro, villaIntroKey, villaScrollTo,
}: CoverProps) {
  const clean = theme.replace(/^vowly-/, "");
  const slug = clean === "in-frame" || clean === "EDITORIAL" ? covers.EDITORIAL
    : clean === "garden-plan" || clean === "BOTANICAL" ? covers.BOTANICAL : covers.CLASSIC;
  const isGarden = slug === "garden-plan";
  const isFilm = slug === "in-frame";
  const Heading = compact ? "span" : "h1";
  const Wrapper = compact ? "span" : "div";
  const selected = getEditorialTheme(clean) ?? editorialThemes.find((item) => item.code === clean);
  const portrait = !selected || isPhotoTheme(selected.code);
  const image = portrait ? photo || mobilePhoto : null;
  const first = partnerOneName.trim();
  const second = partnerTwoName.trim();
  const date = invitationDay(weddingDate);
  const dateText = date
    ? new Intl.DateTimeFormat(locale[language], {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
      }).format(date).replace(/\sг\.$/, "")
    : noDate[language];
  const weekday = date
    ? new Intl.DateTimeFormat(locale[language], { weekday: "long", timeZone: "UTC" }).format(date)
    : "";
  if (selected?.code === "FIREBIRD") {
    if (book) return compact ? <BindingPrint couple={[first, second]} date={weddingDate}/> :
      <BookOpening story={{couple:[first,second],date:weddingDate,message:"",greeting:""}}/>;
    return <FirebirdCover summer={summer} casketCrop={casketCrop} casketMobileCrop={casketMobileCrop}
      first={first} second={second} date={weddingDate} language={language}
      photo={photo} mobilePhoto={mobilePhoto} compact={compact} postWedding={postWedding}
      coverFocusDesktop={coverFocusDesktop} coverFocusMobile={coverFocusMobile}/>;
  }
  if (selected?.code === "VILLA_TOSCANA") {
    return <VillaNarrativeHero first={first} second={second} dateText={dateText} date={date ? weddingDate : ""}
      place={venueName} language={language} image={photo} mobileImage={mobilePhoto}
      coverFocusDesktop={coverFocusDesktop} coverFocusMobile={coverFocusMobile}
      compact={compact} postWedding={postWedding} coverLayout={coverLayout}
      intro={villaIntro} introKey={villaIntroKey} invitationHref={villaScrollTo} rsvpHref={replyTo}/>;
  }
  if (selected?.code === "WHISPER") {
    return <WhisperCover first={first} second={second} dateText={dateText} date={date ? weddingDate : ""}
      place={venueName} language={language} image={photo} mobileImage={mobilePhoto}
      focusDesktop={coverFocusDesktop} focusMobile={coverFocusMobile} framed={coverLayout === "BELOW"}
      compact={compact} postWedding={postWedding} replyTo={replyTo}/>;
  }
  const FolkCover = selected?.code === "FOLK" ? FolkWindow : selected?.code === "FOLK_BLOOM" ? FolkBloom
    : selected?.code === "FOLK_FROST" ? FolkFrost : selected?.code === "FOLK_LINEN" ? FolkLinen : undefined;
  if (FolkCover) {
    return <FolkCover first={first} second={second} dateText={dateText} weddingDate={date ? weddingDate : ""}
      language={language} photo={photo} mobilePhoto={mobilePhoto} venueName={venueName}
      coverFocusDesktop={coverFocusDesktop} coverFocusMobile={coverFocusMobile}
      coverFont={coverFont} coverLayout={coverLayout} compact={compact} postWedding={postWedding} />;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "LIMONAIA") {
    return <LemonCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "MEADOW") {
    return <MeadowCard first={first} second={second} photo={mobilePhoto||image}/>;
  }
  if (selected?.code === "EDITORIAL" && (photoComposer?.edition === "MINIMAL" || isCanvas(photoComposer?.edition))) return <MinimalCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  const Card = photoComposer?.edition && portraitCards[photoComposer.edition];
  if (selected?.code === "EDITORIAL" && photoComposer && Card) {
    const crop = photoComposer.cropMobile ?? photoComposer.cropDesktop;
    return <Card layout={templateLayout} first={first} second={second}
      photos={[mobilePhoto || image]} crops={crop ? [crop] : undefined}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "VOW") {
    return <VowCard layout={templateLayout} first={first} second={second}
      photos={[image,...stripPhotos??[]]} crops={photoComposer.stripCrops}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "KADR") return <KadrCard layout={templateLayout} first={first} second={second} date={weddingDate} photos={[image||mobilePhoto,...stripPhotos??[]]}/>;
  if (selected?.code === "EDITORIAL" && (photoComposer?.edition === "RECORD" || photoComposer?.edition === "VOLGA")) {
    return <KeepsakeCard compact={compact} theme={photoComposer.edition==="RECORD"?"record":"volga"} layout={templateLayout}
      first={first} second={second} photo={mobilePhoto||image} crop={photoComposer.cropMobile}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "BLUE") return <BlueCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image} crop={photoComposer.cropMobile}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "HYDRANGEA") return <HydrangeaCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image} crop={photoComposer.cropMobile}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "PARTY") return <PartyCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image} crop={photoComposer.cropMobile} colorPhotos={photoComposer.colorPhotos}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "LILAC") return <LilacCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image} crop={photoComposer.cropMobile}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "RIVIERA") return <RivieraCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "TEREM") return <TeremCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "SCARF") return <ScarfCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "EMBOSS") return <EmbossCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "SWEET") return <SweetCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "VINYL") return <VinylCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "SVET") return <SvetCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "WIND") return <WindCard first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "PAPER") return <PaperCard first={first} second={second} photo={mobilePhoto||image}/>;
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "ZEMLYANIKA") {
    return <SummerCard first={first} second={second} photo={mobilePhoto||image}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "FLASH") {
    return <FlashCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image} colorPhotos={photoComposer.colorPhotos}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "IRIS") {
    return <IrisCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image} crop={photoComposer.cropMobile}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "ORANGERIE") {
    return <OrangerieCard layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "SEA") {
    return <SeaCard pier={photoComposer.seaEdition==="PIER"} layout={templateLayout} first={first} second={second} photo={mobilePhoto||image}/>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer?.edition === "GARDEN") {
    return <Wrapper data-invitation-cover="" style={{display:"grid",gridTemplateRows:"1fr auto",background:"#f9ebd7",height:"100%",width:"100%",containerType:"inline-size"}}>
      <span style={{backgroundImage:image ? "url("+JSON.stringify(image)+")" : undefined,backgroundPosition:"center",backgroundSize:"cover"}}/>
      <span style={{padding:"14% 2% 5%",marginTop:"-17%",textAlign:"center",font:"12cqi/1.05 UzorScript,serif",color:"#7f0e12",background:"url(/invitations/garden/edge.webp) top/100% 58% no-repeat"}}>{first} и {second}</span>
    </Wrapper>;
  }
  if (selected?.code === "EDITORIAL" && (photoComposer?.edition === "UZOR" || photoComposer?.edition === "UZOR7")) {
    return <Wrapper data-invitation-cover="" style={{display:"grid",gridTemplateRows:"1fr auto",background:"url(/invitations/uzor/linen.webp)",height:"100%",width:"100%",containerType:"inline-size"}}>
      <span style={{backgroundImage:image ? "url("+JSON.stringify(image)+")" : undefined,backgroundPosition:"center",backgroundSize:"cover"}}/>
      <span style={{padding:"10% 3% 3%",textAlign:"center",font:"12cqi/1.1 UzorScript,serif",color:"#9c0c14",overflowWrap:"anywhere",background:"url(/invitations/uzor/vine.webp) center top / 48% auto no-repeat"}}>{first} и {second}</span>
    </Wrapper>;
  }
  if (selected?.code === "EDITORIAL" && (photoComposer?.edition === "AMALFI" || photoComposer?.edition === "OPERA")) {
    const opera = photoComposer.edition==="OPERA";
    return <Wrapper data-invitation-cover="" style={{display:"grid",gridTemplateRows:"1fr auto",background:opera?"#680e28":"#114997",height:"100%",width:"100%",containerType:"inline-size"}}>
      <span style={{backgroundImage:image ? "url("+JSON.stringify(image)+")" : undefined,filter:opera && !photoComposer.colorPhotos?"grayscale(1)":undefined,backgroundPosition:opera?"50% 36%":"50% 8%",backgroundSize:"cover"}}/>
      <span style={{padding:"7% 3%",textAlign:"center",font:opera?"10cqi/1.15 Times New Roman":"italic 10cqi/1.15 Georgia",color:"#fffcf1",overflowWrap:"anywhere"}}>{first} и {partnerTwoName}</span>
    </Wrapper>;
  }
  if (selected?.code === "EDITORIAL" && photoComposer) {
    return <PhotoComposerCover slug={selected.slug} first={first} second={second} weddingDate={weddingDate}
      language={language} venueName={venueName} photo={photo} mobilePhoto={mobilePhoto}
      coverFocusDesktop={coverFocusDesktop} coverFocusMobile={coverFocusMobile} coverFont={coverFont}
      settings={photoComposer} previewFeed={coverPreviewFeed} device={composerDevice} plainCaption={plainCaption}
      mobileComposition={mobileComposition}
      compact={compact} postWedding={postWedding} motion={motion} />;
  }
  if (selected && portrait) {
    return <PhotoHero code={selected.code} slug={selected.slug} first={first} second={second}
      dateText={dateText} day={weekday} weddingDate={weddingDate}
      venueName={venueName} photo={photo} mobilePhoto={mobilePhoto}
      coverLayout={coverLayout} coverFont={coverFont}
      coverFocusDesktop={coverFocusDesktop} coverFocusMobile={coverFocusMobile}
      language={language} postWedding={postWedding} compact={compact} motion={motion} />;
  }
  if (selected?.code === "PORCELAIN") {
    return <AtelierB coverLayout={coverLayout} coverFont={coverFont} theme="PORCELAIN" first={first} second={second}
      dateText={dateText} weekday={weekday} weddingDate={weddingDate}
      language={language} postWedding={postWedding} compact={compact} />;
  }
  const style = {
    ...getCoverFontStyle(coverFont),
    "--name-fit": Math.min(nameSize(first, coverFont), nameSize(second, coverFont)),
  } as CSSProperties;
  const picture = image && (
    <picture className={css.photo} data-cover-portrait="true">
      {mobilePhoto && mobilePhoto !== image && (
        <source media="(max-width: 767px)" srcSet={mobilePhoto} />
      )}
      <Image src={image} alt="" width={1000} height={1400} unoptimized
        loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"} />
    </picture>
  );

  return (
    <Wrapper
      className={[css.cover, isGarden ? css.garden : isFilm ? css.film : css.letter,
        compact && css.compact, image && css.withPhoto,
        Math.max(first.length, second.length) > 24 && css.extended,
      ].filter(Boolean).join(" ")}
      data-invitation-cover={slug}
      data-art-layout={coverLayout}
      data-cover-font={coverFont}
      lang={locale[language]}
      style={style}
    >
      {isFilm && (
        <>
          {picture}
          <span className={css.exposure} aria-hidden="true" />
        </>
      )}
      <Wrapper className={css.stage}>
        {!isFilm && (
          <>
            <span className={css.print} aria-hidden="true" />
            <span className={css.light} aria-hidden="true" />
          </>
        )}
        <Wrapper className={css.typeset}>
          {isFilm && (
            <span className={css.mark} aria-hidden="true">
              {date ? weddingDate.split("-").reverse().join(" / ") : "∞"}
            </span>
          )}
          {!isFilm && (picture || <span className={css.ornament}><Keepsake theme={isGarden ? "BOTANICAL" : "CLASSIC"} /></span>)}
          <span className={css.kicker}>{postWedding ? thanks[language] : weddingCopy[language].invitation}</span>
          <Heading className={css.names}>
            <span dir="auto">{first}</span>
            {first && second && <i>&amp;</i>}
            <span dir="auto">{second}</span>
          </Heading>
          <span className={css.date}>
            {weekday && <span>{weekday}</span>}
            <time dateTime={date ? weddingDate : undefined}>{dateText}</time>
          </span>
        </Wrapper>
      </Wrapper>
    </Wrapper>
  );
}
