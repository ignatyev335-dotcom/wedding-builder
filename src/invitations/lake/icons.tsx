import type { ReactElement } from "react";
import type { EventIconCode } from "@/entities/wedding/model";

type Drawing = Exclude<EventIconCode, "none">;

function Glint({ x, y }: { x: number; y: number }) {
  return <path transform={"translate(" + x + " " + y + ")"} stroke="none" fill="currentColor"
    d="M0-5Q.5-.6 4-.1Q.6.3 0 5Q-.6.3-4-.1Q-.5-.6 0-5Z"/>;
}

const etchings = {
  vows: <>
    <circle cx="17.5" cy="27.5" r="13"/>
    <path d="M26 15.3a13 13 0 1 1-4 2.4M15 14.6 10 9l3-3h9l3 3-5 5.6"/>
    <path strokeWidth="1.1" d="M10 9h15m-9-3-1 3 2.5 5L20 9l-1-3M8 28q.6 8 9 9M24 34q5 6 13 1"/>
    <Glint x={37} y={9}/>
  </>,
  welcome: <>
    <path d="M7 15c0 12 9 12 13 15v9q0 2-8 3h20q-8-1-8-3v-9c4-3 13-3 13-15Z"/>
    <path strokeWidth="1.15" d="M8 19q8-2 15 0t13 0m-23 2q2 3 7 4M22 30v5"/>
    <circle cx="16" cy="9" r="2"/><circle cx="25" cy="6" r="1" fill="currentColor"/>
    <Glint x={39} y={9}/>
  </>,
  dinner: <>
    <path d="M7 31a17 17 0 0 1 34 0M3 31h42l-6 6H9Z"/>
    <path strokeWidth="1.15" d="M11 27q1-6 9-9m-6 9 1-2m16-6q4 2 6 9M8 33.5h23"/>
    <circle cx="24" cy="11" r="3"/>
    <Glint x={39} y={11}/>
  </>,
  dance: <>
    <path d="M18 33V11l20-5v22m0-15-20 5"/>
    <path strokeWidth="1.1" d="M21 13.5 35 10M5 22q4-3 9-3M4 26q6-3 10-3m9 2 10-2m-10 6 6-1"/>
    <g fill="currentColor" fillOpacity=".16" transform="rotate(-24 24 24)">
      <ellipse cx="9.3" cy="31" rx="6.8" ry="4.3"/>
      <ellipse cx="29.7" cy="34.5" rx="6.8" ry="4.3"/>
    </g>
    <Glint x={8} y={10}/>
  </>,
  cake: <>
    <path d="M4 40h40M8 40V26q0-2 2-2h28q2 0 2 2v14M14 24V15q0-2 2-2h16q2 0 2 2v9M24 13v-3"/>
    <path d="M24 10q-5-2 0-7 5 5 0 7Z" fill="currentColor"/>
    <path strokeWidth="1.25" d="M8 28q4 9 8 0 4 9 8 0 4 9 8 0 4 9 8 0M14 16q5 8 10 0 5 8 10 0M8 37h24m3 0h2"/>
    <Glint x={40} y={12}/>
  </>,
  photo: <>
    <path d="M8 14h6l4-6h12l4 6h6q4 0 4 4v17q0 4-4 4H8q-4 0-4-4V18q0-4 4-4ZM8 14v-3h4v3"/>
    <circle cx="24" cy="26.5" r="9.5"/>
    <path strokeWidth="1.15" d="M4 21h12m16 0h12M4 34h14m12 0h14M21 11h6m-9 16q0-6 7-7m0 13 3-2"/>
    <Glint x={39} y={8}/>
  </>,
  travel: <>
    <path d="M11 35H6q-2 0-2-2v-6q0-3 3-4l5-2 6-9q1-1 4-1h7q3 0 4 2l5 8 4 2q2 1 2 3v7q0 2-2 2h-4M19 35h11M12 21h26m-13-10v10"/>
    <circle cx="15" cy="35" r="4.5"/><circle cx="34" cy="35" r="4.5"/>
    <path strokeWidth="1.1" d="M22 25h-3M5 27h5m29 0h4M7 30h5m6 0h13M19 15l-2 3"/>
    <Glint x={8} y={12}/>
  </>,
  flowers: <>
    <path d="M24 34Q8 34 4 20q10 0 15 5M24 34q16 0 20-14-10 0-15 5M24 34Q12 24 24 7q12 17 0 27ZM11 21l-1-9q6 1 10 7m17 2 1-9q-6 1-10 7"/>
    <path strokeWidth="1.15" d="M24 17v11M12 25l5 4m19-4-5 4M6 36h11m13 0h12m-27 4h16"/>
    <Glint x={35} y={6}/>
  </>,
  party: <>
    <path d="M21 41q9-22-9-31m12 20q4-14 16-14M19 28q-6-10-15-5m25 2q9-3 13 6M18 31q-6-2-10 6M24 18q-2-8 6-12"/>
    <path strokeWidth="1.15" d="M19 22q-5-6-11-6M29 30q6-1 9 5M10 27l2 .2M29 16l3-4M16 8l2 2"/>
    <Glint x={38} y={8}/><Glint x={32} y={39}/><Glint x={7} y={9}/>
  </>,
  heart: <>
    <path d="M24 38C15 30 5 24 5 15 5 5 18 2 24 13 30 2 43 5 43 15 43 24 33 30 24 38Z"/>
    <path strokeWidth="1.15" d="M9 17q-1-6 5-7m-3 11 2 2m25-3q-2 5-11 11M5 37q4-2 11-2m16 0q7 0 11 2M12 40q11 2 24 0"/>
    <Glint x={33} y={16}/>
  </>,
  neutral: <>
    <path d="M22 4C24 19 24 20 39 22 24 24 24 25 22 40 20 25 20 24 5 22 20 20 20 19 22 4Z"/>
    <path strokeWidth="1.15" d="M22 20v5m-2-3h4M9 37l4-5m-3-22 4 4m18 16 6 6"/>
    <Glint x={36} y={10}/><Glint x={31} y={40}/>
  </>,
} satisfies Record<Drawing, ReactElement>;

export function LakeEvent({ icon, size = 34 }: { icon: Drawing; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {etchings[icon]}
  </svg>;
}
