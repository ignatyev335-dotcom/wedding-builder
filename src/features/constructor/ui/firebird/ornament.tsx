const signs = {
  crown: "M5 10 12 16 16 5 20 16 27 10 24 24H8ZM8 20H24M14 16l2-3 2 3-2 2Z",
  rings: "M20 17a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm8 0a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 3V7M10 4l2 3M22 4l-2 3",
  toast: "M7 4h18c0 12-6 14-9 14S7 16 7 4ZM7 9q5-2 9 0t9 0M16 18v9m-6 0h12M13 21l3 2 3-2",
  feast: "M3 23h26M5 20a11 11 0 0 1 22 0ZM16 9a2 2 0 1 0-1 0M9 17q1-3 4-4M7 26h18",
  song: "M12 22V8l14-4v15M12 12l14-4M12 22a4 3 0 1 1-8 0 4 3 0 1 1 8 0ZM26 19a4 3 0 1 1-8 0 4 3 0 1 1 8 0Z",
  cake: "M3 26h26M5 26V15h22v11M8 15V9h16v6M16 9V4M5 18q3 6 6 0 5 7 10 0 3 6 6 0M13 5l3-3 3 3",
  house: "M3 16 16 3l13 13M6 13v15h20V13M10 28V17h12v11M16 17v11M16 9l2 2-2 2-2-2Z",
  letter: "M3 7h26v18H3zM3 7l13 11L29 7M3 25l9-10m17 10-9-10",
  bloom: "M16 23C-6 15 5 4 12 13 6 1 26 1 20 13 27 4 38 15 16 23ZM16 13v15M5 23q0 5 11 5m11-5q0 5-11 5",
  sun: "M16 1l3 11 10-4-7 8 7 8-10-4-3 11-3-11-10 4 7-8-7-8 10 4Z",
};
export function Mark({ kind }: {kind:keyof typeof signs}) {
  return <svg viewBox="0 0 32 32" width="36" height="36" fill="none" stroke="currentColor"
    strokeWidth="1.45" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={signs[kind]}/></svg>;
}

export function Moment({title}:{title:string}) {
  const match = /кольц|церемон|клятв|регистрац|rings|ceremony|仪式/i.test(title) ? "rings"
    : /танц|танец|дискотек|dance|舞/i.test(title) ? "song"
    : /торт|cake|蛋糕/i.test(title) ? "cake"
    : /ужин|стол|банкет|пир|dinner|宴/i.test(title) ? "feast"
    : /сбор|привет|встреч|бокал|welcome|迎/i.test(title) ? "toast" : "sun";
  return <Mark kind={match}/>;
}

export function Vine() {
  return <svg viewBox="0 0 220 32" width="220" height="32" fill="currentColor" aria-hidden="true">
    {[false,true].map(flip=><g key={String(flip)} transform={flip ? "translate(220 0) scale(-1 1)" : undefined}>
      <path d="M1 18Q38 5 63 17T99 16M50 12C38 -5 22 11 34 12M78 21Q73 8 88 8" fill="none" stroke="currentColor"/>
      <path d="M50 14Q72 15 70 3Q59 3 50 14M34 12Q22 12 19 24Q29 24 34 12M69 19Q55 15 52 28Q63 30 69 19M80 14Q94 4 98 11Q92 20 80 14"/>
      <circle cx="42" cy="21" r="3"/><circle cx="87" cy="6" r="2.4"/>
    </g>)}
    <path d="M110 1L113 12L121 16L113 20L110 31L107 20L99 16L107 12Z"/>
  </svg>;
}
