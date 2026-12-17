import { memo, useId } from "react";
import type { PhotoChapterIconPack } from "@/features/constructor/lib/photo-chapters";
import type { IllustratedChapter } from "./chapters";
import { EtchedChapter, PorcelainChapter } from "./photo-chapter-stationery";

// Ink illustrations and their cut-paper counterparts are drawn separately.
// Both fit the same 64-unit square so a change of finish never moves the copy.
const ink = {
  WELCOME: "M32 47A15 15 0 1 1 32 25M35 29A15 15 0 0 1 35 43M32 25A15 15 0 1 1 32 47M29 43A15 15 0 0 1 29 29M35 14l4-5h7l4 5-7 7zM35 14h15M32 10l-3-4m23 4 3-4M12 37a10 10 0 0 1 5-9",
  GALLERY: "M8 22q0-4 4-4h10l4-6h12l4 6h10q4 0 4 4v24q0 4-4 4H12q-4 0-4-4ZM9 26h11m24 0h11M21 34a11 11 0 1 0 22 0a11 11 0 1 0-22 0M26 34a6 6 0 0 1 6-6M15 14h4M47 22h3",
  COUNTDOWN: "M13 36a19 19 0 1 1 38 0a19 19 0 1 1-38 0M32 17v-6m-5 0h10m-9 0a5 5 0 1 1 8 0M32 22v2m0 24v2M18 36h2m24 0h2M23 27l9 9 10-7M32 35v2M16 19l-2-2m34 2 2-2",
  TIMELINE: "M15 12l15 5-6 14a7 7 0 0 1-13-5ZM13 20l13 4M16 35l-5 15m-5-2 11 4M49 12l-15 5 6 14a7 7 0 0 0 13-5ZM51 20l-13 4M48 35l5 15m5-2-11 4M32 12V6m-6 6-3-4m15 4 3-4",
  DRESS_CODE: "M24 7v9l-3 3 6 10c-7 5-9 15-15 21q20 10 40 0c-6-6-8-16-15-21l6-10-3-3V7M23 16q5-2 9 4 4-6 9-4M27 29h10m-7 0-5 24m9-24 5 24M22 33l5-4-5-2",
  MAP: "M16 51V30a16 16 0 0 1 32 0v21M9 51h46M23 45V31a9 9 0 0 1 18 0v14M32 13V8m-7 3-2-4m16 4 2-4M16 48Q16 32 7 33q-1 10 9 11m0-4q8-2 7-10-7 1-7 10m32 8q0-16 9-15 1 10-9 11m0-4q-8-2-7-10 7 1 7 10",
  TRANSFER: "M15 45H8V31l8-5 5-10q11-3 22 0l5 10 8 5v14h-7M23 45h18M16 26h32M32 16v10M11 35h5m32 0h5M25 35h14M15 45a4 4 0 1 1 8 0a4 4 0 1 1-8 0M41 45a4 4 0 1 1 8 0a4 4 0 1 1-8 0",
  WISHLIST: "M11 21h42v8H11zM14 29v23h36V29M29 21v31m6 0V21M32 21C9 19 16 2 25 12q5 5 7 9C55 19 48 2 39 12q-5 5-7 9ZM23 34l-3 4m21-4 3 4",
  COORDINATOR: "M9 19l9-8q3-2 5 1l6 10q1 2-1 4l-5 4q4 8 12 12l4-6q1-2 4-1l10 6q3 2 1 5l-8 9C27 53 11 37 9 19ZM36 11q15 2 17 17m-17-10q8 1 10 10m-10-3 3 3",
  FAQ: "M9 14q12-4 23 5 11-9 23-5v34q-12-4-23 4-11-8-23-4zM32 19v33M15 23q6-1 11 3m-11 5q6-1 11 3m-11 5q6-1 11 3m12-16q5-4 11-3m-11 11q5-4 11-3m-11 11q5-4 11-3",
  RSVP: "M9 25 32 9l23 16v26H9zM9 25l16 11m14 0 16-11M9 51l17-14m12 0 17 14M32 40C15 29 27 21 32 29c5-8 17 0 0 11Z",
  POST_WEDDING: "M32 53C22 45 8 36 8 24a13 13 0 0 1 24-7 13 13 0 0 1 24 7c0 12-14 21-24 29ZM14 26q0-7 7-9M50 44v9m-4-5h8",
} satisfies Record<IllustratedChapter, string>;

