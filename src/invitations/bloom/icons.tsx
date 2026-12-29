import type { ReactElement } from "react";
import type { EventIconCode } from "@/entities/wedding/model";

type Drawing = Exclude<EventIconCode, "none">;

// The picker also renders these marks outside the invitation's colour scope.
const poppy = "#dc3432";
const cornflower = "#234ac6";

const markers = {
  vows: <>
    <path d="M17 16C6 14 1 28 7 36S25 41 28 31C30 24 24 17 17 16Z"/>
    <path d="M31 17C46 16 48 36 36 40C27 43 18 38 19 29Q19 22 24 20"/>
    <path d="M10 7L17 4L24 8L17 15Z" stroke={poppy} fill={poppy} strokeWidth="2.8"/>
    <path d="M33 10L34 5M40 13L44 10" stroke={poppy} strokeWidth="3.3"/>
  </>,
  welcome: <>
    <path d="M6 17L39 9Q41 23 26 27Q13 30 6 17ZM26 27L29 40M21 43L37 39"/>
    <path d="M15 19L34 15Q29 26 15 19" fill={poppy} stroke={poppy} strokeWidth="2"/>
    <path d="M25 14Q23 3 15 6" strokeWidth="2.5"/>
    <circle cx="13" cy="8" r="5" fill={poppy} stroke="none"/>
  </>,
  dinner: <>
    <path d="M4 13L13 24L16 22Q20 19 18 15L11 7M7 10L13 16M15 22L37 42"/>
    <path d="M8 41L37 8Q46 20 24 27" stroke={poppy}/>
    <path d="M29 33L38 42"/>
  </>,
  dance: <>
    <path d="M17 36L15 12Q25 7 36 6L39 31M16 19L36 13"/>
    <path d="M17 34C17 25 0 34 6 41C9 45 18 41 17 34ZM39 29C38 21 24 27 27 35C30 41 41 35 39 29Z"
      fill={poppy} stroke={poppy} strokeWidth="2.4"/>
    <path d="M5 18L9 21M5 27L9 26M42 13L44 10" strokeWidth="3.3"/>
  </>,
  cake: <>
    <path d="M5 40Q26 43 43 39M9 33L8 16Q24 14 39 16L38 34Q24 36 9 33Z"/>
    <path d="M10 22Q13 28 18 22Q24 29 30 22Q34 28 38 21" stroke={poppy}/>
    <path d="M22 12Q21 5 28 4" strokeWidth="2.8"/>
    <path d="M22 10C14 3 10 14 23 17C36 9 28 3 22 10Z" fill={poppy} stroke="none"/>
  </>,
  photo: <>
    <path d="M5 18L14 17L17 11L27 10L32 15L42 14L44 37Q27 40 6 40Z"/>
    <path d="M7 12L11 11M36 8L37 4M41 10L44 8" stroke={poppy} strokeWidth="3"/>
    <path d="M24 20C12 21 14 37 26 35C37 33 33 18 24 20Z"/>
    <path d="M25 25Q20 25 22 29" stroke={poppy} strokeWidth="3"/>
  </>,
  travel: <>
    <path d="M9 34L4 33L5 24L12 21L18 12L28 11L35 20L42 22L44 31L39 32M19 34L28 33M13 21L35 20M23 13L24 20"/>
    <path d="M14 30C7 31 8 41 15 40S20 29 14 30ZM33 29C26 30 29 41 35 39S40 28 33 29Z" stroke={poppy} fill={poppy} strokeWidth="2"/>
    <path d="M4 12L9 14M10 6L13 9" stroke={poppy} strokeWidth="3"/>
  </>,
  flowers: <>
    <path d="M24 21L23 43M22 40Q9 40 6 29Q16 29 22 40M25 36Q30 26 42 27Q39 36 25 36" strokeWidth="3.5"/>
    <path fill={poppy} fillRule="evenodd" stroke="none"
      d="M19 8C20 0 32 2 31 10C41 7 43 19 35 20C39 29 27 31 24 24C17 32 7 25 13 19C4 18 9 5 19 8ZM20 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z"/>
  </>,
  party: <>
    <path d="M5 42L12 19L29 35L5 42ZM10 29L17 38" strokeWidth="4.1"/>
    <path d="M19 19Q28 4 17 5Q10 10 18 11M27 27Q37 21 42 30" stroke={poppy}/>
    <path d="M25 21C30 14 36 20 37 13C38 8 31 8 33 12Q36 16 43 5" strokeWidth="3.5"/>
    <path d="M38 38L42 40M39 21L43 20M5 9L7 12" stroke={poppy} strokeWidth="3.6"/>
  </>,
  heart: <>
    <path fill={poppy} fillRule="evenodd" stroke="none"
      d="M25 44C15 39 1 24 5 15Q10 4 22 13C28-3 48 6 43 21Q41 31 25 44ZM12 22C7 15 18 12 21 21Q21 25 18 22Q14 17 14 22Q13 24 12 22Z"/>
    <path d="M6 9L3 6M13 6V3M37 37L43 39"/>
  </>,
  neutral: <>
    <path d="M19 6Q21 24 35 25Q22 28 20 42Q17 29 4 26Q19 20 19 6Z" fill={cornflower} strokeWidth="2.5"/>
    <path d="M36 4Q36 10 43 11Q36 13 36 19Q34 13 29 12Q35 10 36 4Z" fill={poppy} stroke={poppy} strokeWidth="2"/>
    <path d="M8 37L5 40M9 16L6 12M34 34L38 39" stroke={poppy} strokeWidth="3.6"/>
  </>,
} satisfies Record<Drawing, ReactElement>;

export function BloomEvent({ icon, size = 44 }: { icon: Drawing; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true"
    fill="none" stroke={cornflower} strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round">
    {markers[icon]}
  </svg>;
}
