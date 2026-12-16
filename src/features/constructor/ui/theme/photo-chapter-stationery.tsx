import type { IllustratedChapter } from "./chapters";

// Borrow the brushwork of decorated porcelain, not its fixed cobalt palette.
// The glaze stays light and the blue painting takes a hint of the couple's accent.
const cobalt = "color-mix(in srgb, #23466c 57%, var(--theme-accent,#416182))";
const porcelain = {
  WELCOME: {
    line: "M32 40a10 10 0 1 1-3-15m6 1a10 10 0 1 1-3 15m-4-12a6 6 0 0 0 0 9m8-1a6 6 0 0 0 0-9M23 23l-5-5 5-5h7l5 5-5 5z",
    color: "M18 18h17M24 13l-2 5 4 5m4-10 1 5-4 5",
  },
  GALLERY: {
    line: "M16 19h32v27H16zM16 39l8-8 7 6 7-11 10 13M21 45h22M19 22h26",
    color: "M22 27a2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0-5.6 0M17 39l7-7 7 6 7-11 9 12",
  },
  COUNTDOWN: {
    line: "M20 17h24m-24 30h24M23 17v6c0 3 6 7 9 9-3 2-9 5-9 9v6m18-30v6c0 3-6 7-9 9 3 2 9 5 9 9v6M20 13h24m-24 38h24",
    color: "M24 24h16m-14 17 6-5 6 5H26z",
  },
  TIMELINE: {
    line: "M18 22l13 3-4 12q-2 4-6 3t-5-6l2-12Zm6 18-3 9m-5-1 10 3M35 21l13-4 3 12q1 5-4 6t-7-3l-5-11Zm9 14 4 12m-5 2 10-3",
    color: "M18 29l11 1m10-3 11-2M32 17l-3-4m6 3 1-4",
  },
  DRESS_CODE: {
    line: "M23 14h4q0 5 5 5t5-5h4l-3 14c5 5 6 13 12 18-10 6-26 6-36 0 6-5 7-13 12-18zM26 27h12m-8 3-5 17m9-17 5 17",
    color: "M27 29q4 5 5 5t5-5m-6 5-3 6m5-6 3 6",
  },
  MAP: {
    line: "M14 47h36m-33 0V29h9m21 18V29h-9M26 47V28a6 6 0 1 1 12 0v19M23 24q9-13 18 0m-9-9v-3m-12 20v7m24-7v7M26 41h12",
    color: "M21 26q10-2 11-10 1 8 11 10",
  },
  TRANSFER: {
    line: "M18 40h-4V29l5-3 4-6h17l6 8 4 2v10h-4m-21 0h15M19 27h27M32 20v7m-13 7h3m20 0h4M17 40a4 4 0 1 0 8 0 4 4 0 0 0-8 0m22 0a4 4 0 1 0 8 0 4 4 0 0 0-8 0",
    color: "M26 33h11v4H26z",
  },
  WISHLIST: {
    line: "M16 25h32v7H16zM19 32h26v16H19zM29 25v23m6-23v23M32 25C21 25 17 20 21 17q4-3 11 8c5-7 9-11 12-7s-3 7-12 7",
    color: "M24 36l1 1m14 5 1 1m-15-1 1 1m13-7 1-1",
  },
  COORDINATOR: {
    line: "M17 25l4-7q1-2 4-1l6 5q2 2 0 4l-4 4q3 6 10 8l3-4q2-2 4 0l6 5q1 2-1 4l-6 5c-10 0-24-11-26-23ZM35 17q9 0 13 9m-11-3q3 0 5 5",
    color: "M20 24l5 6m13 11 6 3",
  },
  FAQ: {
    line: "M16 20q10-3 16 4 6-7 16-4v24q-10-2-16 4-6-6-16-4zM32 24v24M21 25q4-1 7 3m-7 3q4-1 7 3m-7 3q4-1 7 3m8-12q3-4 7-3m-7 9q3-4 7-3m-7 9q3-4 7-3",
    color: "M39 19v13l3-2 2 1V19z",
  },
  RSVP: {
    line: "M15 25h34v23H15zM15 25l17 14 17-14m-34 23 10-10m24 10L39 38M17 25l15-9 15 9",
    color: "M32 34c-10-6-4-12 0-8 4-4 10 2 0 8z",
  },
  POST_WEDDING: {
    line: "M32 32c-11-6-10-10-9-12 3-4 7-1 9 1 2-2 6-5 9-1 1 2 2 6-9 12zm0 0v17M20 36q11 0 12 10m12-10q-11 0-12 10M27 47l9-2m-5 5 6-4",
    color: "M20 36q6-2 10 8-9-2-10-8m24 0q-6-2-10 8 9-2 10-8",
  },
} satisfies Record<IllustratedChapter, { line: string; color: string }>;