const cutout = {
  WELCOME: "M32 23a17 17 0 1 0 0 26A17 17 0 1 0 32 23ZM28 27a12 12 0 1 0 0 18 17 17 0 0 1 0-18m8 0a12 12 0 1 1 0 18 17 17 0 0 0 0-18M32 30q4 6 0 12-4-6 0-12ZM35 11l4-5h7l4 5-7 7zM14 13l4-1 1-5 2 5 4 1-4 2-2 4-1-4Z",
  GALLERY: "M7 23q0-5 5-5h9l5-6h12l5 6h9q5 0 5 5v23q0 5-5 5H12q-5 0-5-5ZM20 34a12 12 0 1 0 24 0 12 12 0 1 0-24 0M24 34a8 8 0 1 0 16 0 8 8 0 1 0-16 0M46 22h7v4h-7ZM26 33q1-5 6-5v2q-3 0-4 3Z",
  COUNTDOWN: "M27 6h10q4 0 4 3t-4 3h-2v3a21 21 0 1 1-6 0v-3h-2q-4 0-4-3t4-3ZM17 36a15 15 0 1 0 30 0 15 15 0 1 0-30 0M30 25h4v10l8 5-2 3-10-6Z",
  TIMELINE: "M12 12l18 6-6 14q-2 5-8 5l-4 11 6 3-1 3-15-5 1-3 6 1 4-11q-5-3-4-10ZM15 17l-1 5 10 3 1-4ZM52 12l-18 6 6 14q2 5 8 5l4 11-6 3 1 3 15-5-1-3-6 1-4-11q5-3 4-10ZM49 17l1 5-10 3-1-4ZM29 6h6l-2 8h-2Z",
  DRESS_CODE: "M21 7h4v7q4 0 7 4 3-4 7-4V7h4v12l-5 10q8 6 15 21-21 12-42 0 7-15 15-21l-5-10ZM26 25l1 3h10l1-3ZM28 32l-7 17 4 1 5-18Zm8 0 7 17-4 1-5-18Z",
  MAP: "M32 55C25 47 13 34 13 23a19 19 0 1 1 38 0c0 11-12 24-19 32ZM32 34c-19-12-7-22 0-14 7-8 19 2 0 14ZM14 56q0-4 12-5l1 2q-15 4 5 4t5-4l1-2q12 1 12 5 0 4-18 4t-18-4Z",
  TRANSFER: "M9 29l6-3 5-11q12-4 24 0l5 11 6 3q3 2 3 6v11h-7v4q0 4-5 4t-5-4v-4H23v4q0 4-5 4t-5-4v-4H6V35q0-4 3-6ZM20 26h24l-3-8H23ZM12 36a4 4 0 1 0 8 0 4 4 0 1 0-8 0M44 36a4 4 0 1 0 8 0 4 4 0 1 0-8 0M26 36h12v3H26Z",
  WISHLIST: "M32 17C15-8 6 16 20 20H9v9h20v-9h6v9h20v-9H44C58 16 49-8 32 17ZM27 17q-13-3-8-7 2-2 8 7Zm10 0q13-3 8-7-2-2-8 7ZM12 32h17v22H12ZM35 32h17v22H35Z",
  COORDINATOR: "M18 9q4-3 7 2l5 9q2 4-1 7l-4 3q3 6 9 9l4-5q3-3 7-1l9 5q5 3 2 7l-6 8q-2 3-6 3C25 51 13 39 8 20q0-4 3-6ZM36 8q18 2 20 20h-5q-2-13-15-15Zm0 9q9 2 11 11h-5q-1-5-6-6Z",
  FAQ: "M6 17l4 1v27q10-2 20 6-12-5-24-1ZM58 17l-4 1v27q-10-2-20 6 12-5 24-1ZM13 11q9-2 17 5v31q-9-6-17-5Zm38 0q-9-2-17 5v31q9-6 17-5ZM18 20l8 3v3l-8-3Zm0 8 8 3v3l-8-3Zm28-8-8 3v3l8-3Zm0 8-8 3v3l8-3Z",
  RSVP: "M8 25l24-17 24 17-24 17ZM32 35c-15-9-6-18 0-11 6-7 15 2 0 11ZM7 29l13 9L7 50Zm50 0-13 9 13 12ZM10 52l13-12 9 6 9-6 13 12Z",
  POST_WEDDING: "M32 55C22 46 7 37 7 24a14 14 0 0 1 25-8 14 14 0 0 1 25 8c0 13-15 22-25 31ZM15 26q0-10 9-10v4q-5 0-5 6ZM47 49l5-1 1-6 2 6 5 1-5 2-2 5-1-5Z",
} satisfies Record<IllustratedChapter, string>;

