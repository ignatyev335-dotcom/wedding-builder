const icons={
  vows:'M17 20a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM29 20a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 12l-5-6 2-2h6l2 2-5 6ZM11 6h10',
  welcome:'M8 3h16c0 7-2 14-8 14S8 10 8 3ZM16 17v11m-5 0h10M9 8h14',
  dinner:'M3 22h26M5 22a11 11 0 1 1 22 0M5 25h22M16 10V7m-2-1h4M9 18q0-2 3-4',
  dance:'M12 23V8l15-4v15M12 12l15-4M12 23a4.5 3.5 -20 1 1-9 3 4.5 3.5 -20 1 1 9-3Zm15-4a4.5 3.5 -20 1 1-9 3 4.5 3.5 -20 1 1 9-3Z',
  cake:'M2 26h28M5 26V15h22v11M9 15V8h14v7M16 7V2M5 18q3.7 6 7.3 0 3.7 6 7.4 0 3.6 6 7.3 0M9 11q3.5 5 7 0 3.5 5 7 0',
  photo:'M3 25V10h7l3-4h6l3 4h7v15ZM22 17a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM24 13h2',
  travel:'M3 23v-6l4-9q9-2 18 0l4 9v6H3ZM7 23v3h3v-3M22 23v3h3v-3M5 15h22M7 19h2m14 0h2m-11 0h4',
  flowers:'M16 28V15m0 11q-9-1-10-8 9 0 10 8Zm0-3q9-1 10-8-9 0-10 8ZM16 15C8 13 10 7 10 5l4 3 2-5 2 5 4-3c0 2 2 8-6 10Z',
  party:'M5 9l2 18 14-7Zm2 9 6 5M18 11Q16 3 22 3m-1 11q7-5 9-1M10 6V2M27 6l-3 3',
  heart:'M16 27C-12 10 8-2 16 11 24-2 44 10 16 27Z',
  neutral:'M14 5q0 11 10 11-10 0-10 11 0-11-10-11Q14 16 14 5ZM24 3v7m-3.5-3.5h7',
  call:'M9 4 5 6q-3 5 6 15t15 5l2-4-7-5-3 4q-5-2-7-8l3-3-5-6ZM19 5q7 1 8 8m-8-4q3 0 4 4',
  letter:'M3 7h26v18H3zM4 8l12 10L28 8M4 24l8-9m16 9-8-9'
};
// Optical squares fitted to the actual path bounds, not to the drawing canvas.
const iconBoxes={
  vows:'.5 0 31 31',welcome:'1 .5 30 30',dinner:'.5 0 31 31',dance:'.5 1.66 29 29',
  cake:'-1 -3 34 34',photo:'.5 0 31 31',travel:'.5 1 31 31',flowers:'1 .5 30 30',
  party:'2.5 -.5 30 30',heart:'-1.5 -1.25 35 35',neutral:'1.25 .5 29 29',
  call:'1.63 1.33 29 29',letter:'.5 .5 31 31'
};

export function motif(key:keyof typeof icons) {
  return <svg viewBox={iconBoxes[key]} fill="none" stroke="currentColor" strokeWidth="1.55"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[key]}/></svg>;
}
