"use client";

import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import type { LanguageCode, PersonalizedGuest, WeddingBuilderData } from "@/entities/wedding/model";
import { isVillaSamplePhoto } from "@/features/constructor/lib/cover-photo";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { villaNarrativeOrder, type VillaChapterKey } from "@/features/constructor/lib/villa-narrative-order";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { ceremonyStart, invitationDay } from "./theme/invitation-time";
import legacy from "./theme/villa-chapters.module.css";
import mechanics from "./theme/invitation.module.css";
import { VillaNarrativeHero } from "./villa-narrative-hero";
import { VillaNarrativeDate, VillaNarrativeGreeting } from "./villa-narrative-date";
import { VillaNarrativeRsvp } from "./villa-narrative-rsvp";
import s from "./villa-narrative-invitation.module.css";

const locale = {RU:"ru-RU", EN:"en-GB", ZH:"zh-CN"};
const datePrompt = {RU:"Дата вашей свадьбы", EN:"Your wedding date", ZH:"您的婚礼日期"};

type HeroData = Pick<WeddingBuilderData,
  "partnerOneName" | "partnerTwoName" | "weddingDate" | "venueName" | "moduleVisibility" | "platformContent" |
  "heroImageDesktop" | "heroImageMobile" | "coverPhoto" | "coverFocusDesktop" | "coverFocusMobile" | "coverLayout" |
  "postWeddingHeroImage"
>;

/** The HTML fallback uses exactly the same cover, copy, privacy filter and crop source as the live page. */
export function VillaNarrativeOpening({data, language, id, previewMode, postWedding = false,
  intro, introKey, invitationHref, rsvpHref}: {
  data: HeroData; language: LanguageCode; id: string; previewMode?: "mobile" | "desktop"; postWedding?: boolean;
  intro?: boolean; introKey?: string; invitationHref?: string; rsvpHref?: string;
}) {
  const clean = (value: string | null) => value && !isVillaSamplePhoto(value) ? value : null;
  const after = postWedding ? clean(data.postWeddingHeroImage) : null;
  const cover = coverSources({
    heroImageDesktop: after ?? clean(data.heroImageDesktop),
    heroImageMobile: after ?? clean(data.heroImageMobile),
    coverPhoto: clean(data.coverPhoto),
    coverFocusDesktop: after ? null : data.coverFocusDesktop,
    coverFocusMobile: after ? null : data.coverFocusMobile,
  }, previewMode);
  const day = invitationDay(data.weddingDate);
  const dateText = day ? new Intl.DateTimeFormat(locale[language], {
    day:"numeric", month:"long", year:"numeric", timeZone:"UTC",
  }).format(day).replace(/\sг\.$/, "") : datePrompt[language];
  return <VillaNarrativeHero id={id} first={data.partnerOneName} second={data.partnerTwoName}
    date={day ? data.weddingDate : ""} dateText={dateText}
    place={data.moduleVisibility.MAP && data.platformContent.mapEnabled && data.venueName !== "Место проведения" ? data.venueName : undefined}
    language={language} image={cover.photo} mobileImage={cover.mobilePhoto}
    coverFocusDesktop={cover.coverFocusDesktop} coverFocusMobile={cover.coverFocusMobile}
    coverLayout={data.coverLayout} postWedding={postWedding}
    intro={intro && !postWedding} introKey={introKey} invitationHref={invitationHref} rsvpHref={rsvpHref}/>;
}

type ChapterProps = { "data-vowly-block": VillaChapterKey; id?: string; tabIndex?: number; "data-chapter"?: string };

/**
 * An authored scene sequence: no generic hero, card layout, editor palette
 * or generic RSVP wrappers. Unredesigned pilot chapters remain named slots,
 * so the established links, maps and personal responses keep working.
 */