// A jewellery setting with a rolled metal rim and die-struck, recessed drawing.
// The paint servers are per instance: a picker and live preview can share a page.
function Enamel({ chapter }: { chapter: IllustratedChapter }) {
  const id = "enamel-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const edge = `url(#${id}-rim)`, glaze = `url(#${id}-glaze)`;
  return <>
    <defs>
      <linearGradient id={id + "-rim"} x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#8c683a"/><stop offset=".18" stopColor="#ffe7ad"/>
        <stop offset=".41" stopColor="#b39055"/><stop offset=".56" stopColor="#fff4d1"/>
        <stop offset=".75" stopColor="#c2954e"/><stop offset="1" stopColor="#694725"/>
      </linearGradient>
      <radialGradient id={id + "-glaze"} cx=".37" cy=".26" r=".75">
        <stop stopColor="#fff" stopOpacity=".33"/><stop offset=".62" stopColor="#fff" stopOpacity="0"/>
        <stop offset=".89" stopColor="#21120a" stopOpacity=".13"/><stop offset="1" stopColor="#21120a" stopOpacity=".5"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="33" r="29" fill="#432718" opacity=".55"/>
    <circle cx="32" cy="31" r="29" fill={edge}/>
    <circle cx="32" cy="31" r="26" fill="var(--theme-accent)"/>
    <circle cx="32" cy="31" r="26" fill={glaze}/>
    <circle cx="32" cy="31" r="23.5" stroke={edge} strokeDasharray=".6 3.1" strokeWidth="1.25"/>
    <g transform="translate(9.6 8.6) scale(.7)" strokeWidth="2.7">
      <path d={ink[chapter]} stroke="#24170b" opacity=".58" transform="translate(0 1.6)"/>
      <path d={ink[chapter]} stroke={edge}/>
    </g>
    <path d="M11 20A23 23 0 0 1 32 7" stroke="#fff" strokeWidth="1" opacity=".54"/>
  </>;
}

export const PhotoChapterIcon = memo(function PhotoChapterIcon({ chapter, pack }: {
  chapter: IllustratedChapter; pack: PhotoChapterIconPack;
}) {
  return <svg viewBox="0 0 64 64" width="64" height="64" data-photo-icon={chapter} data-photo-pack={pack}
    fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {pack === "PORCELAIN" ? <PorcelainChapter chapter={chapter}/> : pack === "ETCHING"
      ? <EtchedChapter chapter={chapter}/> : pack === "RELIEF" ? <Enamel chapter={chapter}/> : pack === "CUTOUT"
      ? <g transform="translate(3 3) scale(.9)" fillRule="evenodd">
        <path d={cutout[chapter]} transform="translate(0 1.8)" fill="currentColor" opacity=".22"/>
        <path d={cutout[chapter]} fill="currentColor"/>
      </g>
      : <path d={ink[chapter]} stroke="currentColor" strokeWidth="1.25"/>}
  </svg>;
});
