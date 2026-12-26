import type { ReactNode } from "react";
import type { BlockHeadings, TimelineEvent } from "@/entities/wedding/model";

// The renderer can only see public, display-ready information. No editor,
// authentication, response records, payment state or live store.
export type Chapter = "WELCOME" | "COUNTDOWN" | "GALLERY" | "TIMELINE" | "MAP" |
  "TRANSFER" | "DRESS_CODE" | "WISHLIST" | "COORDINATOR" | "FAQ" | "RSVP";
export type Portrait = {
  url: string;
  position: string;
  fit: "contain" | "cover";
  zoom: number;
};
export type Invitation = {
  couple: [string, string];
  date: string;
  startsAt: number;
  strip?: Portrait[];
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
  chapters: Chapter[];
  desktopChapters?: Chapter[];
  thanks?: { text: string; url?: string };
  signature?: string;
};
export type Presentation = {
  layout?: import("./kadr/layout").Layout;
  invitation: Invitation;
  prefix: string;
  editing?: boolean;
  rehearsal?: boolean;
  map?: ReactNode;
  reply?: ReactNode;
  edit?: (code: Chapter | "HERO" | "FOOTER") => ReactNode;
  demo?: boolean;
};
