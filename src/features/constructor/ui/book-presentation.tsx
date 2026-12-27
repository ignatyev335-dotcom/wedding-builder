"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { PersonalizedGuest, WeddingBuilderData } from "@/entities/wedding/model";
import { archivedInvitation, type Presentation } from "@/invitations/contract";
import { toInvitation } from "@/invitations/adapt";
import { RussianBook } from "@/invitations/russian-book/invitation";
import { MinimalAlbum } from "@/invitations/minimal/invitation";
import type { CoverPreviewFeed } from "../lib/cover-preview-feed";
import type { coverSources } from "../lib/cover-sources";
import { InteractiveYandexMap } from "./theme/guest-experience";

const empty = () => null;
const idle = () => () => {};

type Props = {
  feed?: CoverPreviewFeed;
  now: number;
  data: WeddingBuilderData;
  cover: ReturnType<typeof coverSources>;
  prefix: string;
  guest: PersonalizedGuest | null;
  editing: boolean;
  rehearsal: boolean;
  after: boolean;
  control?: Presentation["edit"];
  question: string;
  reply: ReactNode;
};

export function BookPresentation({data,cover,guest,feed,question,after,control,...view}:Props) {
  const draft = useSyncExternalStore(feed?.subscribe ?? idle, feed?.getSnapshot ?? empty, empty);
  const casketCrop = draft?.patch.cropMobile ?? draft?.patch.cropDesktop ?? cover.casketCrop;
  const demo = data.siteId === "quiz-draft" && (data.slug === "firebird-demo" || data.slug === "minimal-whisper-demo");
  const invitation = archivedInvitation(toInvitation(data,{...cover,casketCrop},guest,question,after,demo));
  const map = (data.venueAddress.trim() || (data.mapLatitude != null && data.mapLongitude != null)) &&
    <InteractiveYandexMap address={data.venueAddress} language="RU" latitude={data.mapLatitude} longitude={data.mapLongitude}/>;
  if (data.currentTheme === "WHISPER") return <MinimalAlbum {...view} invitation={invitation}
    demo={demo} edit={control} map={map} arch={data.coverLayout === "BELOW"}/>;
  return <RussianBook {...view} invitation={invitation} demo={demo} edit={control} map={map}/>;
}