export function VillaNarrativeInvitation({data, language, prefix, previewMode, activePostWedding, openEnvelope, introKey,
  rehearsalLanguage, personalizedGuest, isPublic, walletAvailable, guestCanReply, chapters, closing, signature}: {
  data: HeroData & Pick<WeddingBuilderData,"hiddenBlocks" | "invitationText" | "ceremonyTime" | "countdownTitle" | "blockOrder">;
  language: LanguageCode; prefix: string; previewMode?: "mobile" | "desktop"; activePostWedding: boolean;
  openEnvelope: boolean; introKey?: string;
  rehearsalLanguage?: LanguageCode; personalizedGuest: PersonalizedGuest | null;
  isPublic: boolean; walletAvailable: boolean; guestCanReply: boolean;
  chapters: ReactNode; closing: ReactNode; signature: ReactNode;
}) {
  const sections = new Map(Children.toArray(chapters).filter((child) => isValidElement<ChapterProps>(child))
    .map(child => [child.props["data-vowly-block"], child] as const));
  if (guestCanReply) sections.set("RSVP", <div data-vowly-block="RSVP"/>);
  const greeting = !activePostWedding && data.platformContent.greetingEnabled && !data.hiddenBlocks?.includes("WELCOME");
  const calendar = greeting && Boolean(invitationDay(data.weddingDate));
  const order = data.blockOrder;
  const visible = [...sections.keys()].filter(key => key !== "COUNTDOWN" || ceremonyStart(data.weddingDate, data.ceremonyTime));
  const welcomeMoved = greeting && order.indexOf("WELCOME") > 0;
  if (welcomeMoved) visible.push("WELCOME");
  const segments = villaNarrativeOrder(order, visible, calendar && !welcomeMoved);
  const greetingName = personalizedGuest?.name ?
    [personalizedGuest.name, personalizedGuest.isCouple && personalizedGuest.partnerName].filter(Boolean).join(" & ") : "";
  const welcome = greeting && <VillaNarrativeGreeting language={language} id={prefix + "WELCOME"}
    heading={personalizedGuest?.salutation || greetingName || weddingCopy[language].dearGuests}
    text={data.invitationText?.trim() || weddingCopy[language].welcome}/>;
  const reply = (id: string) => <VillaNarrativeRsvp id={id} tabIndex={-1} language={language} isPublic={isPublic}
    rehearsalLanguage={rehearsalLanguage} personalizedGuest={personalizedGuest} walletAvailable={walletAvailable}/>;

  return (
    <article data-villa-narrative="" data-invitation-theme="VILLA_TOSCANA" lang={locale[language]}
      className={`${s.book} ${mechanics.invitation} wedding-site-preview`}>
      {rehearsalLanguage ? <>
        {!guestCanReply && <p className={s.notice} data-rsvp-hidden="">
          {activePostWedding ? "После свадьбы гости не видят анкету." : "Анкета сейчас скрыта в приглашении. Здесь её можно проверить."}
        </p>}
        {reply(prefix + "RSVP")}
      </> : <>
        <VillaNarrativeOpening data={data} language={language} id={prefix + "HERO"}
          previewMode={previewMode} postWedding={activePostWedding} intro={openEnvelope} introKey={introKey}
          invitationHref={greeting ? "#" + prefix + "WELCOME" : undefined}
          rsvpHref={guestCanReply ? "#" + prefix + "RSVP" : undefined}/>
        {!welcomeMoved && welcome}
        <div className={`${s.scenes} wedding-sortable-blocks`}>
          {segments.map((beat, index) => {
            if (beat.type === "date") return <VillaNarrativeDate key={beat.calendar ? beat.timer ? "CALENDAR-COUNTDOWN" : "CALENDAR" : "COUNTDOWN"}
              id={beat.timer ? prefix + "COUNTDOWN" : undefined} language={language}
              weddingDate={data.weddingDate} ceremonyTime={data.ceremonyTime} countdownTitle={data.countdownTitle}
              showCalendar={beat.calendar} showCountdown={beat.timer}/>;
            if (beat.key === "WELCOME") return <div key="WELCOME">
              {welcome}
              {calendar && <VillaNarrativeDate language={language} weddingDate={data.weddingDate}
                ceremonyTime={data.ceremonyTime} countdownTitle={data.countdownTitle} showCalendar showCountdown={false}/>}
            </div>;
            if (beat.key === "RSVP") return <div key="RSVP" className={s.reply}>{reply(prefix + "RSVP")}</div>;
            const node = sections.get(beat.key);
            return node ? <div data-villa-pilot-slot={beat.key} key={beat.key} data-invitation-theme="VILLA_TOSCANA"
              className={`${legacy.edition} ${mechanics.composed} ${mechanics.invitation} wedding-site-preview`}>
              {cloneElement(node, {id:prefix + beat.key, tabIndex:-1, "data-chapter":String(index + 1).padStart(2, "0")})}
            </div> : null;
          })}
        </div>
        {(closing || signature) && <div data-invitation-theme="VILLA_TOSCANA" data-villa-finale=""
          className={`${legacy.edition} ${mechanics.composed} ${mechanics.invitation} wedding-site-preview`}>
          {closing}{signature}
        </div>}
      </>}
    </article>
  );
}
