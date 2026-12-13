import { useId } from "react";

/** Small reliefs, intentionally assembled from paths rather than external images. */
export function LetterMark({ year, withPhoto }: { year: string; withPhoto: boolean }) {
  return (
    <svg viewBox="0 0 202 105" fill="none" stroke="currentColor" aria-hidden="true">
      <g transform="rotate(8 151 52)">
        <path d="M116 9H186V93H116Z" strokeWidth="5" strokeDasharray="3.1 3.1" />
        <path d="M117 10H185V92H117ZM121 14H181V88H121Z" strokeWidth="1.25" />
        {!withPhoto && (
          <g strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M126 42a25 25 0 0 1 50 0M126 66a25 18 0 0 0 50 0" />
            <path d="M129 52q9-4 12-10c5-7 11 2 17 2 8-1 10-10 20-10l-10 9 10-2q-3 6-14 10c-6 10-14 12-23 4l-3-4-9 1Z" />
            <path d="M145 48q-7-8-4-23l5 8-1-11 8 11 1-7q8 8 6 19m-14-12 5 7m3-7 2 7" />
            <circle cx="145" cy="45" r="1" fill="currentColor" />
            <path d="M127 49c2 11 16 24 31 25m-27-16-2 8m5-4 1 8m6-4 2 7m5-3 2 6" />
            <path d="M130 56l-1-10m4 14 2-7m4 12 1-7m4 10 5-6m1 9 8-6" />
          </g>
        )}
      </g>
      <g transform="rotate(-14 84 57)" opacity=".8" strokeWidth="1.1">
        <circle cx="87" cy="56" r="31" /><circle cx="87" cy="56" r="26" />
        <path d="M62 48h50M62 64h50" />
        <path d="M87 36l1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM80 72h14" fill="currentColor" />
        <text x="87" y="61" fill="currentColor" stroke="none" textAnchor="middle"
          fontFamily="Georgia, serif" fontSize="13" letterSpacing="2">{year}</text>
        {[0, 6, 12, 18].map((dy) => (
          <path key={dy} transform={"translate(0 " + dy + ")"}
            d="M4 42c17-10 27 9 42 2l13-4m55 2c11-6 18 4 28 1" />
        ))}
      </g>
    </svg>
  );
}

export function WaxSeal() {
  const gradient = useId();
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" x2=".8" y1="0" y2="1">
          <stop stopColor="#e9b18b" /><stop offset=".18" stopColor="#b9644e" />
          <stop offset=".4" stopColor="#893332" /><stop offset=".7" stopColor="#642423" />
          <stop offset=".97" stopColor="#b65c45" />
        </linearGradient>
      </defs>
      <path d="M14 16C22 6 27 10 34 8Q55-2 68 7C74 11 80 7 87 18C97 36 96 34 95 43Q102 61 91 70C86 91 77 84 68 93Q52 99 42 94C35 91 25 98 18 86C5 81 8 73 4 64C0 49 6 45 4 35Q3 27 14 16Z"
        fill={"url(#" + gradient + ")"} stroke="#7d3434" />
      <circle cx="49" cy="49" r="38" stroke="#f1b494" fill="#6a2826" strokeWidth="1.4" />
      <circle cx="50" cy="51" r="36" stroke="#451b1a" fill={"url(#" + gradient + ")"} />
      <circle cx="50" cy="50" r="30" fill="none" stroke="#f2bc93" strokeWidth="1.7" strokeDasharray=".1 4.1" strokeLinecap="round" />
      <path d="M45 32h10m-9 36q4 4 8 0" stroke="#f9c9ae" fill="none" />
    </svg>
  );
}

const leaves = [
  [27,353,228,1.08],[31,329,56,.82],[29,310,245,.94],[35,284,54,.85],
  [28,265,231,.72],[28,249,42,.92],[27,224,242,.85],[29,211,58,.76],
  [31,193,254,.78],[34,174,28,.76],[40,149,262,.92],[46,132,55,.8],
  [53,114,252,.95],[64,100,67,.76],[81,83,292,.92],[95,65,123,.73],
  [108,59,310,1.1],[130,50,128,.67],[145,43,311,.8],[161,38,127,.77],
];

