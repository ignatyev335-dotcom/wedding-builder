import type { ThemeCode } from "@/entities/wedding/model";

/** Details printed into the paper. These paths also animate independently of the still life. */
export function Keepsake({ theme }: { theme: ThemeCode }) {
  if (theme === "EDITORIAL") return (
    <svg viewBox="0 0 82 32" width="82" height="32" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M1 1h80v30H1z" />
      {[0, 1, 2, 3].map((x) => (
        <path key={x} transform={"translate(" + (6 + x * 19) + ")"} d="M0 5h12m-12 22h12M0 10h12v12H0z" />
      ))}
    </svg>
  );
  if (theme === "BOTANICAL") return (
    <svg viewBox="0 0 142 48" width="142" height="48" stroke="currentColor" fill="none" aria-hidden="true">
      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? "translate(142 0) scale(-1 1)" : undefined}>
          <path pathLength="1" d="M68 35Q48 32 41 22T8 10M57 32Q53 16 42 13M34 16Q12 14 7 28M49 29Q27 24 20 33" />
          <path d="M21 11Q12 0 2 6Q10 14 21 11ZM27 17Q18 20 16 27Q25 27 27 17ZM39 20Q26 12 27 5Q38 6 39 20ZM37 28Q24 29 24 40Q34 38 37 28ZM53 22Q46 10 54 3Q60 11 53 22ZM61 33Q50 29 42 43Q56 43 61 33Z" fill="currentColor" opacity=".8" />
          <circle cx="7" cy="29" r="2" /><circle cx="40" cy="13" r="2" />
        </g>
      ))}
      <path d="M71 32q-14-2-10-12q-4-10 4-9q6-14 12 0q8-1 4 9q4 10-10 12Z" fill="#e1ae88" />
      <path d="M71 33q-7-8-4-17m4 17q7-8 4-17M71 25V9M71 42v-9" />
    </svg>
  );
  return (
    <svg viewBox="0 0 130 44" width="130" height="44" fill="none" stroke="currentColor" aria-hidden="true">
      <path pathLength="1" d="M2 32C24 0 56 33 23 34C4 35 32 4 64 28C87 45 131 15 103 13C88 12 91 45 128 23" />
      <path pathLength="1" d="M7 39C28 25 40 29 53 15C64 2 37 9 63 29C85 46 99 4 78 8C64 11 81 28 116 38" />
      <path fill="currentColor" d="M65 6l1.5 5.5L72 13l-5.5 1.5L65 20l-1.5-5.5L58 13l5.5-1.5Z" />
    </svg>
  );
}

/** An engraving lives next to the address, never presented as a navigable map. */
export function Pavilion() {
  return (
    <svg viewBox="0 0 330 105" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 88h326M25 94h130m16 0h123M61 100h178" opacity=".5" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(330 0) scale(-1 1)" : undefined}>
          <path d="M18 88q-12-19 8-17q11-34 34 1q-3-7 12-10v26Z" />
          <path d="M27 81q-4-18 17-11q14-3 15 9M63 75q-3-10 9-9M50 72l-7 8M35 74l-4 5" />
          <path d="M43 69V27M47 64Q34 70 30 55Q29 36 42 17Q52 39 54 50C56 60 51 64 47 64ZM43 54l-9-11m9 2 5-7m-5 20 9-10" />
          <path d="M71 88V46h49v42m-50-42 9-13h41M68 51h52M68 83h52" />
          {[0,1,2].map((v) => (
            <path key={v} transform={"translate(" + (78 + v * 13) + ")"}
              d="M0 76V61a4 4 0 0 1 8 0v15H0Zm0-13h8m-4-4v17" />
          ))}
          <path d="M127 39h10v45h-10zM126 43h12M126 80h12m-6-35v33M144 39h8v45h-8zM143 43h10M143 80h10" />
          <path d="M116 88v-4h41m-43 4h50m-28-67q4-11 20-13M123 29q19-15 33-14" />
        </g>
      ))}
      <path pathLength="1" d="M113 35L165 9l52 26v4H113v-4ZM120 35l45-22 45 22H120ZM157 84V57q8-11 16 0v27M165 9V2" />
      <circle cx="165" cy="26.5" r="5" />
    </svg>
  );
}
