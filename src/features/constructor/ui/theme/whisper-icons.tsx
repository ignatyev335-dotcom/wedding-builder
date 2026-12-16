import s from "./whisper.module.css";

const lines = {
  arrival: "M5 10h14l2 11H3l2-11ZM8 10V7a4 4 0 0 1 8 0v3M5 18h14m-9-5v2m4-2v2",
  rings: "M13 16a5 5 0 1 1-3.5-6.8M11 13a5 5 0 1 1 3.5 6.8M7 9 5 6l2-3h4l2 3-2 2M5 6h8",
  camera: "M3 8h4l2-3h6l2 3h4v12H3V8Zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm2-3h1",
  dinner: "M5 3c-3 5-2 8 1 9 3 0 4-4 3-8L5 3Zm1 9-2 8m-2-1 5 1M16 4c-1 4 0 8 3 8 3-1 4-4 1-9l-4 1Zm3 8 2 8m-3 0 5-1",
  dance: "M10 19V5l10-2v13M10 8l10-2m-10 13c-1.6-2-6-.7-6 2 0 2 6 1 6-2Zm10-3c-1.6-2-6-.7-6 2 0 2 6 1 6-2Z",
  spark: "M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3M12 10l2 2-2 2-2-2 2-2Z",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 6v6l4 2m-4-10v1m0 14v1M4 12h1m14 0h1",
  map: "M12 22c1-1 6.5-6.8 6.5-12a6.5 6.5 0 1 0-13 0c0 5.2 5.5 11 6.5 12Zm2.6-12a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0Z",
  dress: "M11 6c-2-3 3-4 3-1 0 1-2 2-2 3l9 5c1 1 0 2-1 2H4c-1 0-2-1-1-2l9-5m-6 9h12",
  shuttle: "M5 17V6l2-2h10l2 2v11H5Zm0-7h14m-11 4h1m6 0h1m-8 3v3m8-3v3M3 11V8m18 3V8",
  gift: "M4 10h16v11H4V10ZM3 7h18v3H3V7Zm9 0v14m0-14c-6 0-8-4-4-4 3 0 4 4 4 4Zm0 0c6 0 8-4 4-4-3 0-4 4-4 4Z",
  note: "M3 6h18v13H3V6Zm0 .5 9 7 9-7m-18 12 6-6m12 6-6-6",
  faq: "M3 4h18v13h-9l-5 4v-4H3V4Zm7 5c0-3 5-3 5 0 0 2-3 2-3 4m0 2v.1",
} as const;
type Icon = keyof typeof lines;

export function WhisperIcon({ name }: { name: Icon }) {
  return <svg className={s.lineIcon} data-whisper-icon={name} aria-hidden="true" focusable="false"
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.12" strokeLinecap="round" strokeLinejoin="round">
    <path d={lines[name]}/>
  </svg>;
}

const chapterIcon = {
  COUNTDOWN: "clock", MAP: "map", DRESS_CODE: "dress", TRANSFER: "shuttle",
  WISHLIST: "gift", COORDINATOR: "note", FAQ: "faq", RSVP: "note", GALLERY: "camera", POST_WEDDING: "spark",
} as const satisfies Record<string, Icon>;

export function WhisperChapterIcon({ chapter }: { chapter: string }) {
  const name = chapterIcon[chapter as keyof typeof chapterIcon];
  return name ? <WhisperIcon name={name}/> : null;
}

export function WhisperMoment({ title }: { title: string }) {
  const titleKey = title.toLowerCase();
  const pattern: [RegExp, Icon][] = [
    [/фот|photo|拍照/, "camera"], [/церемон|кольц|клятв|ceremony|仪式/, "rings"],
    [/ужин|обед|банкет|торт|dinn|cake|晚宴/, "dinner"], [/танц|музык|вальс|dance|music|舞/, "dance"],
    [/сбор|встреч|гостей|arrival|welcome|迎宾/, "arrival"], [/финал|фейервер|салют|firework|final|烟花/, "spark"],
  ];
  return <WhisperIcon name={pattern.find(([regex]) => regex.test(titleKey))?.[1] ?? "clock"}/>;
}