export function GardenBorder({ className }: { className: string }) {
  const id = useId();
  const leaf = id + "leaf";
  const bloom = id + "bloom";
  const border = id + "border";
  const tree = id + "tree";
  return (
    <svg viewBox="0 0 400 500" className={className} aria-hidden="true" fill="none"
      stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <g id={leaf}>
          <path d="M0 0Q-16-15-1-31Q7-36 8-41C12-22 8-7 0 0Z" fill="#89a482" strokeWidth=".8" />
          <path d="M0 0Q-3-22 7-39M-1-10l-5-7m5 1 8-6m-7 0-3-6m5 0 5-4" strokeWidth=".75" />
        </g>
        <g id={bloom}>
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} transform={"rotate(" + i * 45 + ")"}
              d="M0 0C-2-3-11-6-10-15Q-10-23-4-22Q1-28 4-23C13-26 13-9 0 0Z"
              fill={i % 3 === 0 ? "#f5c2a0" : "#f9d1b3"} stroke="#a96045" strokeWidth=".82" />
          ))}
          {[0,72,144,216,288].map((i) => (
            <path key={i} transform={"rotate(" + i + ")"}
              d="M0 0Q-16-16-3-16Q11-18 0 0Z" fill="#f3a681" stroke="#a95842" strokeWidth=".7" />
          ))}
          <circle r="5.8" fill="#d09540" stroke="#8c5c37" />
          <circle r="3" stroke="#fff1cd" strokeWidth="2" strokeDasharray=".5 3" />
        </g>
        <g id={tree}>
          <path d="M0 0V-22" strokeWidth="2" />
          <path d="M0-12Q-10-9-10-24Q-7-68 0-81Q6-68 10-27Q12-12 0-12Z" fill="#6d8d69"/>
          <path d="M0-12V-70M0-21l-7-8m7 4 7-9m-7 3-6-6m6 0 5-7m-5 0-4-5m4-1 4-6m-4-1-3-5" />
        </g>
        <g id={border}>
          <path d="M44 390C21 304 19 189 49 126S144 32 196 34" strokeWidth="1.75" />
          <path d="M43 387C33 296 16 214 55 130S153 30 193 35" strokeWidth=".72" />
          {leaves.map(([x, y, angle, scale]) => (
            <use key={y} href={"#" + leaf} transform={"translate(" + x + " " + y + ") rotate(" + angle + ") scale(" + scale + ")"} />
          ))}
          <path d="M29 301Q56 276 48 246M63 109Q91 95 121 101M125 49Q100 36 92 19M33 176Q4 158 10 131M149 44Q176 48 189 61" strokeWidth="1.3" />
          {[[49,247],[43,253],[54,260],[118,100],[109,96],[89,20],[99,28],[11,130],[14,145],[188,61],[177,57]].map(([x,y]) =>
            <circle key={x} cx={x} cy={y} r="3.6" fill="#d99660" stroke="#9e6843" strokeWidth=".85" />)}
          <use href={"#" + bloom} transform="translate(40 343) rotate(25) scale(.93)" />
          <use href={"#" + bloom} transform="translate(23 275) rotate(-23) scale(.53)" />
          <use href={"#" + bloom} transform="translate(36 186) rotate(32) scale(.76)" />
          <use href={"#" + bloom} transform="translate(68 87) scale(.98)" />
          <use href={"#" + bloom} transform="translate(139 44) rotate(13) scale(.61)" />
          <path d="M12 414H138M18 421H117M7 429H106M4 441H85M5 450H61M21 464H47" strokeWidth=".65" />
          <path d="M0 419V393Q6 374 23 385Q33 366 60 382Q86 377 103 400Q121 395 142 416Z" fill="#a5b598" />
          <path d="M4 406Q11 396 18 400Q27 386 42 397Q54 387 65 392Q77 387 91 401Q104 399 112 411M16 410Q28 405 35 407Q46 397 67 403Q79 396 92 411" strokeWidth=".8" />
          <use href={"#" + tree} transform="translate(70 419) scale(1.05)" />
          <use href={"#" + tree} transform="translate(101 418) scale(.7)" />
          <use href={"#" + tree} transform="translate(123 416) scale(.49)" />
          <path d="M0 439Q112 409 158 435C195 464 54 445 28 500H0" fill="#8ca77e"/>
          <path d="M1 447Q82 422 137 437Q173 447 78 457T13 493M20 447L9 457M36 444L16 463M52 441L33 460M65 439L48 455M80 437L65 452M95 436L85 447M107 436L99 445" strokeWidth=".85" />
        </g>
      </defs>
      <path d="M58 370V198A142 142 0 0 1 342 198V370M63 370V198A137 137 0 0 1 337 198V370"
        strokeWidth=".8" opacity=".6" />
      <use href={"#" + border} />
      <use href={"#" + border} transform="translate(400 0) scale(-1 1)" />
      <g data-art="blossom">
        <use href={"#" + bloom} transform="translate(200 35) scale(.86)" />
      </g>
      <g strokeWidth="1.3" fill="#e1dfbd">
        <path d="M167 437q26-7 23-25h20q-3 18 23 25v4h-66Z" />
        <path d="M147 399q53-6 106 0q-6 18-53 18q-47 0-53-18Z" />
        <path d="M191 397q9-10 4-24h10q-5 14 4 24ZM175 368h50q-3 9-25 9t-25-9Z" />
        <path d="M150 402q50 7 100 0M170 437h60m-53-68q23 3 46 0" fill="none" />
      </g>
      <g stroke="#518d88" strokeWidth="1.25" data-art="water">
        <path d="M200 367Q201 334 186 349Q181 352 182 359M200 367Q199 334 214 349Q219 352 218 359M200 366V339" />
        <path d="M175 368q-12 3-10 27m60-27q12 3 10 27M185 373Q177 378 178 395M215 373Q223 378 222 395" />
      </g>
      <path d="M139 446h122m-126 5h53m21 0h46m-140 15h65m51 0h46m-188 14h48m128 0h53" opacity=".55" />
    </svg>
  );
}