const tile = "M18 5h28l4 4 6 2 2 6 3 4v22l-3 4-2 6-6 2-4 4H18l-4-4-6-2-2-6-3-4V21l3-4 2-6 6-2Z";
const wreath = "M10 28q4 2 4 5-4 0-4-5m-1 8q5 1 7 6-5-1-7-6M54 28q-4 2-4 5 4 0 4-5m1 8q-5 1-7 6 5-1 7-6";

export function PorcelainChapter({ chapter }: { chapter: IllustratedChapter }) {
  const { line, color } = porcelain[chapter];
  return <>
    <path d={tile} fill="#293d5024" transform="translate(0 1.8)"/>
    <path d={tile} fill="#fffcf6" stroke={cobalt} strokeWidth=".95" strokeOpacity=".53"/>
    <path d={tile} fill="none" stroke={cobalt} strokeWidth="1.45" strokeOpacity=".8"
      transform="translate(2.56 2.56) scale(.92)"/>
    <path d="M22 10h20M22 54h20" stroke="#fff" strokeWidth="1.3"/>
    <path d={wreath} fill={cobalt} opacity=".35"/>
    <path d={color} fill={cobalt} fillOpacity=".22" stroke={cobalt} strokeOpacity=".7" strokeWidth="1.1"/>
    <path d={line} className="porcelain-motif" stroke={cobalt} strokeWidth="2.15"/>
  </>;
}

