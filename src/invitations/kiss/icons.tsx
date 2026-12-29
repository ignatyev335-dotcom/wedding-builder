import type { ReactElement } from "react";
import type { EventIconCode } from "@/entities/wedding/model";

type Mark = Exclude<EventIconCode, "none">;

// The stamps also appear outside the invitation in the studio picker.
// Only the brush ink follows the editable foreground of the event.
const red = "#ce281c", pink = "#ffb7c6", paper = "#fff1d6";
const stamps = {
  vows: <>
    <path fill={pink} fillRule="evenodd" d="M37 24C46 45 14 60 6 39C-2 17 26 6 37 24ZM30 27C23 14 7 22 12 36C18 51 36 39 30 27Z"/>
    <path fill={red} fillRule="evenodd" d="M57 30C67 54 34 66 25 46C14 21 47 7 57 30ZM50 32C42 18 24 30 31 43C38 57 58 45 50 32Z"/>
    <path d="M28 25Q36 35 25 41L30 46Q44 37 35 22" fill={pink}/>
    <path d="M37 22 27 13 32 6 42 5 48 10Z" fill={red}/>
    <path d="M11 14 8 8M18 11 19 5M52 17 59 12"/>
  </>,
  welcome: <>
    <path d="M21 56 26 32M10 55Q19 53 33 60" fill="none" strokeWidth="5"/>
    <path d="M9 10 54 20C45 47 7 40 9 10Z"/>
    <path d="M13 20Q21 27 46 23C36 41 16 34 13 20Z" fill={pink} stroke="none"/>
    <path d="M43 7 28 28" strokeWidth="3"/>
    <circle cx="40" cy="12" r="7" fill={red} strokeWidth="3"/>
    <path d="M13 20Q30 27 47 22" fill="none" strokeWidth="2.5"/>
    <path d="M49 32 56 33M45 37 49 43" stroke={red}/>
  </>,
  dinner: <>
    <path d="M6 45C3 8 48 5 53 39Z" fill={pink}/>
    <path d="M13 36Q13 24 24 21Q18 26 13 36" stroke={paper} strokeWidth="3.5"/>
    <path d="M3 45 60 39 54 49 12 53Z" />
    <path d="M19 54 43 52 38 58 23 59Z" fill="currentColor" stroke="none"/>
    <path d="M24 15C13 13 19 3 26 9C31 1 39 10 29 15Z" fill={red} strokeWidth="3"/>
    <path d="M41 15 46 8M47 19 57 15M51 25 58 26" stroke={red}/>
  </>,
  dance: <>
    <path fill="currentColor" d="M39 37C44 64 6 68 5 41C3 20 34 12 39 37Z"/>
    <circle cx="22" cy="39" r="7.5" fill={pink} stroke="none"/>
    <path d="M10 40Q9 30 20 27M25 51Q32 49 33 41" fill="none" stroke={paper} strokeWidth="2.5"/>
    <path d="M44 34 39 11 55 5 58 17 49 19 53 35C58 47 37 50 36 41C35 36 41 34 44 34Z" fill={red} strokeWidth="3.5"/>
    <path d="M13 18 8 12M21 15 22 6M28 17 32 13" stroke={red}/>
  </>,
  cake: <>
    <path d="M10 27 8 51Q32 59 58 51L55 29Z"/>
    <path d="M9 37Q29 43 56 37L57 44Q31 50 9 43Z" fill={pink} strokeWidth="3"/>
    <path d="M9 24 39 14Q55 17 56 27C57 32 49 38 44 30Q38 38 31 31C26 37 18 36 17 30C10 35 3 28 9 24Z" fill={pink}/>
    <circle cx="32" cy="18" r="7" fill={red} strokeWidth="3"/>
    <path d="M32 13Q33 5 42 4M4 55Q30 61 60 55" fill="none"/>
  </>,
  photo: <>
    <path d="M5 18 18 17 20 10 32 9 37 15 56 13 60 50 9 56Z" fill={pink}/>
    <path d="M7 29 57 24M10 48 57 44" fill="none" strokeWidth="3"/>
    <circle cx="32" cy="36" r="14"/>
    <path d="M39 34C41 46 24 49 23 36C22 25 38 24 39 34Z" fill="currentColor" stroke="none"/>
    <circle cx="29" cy="33" r="3" fill={paper} stroke="none"/>
    <path d="M45 3 49 10 57 4 54 13 62 16 53 19 53 28 46 21 38 26 41 17 34 11 43 11Z" fill={red} strokeWidth="2.5"/>
  </>,
  travel: <>
    <path d="M14 30Q17 10 33 12Q42 11 49 27Q60 28 59 45L7 48Q3 35 14 30Z" fill={red}/>
    <path d="M18 30Q24 9 38 18Q44 21 45 28Z" strokeWidth="3"/>
    <path d="M32 17 33 29M5 19 11 19M3 25 8 25M53 36 58 36" fill="none" strokeWidth="3"/>
    <circle cx="18" cy="46" r="8" fill="currentColor"/>
    <circle cx="48" cy="44" r="8" fill="currentColor"/>
    <path stroke={paper} d="M17 46H18M47 44H48"/>
  </>,
  flowers: <>
    <path d="M17 59Q39 42 43 20M29 47Q7 50 5 31Q20 34 29 47M32 42Q45 30 57 33Q52 48 32 42Z" fill="currentColor"/>
    <path d="M34 22Q20 32 19 17Q21 8 31 12C30 2 47 1 45 13Q57 5 59 18Q58 27 47 24C54 34 37 41 37 27Q27 37 25 25Z" fill={red} strokeWidth="3.5"/>
    <circle cx="39" cy="19" r="6" fill={pink} strokeWidth="3"/>
    <path d="M26 50C6 56 13 34 26 50C42 43 42 61 26 50Z" fill={pink} strokeWidth="3"/>
  </>,
  party: <>
    <path d="M5 58 16 19 45 47Z" fill={pink}/>
    <path d="M9 43 12 34 28 51 19 54Z" fill={red} stroke="none"/>
    <path d="M16 19C21 11 54 41 45 47C37 52 10 25 16 19Z" fill="currentColor" strokeWidth="2"/>
    <path d="M29 27Q40 15 32 5M40 35Q54 28 58 35" fill="none" stroke={red}/>
    <path d="M47 4 52 11 60 11 55 18 57 25 49 22 42 26 43 17 38 12 46 11Z" fill={red} strokeWidth="2.5"/>
    <path d="M9 10 5 7M22 8 23 4M56 50 58 55"/>
  </>,
  heart: <>
    <path d="M34 56C26 48 6 42 5 25C4 11 19 4 29 18C35-1 60 4 58 24C56 37 41 44 34 56Z" fill={red}/>
    <path d="M12 25Q12 17 19 17" stroke={pink} strokeWidth="4.5" fill="none"/>
    <path d="M6 44 55 13" stroke={paper} strokeWidth="7"/>
    <path d="M5 45 55 13M12 41 4 40M12 41 10 50"/>
    <path d="M44 11 60 7 55 22Z" fill="currentColor" strokeWidth="3"/>
  </>,
  neutral: <>
    <path d="M30 4Q29 26 50 28Q29 33 29 57C26 39 22 33 5 32Q28 27 30 4Z" fill={red}/>
    <path d="M51 37Q52 47 61 47Q51 49 51 60Q48 50 39 50Q48 47 51 37Z" fill={pink} strokeWidth="3"/>
    <path d="M49 4 52 11 60 11 54 16 54 22 48 18 42 19 44 13 40 8 47 10Z" fill="currentColor" strokeWidth="2.5"/>
    <path d="M14 19 8 12M12 44 5 49" stroke={red}/>
  </>,
} satisfies Record<Mark, ReactElement>;

export function KissEvent({ icon, size }: { icon: Mark; size: number }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" fill={paper} stroke="currentColor"
    strokeWidth="4.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {stamps[icon]}
  </svg>;
}
