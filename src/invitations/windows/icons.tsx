import type { ReactElement } from "react";
import type { EventIconCode } from "@/entities/wedding/model";

type Mark = Exclude<EventIconCode, "none">;

function Star({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${scale})`} stroke="none" fill="currentColor"
    d="M0-5Q.65-.65 4 0Q.65.65 0 5Q-.65.65-4 0Q-.65-.65 0-5Z"/>;
}

const signs = {
  welcome: <>
    <path d="M4.5 10.5h22c-1 6-5.3 9-11 9s-10-3-11-9ZM15.5 19.5v5c0 3-2.5 4-5.5 4.5h11c-3-.5-5.5-1.5-5.5-4.5M7 14c6 2 11-2 17 0"/>
    <Star x={24} y={5} scale={.8}/>
    <circle cx="13" cy="5.5" r="1.25"/>
    <circle cx="18" cy="7" r=".9" fill="currentColor" stroke="none"/>
  </>,
  vows: <>
    <path d="M15.1 11.3a8.5 8.5 0 1 0 3.4 2.9M19.1 26.8a8.5 8.5 0 1 0-3.7-3.1"/>
    <path d="m23 10-4-4 2-2.5h4L27 6Z"/>
    <Star x={7} y={5} scale={.72}/>
  </>,
  dinner: <>
    <path d="M4.5 22a12.5 12.5 0 0 1 25 0M2 22h30l-4 4H6ZM17 26v3m-6 0h12M9 18a9 9 0 0 1 4-4"/>
    <circle cx="17" cy="7" r="2.25"/>
    <Star x={27} y={7} scale={.88}/>
  </>,
  dance: <>
    <path d="M13.5 25V9c5 0 9-5 14-5v17m-14-7c5 0 9-5 14-5"/>
    <path fill="currentColor" stroke="none" d="M14.2 24c0 6-10 8.5-10 3 0-4 6.2-6.5 10-4ZM28.2 20c0 6-10 8.5-10 3 0-4 6.2-6.5 10-4Z"/>
    <Star x={6.5} y={12}/>
    <Star x={26} y={28} scale={.68}/>
  </>,
  cake: <>
    <path d="M3 26h28M6 26v-7a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v7M10 17v-5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5M6 20q3.7 5 7.3 0 3.7 5 7.4 0 3.6 5 7.3 0M17 26v4m-5 0h10"/>
    <path fill="currentColor" stroke="none" d="M17 8c-5-1-1.5-4 0-7 1.5 3 5 6 0 7Z"/>
    <Star x={28} y={7} scale={.75}/>
  </>,
  photo: <>
    <path d="M25 10h-3l-2-4h-7l-2 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h21a3 3 0 0 0 3-3V13M6 7h2M7 14h1"/>
    <circle cx="16.5" cy="18.5" r="6"/>
    <path d="M13.5 18.5a3 3 0 0 1 3-3"/>
    <Star x={28.5} y={7}/>
  </>,
  travel: <>
    <path d="m7 15 2-6q1-3 8-3t8 3l2 6M4 23v-4q0-5 5-4l8 1 8-1q5-1 5 4v4M3 24h28M6 24v4h4v-4m14 0v4h4v-4M14 20h6"/>
    <circle cx="8.5" cy="19.5" r="1.75" fill="currentColor" stroke="none"/>
    <circle cx="25.5" cy="19.5" r="1.75" fill="currentColor" stroke="none"/>
    <Star x={5} y={7} scale={.7}/>
  </>,
  flowers: <>
    <path d="M17 24V12M13 4l4 2 4-2c1 10-9 10-8 0ZM17 24l-7-7m0 0q-6 1-7-7 8 1 7 7ZM17 24l7-7m0 0q6 1 7-7-8 1-7 7ZM17 24q-8-4-8 0t8 0q8-4 8 0t-8 0Zm-3 6 3-6 3 6"/>
    <Star x={26} y={5.5} scale={.72}/>
  </>,
  party: <>
    <path d="M3 29v-7l5-4 5 4v7m0-4 8-5 4 3 6-3v9M8 18v-5m0 11v2m10-1v2m4-2v2m5-2v2M12 9l2 1m1-6 1.5 2M22 3l-.5 2.5M29 6l-3 2m4 6-3-1m-12 2-2 2m11-1 1 1.5"/>
    <Star x={20} y={11} scale={1.16}/>
  </>,
  heart: <>
    <path d="M17 29C13 25 3 19 3 12c0-9 10-10 14-3 4-7 14-6 14 3 0 7-10 13-14 17Z"/>
    <path d="M17 29c0-9-10-10-10-15 0-4 6-4 5 0m5 15c0-9 10-10 10-15 0-4-6-4-5 0"/>
    <Star x={17} y={16} scale={.8}/>
  </>,
  neutral: <>
    <path d="M16 4A13 13 0 1 0 30 20 12 12 0 0 1 16 4Z"/>
    <Star x={22.5} y={9.5} scale={1.09}/>
    <Star x={29} y={6} scale={.6}/>
    <Star x={5} y={5} scale={.67}/>
  </>,
} satisfies Record<Mark, ReactElement>;

export function WindowsEvent({ icon, size }: { icon: Mark; size: number }) {
  return <svg width={size} height={size} viewBox="0 0 34 34" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {signs[icon]}
  </svg>;
}