// Each woodcut is a broader drawing, with its own etched tonal strokes
// instead of a plate or another recolored version of the thin ink set.
const intaglio = {
  WELCOME: {
    line: "M23 22q-9 1-10 11c0 7 6 12 13 11 5-1 9-4 10-8m-8-12 2-5 5-5h7l5 5-2 5m-15 1q-3 5-1 12 3 9 12 8c7 0 13-7 12-14-1-4-2-6-6-8M15 37q4 5 11 4m8-6q1 7 7 7m-6-23h12",
    hatch: "M15 32l3-5m-2 8 5-8m-3 10 4-6m17 6 4-6m-2 9 5-9m-1 8 5-8",
  },
  GALLERY: {
    line: "M13 18h38v28H13zM16 43l9-9 5 3 10-13 8 12v7zm9-16a3 3 0 1 0 0-6 3 3 0 0 0 0 6m-7 22h28",
    hatch: "M20 42l6-6m-2 6 4-4m5 4 8-12m-4 12 6-9m-2 9 4-7m0 7 2-4",
  },
  COUNTDOWN: {
    line: "M33 18c-9 0-15 6-15 14a15 15 0 0 0 15 15 15 15 0 0 0 15-15c0-8-6-14-15-14zm0-1v-5m-5 0h10m-5 12v9l6 4m-17-5h2m17 0h3m-11 8v3m-14 1 3-3m20 2 4 4",
    hatch: "M21 28l5-7m-5 11 7-10m-6 14 3-4m15-8 4 5m-6 11 4-5m-2 7 5-7",
  },
  TIMELINE: {
    line: "M26 14H13v15c0 5 3 9 7 9s6-4 6-9zm-6 24v10m-6 0h12m12-33 13 2-3 14c-1 5-4 8-8 7-4-1-6-5-5-10zm3 23-2 10m-6-1 12 3M15 25h9m13 0 11 3M30 22v-6m2 6 3-5",
    hatch: "M16 29l4-4m-4 8 7-7m-5 10 6-6m14 1 4-4m-4 7 8-6m-5 8 5-4",
  },
  DRESS_CODE: {
    line: "M25 14l-2 9 4 6q-5 9-13 16c7 4 26 6 36 0-8-6-11-12-13-16l5-6-3-9c-2 2-4 6-7 6s-6-4-7-6zm2 15h10m-9 6q-1 7-5 11m9-11v13m5-13q2 7 7 11",
    hatch: "M17 45l7-8m-4 9 5-5m1 6 4-6m3 7 3-4m3 3 3-3m2 2 3-2",
  },
  MAP: {
    line: "M14 43h36m-34 0V26l7-6 7 6v17m0 0V28l9-8 9 8v15m-27 0V32h4v11m11 0V31h6v12m-24 4h27M23 18v-4m16 4v-4",
    hatch: "M16 33l4-4m-4 8 4-4m-4 8 4-4m7-7 2-2m-2 7 2-2m13-4 3-3m-3 8 4-4m-3 8 4-4",
  },
  TRANSFER: {
    line: "M13 39v-9l5-3 6-8h14l8 8 5 3v9h-5m-23 0h16M17 28h30m-15-9v9m-9 8a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9m16 0a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9m-14-3h12",
    hatch: "M15 35l5-5m5 9 4-4m1 4 4-4m2 4 3-4m5-3 2-2m0 5 3-3",
  },
  WISHLIST: {
    line: "M16 24h32v7H16zM19 31h26v15H19zM29 24v22m6-22v22M32 24c-9 0-17-8-10-8 4 0 8 5 10 8 3-3 8-8 12-8 6 3-3 8-12 8m-4 21-4 3m12-3 4 3",
    hatch: "M20 38l7-6m-7 10 7-6m-5 9 5-5m10-2 6-6m-6 10 6-6m-4 9 4-5",
  },
  COORDINATOR: {
    line: "M14 24l5-7 8 5-3 8q3 7 11 9l7-5 7 6-6 7c-13 0-26-10-29-23ZM34 18q11 1 14 13m-13-8q6 1 8 7M14 24l9 5m13 11 6 6",
    hatch: "M16 26l3-6m-2 11 4-10m-2 13 4-7m16 13 3-5m-1 7 4-5m-1 7 3-5",
  },
  FAQ: {
    line: "M14 20q10-2 18 4 8-6 18-4v23q-10-1-18 4-8-5-18-4zM32 24v23M18 25q6 0 10 4m-10 2q6 0 10 4m-10 2q6 0 10 4m8-12q5-4 10-4m-10 10q5-4 10-4m-10 10q5-4 10-4",
    hatch: "M17 45l4-3m0 4 4-3m0 4 4-2m10 1 4-4m0 3 4-3",
  },
  RSVP: {
    line: "M14 20h36v25H14zM14 20l18 15 18-15M14 45l12-10m24 10L38 35m-15 5h18M32 32c-9-5-4-10 0-6 4-4 9 1 0 6z",
    hatch: "M17 34l4-5m-4 9 6-7m-5 10 7-8m14 3 6-7m-3 9 5-5m-3 7 4-4",
  },
  POST_WEDDING: {
    line: "M32 46C27 42 17 35 17 27c0-9 11-13 15-6 4-7 15-3 15 6 0 8-10 15-15 19zM21 29q-1-8 6-8m16 9q-3 5-8 8M28 34l4 4m-3 7 3 5 3-5",
    hatch: "M19 30l4-7m-3 12 3-5m-1 7 3-4m-1 6 3-3m13 2 5-7m-9 11 6-7m-10 10 4-6",
  },
} satisfies Record<IllustratedChapter, { line: string; hatch: string }>;

export function EtchedChapter({ chapter }: { chapter: IllustratedChapter }) {
  const { line, hatch } = intaglio[chapter];
  return <g stroke="currentColor">
    <path d="M11 21q-6 4-7 10 5 1 7 6M53 21q6 4 7 10-5 1-7 6M11 49q8 6 17 5m25-5q-8 6-17 5M30 53l2 3 2-3-2-3z"
      strokeWidth="1.45" opacity=".69"/>
    <path d="M8 28l1 3m-3 4 3 1m47-8-1 3m3 4-3 1M22 51l2 1m18-1-2 1" strokeWidth="1" opacity=".66"/>
    <path d={hatch} strokeWidth="1.12" opacity=".57"/>
    <path d={line} className="etching-motif" stroke="currentColor" strokeWidth="1.82"/>
  </g>;
}
