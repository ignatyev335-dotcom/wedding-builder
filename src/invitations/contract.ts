import type { ReactNode } from "react";
import type { BlockHeadings, ContentBlockCode, TimelineEvent } from "@/entities/wedding/model";

// The renderer can only see public, display-ready information. No editor,
// authentication, response records, payment state or live store.
export type StudioChapter = ContentBlockCode;
export type Chapter = Exclude<StudioChapter,"CALENDAR">;
export type Portrait = {
  url: string;
  position: string;
  fit: "contain" | "cover";
  zoom: number;
};
export type Invitation<C extends StudioChapter = StudioChapter> = {
  couple: [string, string];
  date: string;
  startsAt: number;
  strip?: Portrait[];
  vowLines?: [string, string];
  portrait?: Portrait;
  mobilePortrait?: Portrait;
  greeting: string;
  hideFooter?: boolean;
  footerPhoto?: string;
  colorPhotos?: boolean;
  flashEdition?: "LAB";
  seaEdition?: "PIER";
  headings?: BlockHeadings;
  message: string;
  countdown: string;
  gallery: string[];
  storyText?: string;
  schedule: Omit<TimelineEvent, "id">[];
  venue: { name: string; address: string; photo?: string | null };
  travel: { time: string; from: string; details: string };
  dress: { colors: string[]; photos: string[] };
  wishes: { text: string; flowers: string; gifts: { title: string; href?: string }[] };
  contact: { name: string; role: string; text?: string; photo?: string | null; phone?: string | null };
  faq: { question: string; answer: string }[];
  question: string;
  chapters: C[];
  desktopChapters?: C[];
  thanks?: { text: string; url?: string };
  signature?: string;
};
export type Presentation<C extends StudioChapter = Chapter> = {
  layout?: import("./kadr/layout").Layout;
  invitation: Invitation<C>;
  prefix: string;
  editing?: boolean;
  rehearsal?: boolean;
  map?: ReactNode;
  reply?: ReactNode;
  edit?: (code: StudioChapter | "HERO" | "FOOTER") => ReactNode;
  demo?: boolean;
};
export type StudioPresentation = Presentation<StudioChapter>;

// Historical editions draw the calendar inside their countdown section.
export function archivedInvitation(data: Invitation): Invitation<Chapter> {
  return {
    ...data,
    chapters: data.chapters.filter(code => code !== "CALENDAR"),
    desktopChapters: data.desktopChapters?.filter(code => code !== "CALENDAR"),
  };
}

export function archivedPresentation(props: StudioPresentation): Presentation {
  return {...props, invitation: archivedInvitation(props.invitation)};
}
