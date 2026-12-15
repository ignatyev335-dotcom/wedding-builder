import { memo, useId, type CSSProperties } from "react";

import type { CountdownStyleCode, LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import s from "./countdown-atelier.module.css";

type Style = Exclude<CountdownStyleCode, "AUTO">;

const compositions = {
  MINIMAL: [116, "row"], ARCH: [228, "crown"], BOTANICAL: [182, "spread"],
  LETTER: [216, "letter"], RIBBON: [130, "row"], SEAL: [220, "crown"],
  PETALS: [204, "spread"], VOWS: [194, "bands"], PEARL: [148, "row"],
  TILES: [142, "row"], CRYSTAL: [164, "row"], DIAL: [220, "face"],
} as const satisfies Partial<Record<Style, readonly [number, string]>>;

type AtelierStyle = keyof typeof compositions;
export function isAtelierStyle(style: Style): style is AtelierStyle {
  return Object.hasOwn(compositions, style);
}

const inks = {
  paper: ["var(--cotton-light)", "var(--stock)", "var(--cotton-edge)"],
  enamel: ["var(--tone-glint)", "var(--tone)", "var(--tone-shade)"],
  metal: ["#80572f", "#fff3c7", "#ab824d", "#f7e3b6", "#845930"],
  wax: ["var(--tone-glint)", "var(--tone)", "var(--tone-shade)"],
  pearl: ["#fffaf1", "#efe2e5", "#bbbecd", "#f9e3dd", "#b8a196"],
  crystal: ["#faffff", "#cee0e6", "#f9e7eb", "#91adb7", "#f7fbfa"],
  shadow: ["#3c271c55", "#3c271c24", "#3c271c00"],
} as const;

type Ink = keyof typeof inks;
type EngravingProps = { paint: (ink: Ink) => string };

function Paint({ proof }: { proof: string }) {
  return (
    <defs>
      {Object.entries(inks).map(([key, colors]) => {
        const id = proof + "-" + key;
        const stops = colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color}/>);
        if (key === "shadow") return <radialGradient key={key} id={id}>{stops}</radialGradient>;
        return key === "wax" || key === "pearl"
          ? <radialGradient key={key} id={id} cx=".34" cy=".29" r=".77">{stops}</radialGradient>
          : <linearGradient key={key} id={id} x1=".12" x2=".8" y1="0" y2="1">{stops}</linearGradient>;
      })}
    </defs>
  );
}

function Sprig({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <path d="M0 0C18 -31 30 -71 15 -111" fill="none" stroke="var(--sprig)" strokeWidth="1.25"/>
      <g fill="var(--sprig)">
        <path d="M12 -22C-2 -31 -10 -46 -10 -59C3 -48 14 -36 12 -22Z"/>
        <path d="M17 -36C22 -56 37 -66 48 -68C40 -54 27 -40 17 -36Z"/>
        <path d="M22 -57C7 -69 3 -77 3 -92C16 -82 23 -71 22 -57Z"/>
        <path d="M23 -72C26 -87 35 -93 44 -101C43 -85 32 -74 23 -72Z"/>
        <path d="M20 -94C5 -104 2 -115 2 -126C14 -118 19 -106 20 -94Z"/>
        <path d="M16 -108C15 -120 21 -129 26 -135C30 -124 26 -112 16 -108Z"/>
      </g>
      <path d="M11 -26 -7 -55M20 -41 43 -65M21 -62 5 -86M25 -76 40 -95M18 -99 4 -121M19 -111 24 -130"
        stroke="var(--cotton-light)" strokeWidth=".57" opacity=".8"/>
      <g fill="var(--foil)">
        <circle cx="7" cy="-19" r="2.2"/><circle cx="33" cy="-46" r="2.3"/><circle cx="11" cy="-66" r="1.5"/><circle cx="35" cy="-87" r="2"/>
      </g>
    </g>
  );
}

function Bloom({ transform, paint }: { transform: string; paint: EngravingProps["paint"] }) {
  return (
    <g transform={transform}>
      <g fill={paint("paper")} stroke="var(--pollen)" strokeWidth="1">
        {[7, 57, 109, 162, 214, 265, 315].map(angle => <path key={angle} transform={`rotate(${angle})`}
          d="M0 0C-16 -5 -34 -21 -16 -37C-6 -46 15 -42 21 -28C26 -12 7 -3 0 0Z"/>)}
        {[20, 92, 163, 232, 300].map(angle => <path key={angle} transform={`rotate(${angle})`}
          d="M0 0C-10 -2 -23 -12 -13 -24Q-2 -35 10 -24C18 -14 12 -3 0 0Z"/>)}
      </g>
      <circle r="8" fill={paint("metal")}/>
      <circle r="5" fill="none" stroke="var(--pollen)" strokeDasharray=".6 2" strokeWidth="1.25"/>
    </g>
  );
}

function Lozenges({ points, paint }: { points: readonly number[]; paint: string }) {
  return points.map((x, i) => (
    <path key={i} transform={`translate(${x} 0)`} d="M0 -3 3 0 0 3 -3 0Z" fill={paint}/>
  ));
}

function Illustration({ style, paint }: EngravingProps & { style: AtelierStyle }) {
  const foil = paint("metal");
  const stock = paint("paper");
  const tone = paint("enamel");
  switch (style) {
    case "MINIMAL":
      return (
        <g>
          <rect className={s.cast} x="8" y="12" width="384" height="90" rx="1.6" fill="var(--cotton-edge)"/>
          <rect x="8" y="8" width="384" height="91" rx="1.6" fill={stock} stroke="var(--braid)"/>
          <path d="M37 14H183M217 14H363M37 93H183M217 93H363" stroke={foil} fill="none"/>
          <path d="M30 14H17V34M370 14H383V34M30 93H17V73M370 93H383V73" stroke={foil} fill="none" strokeWidth="1.6"/>
          <g transform="translate(0 53)"><Lozenges points={[109,200,291]} paint={foil}/></g>
          <path d="M188 14Q199 22 212 14M188 93Q199 85 212 93" fill="none" stroke="var(--foil)"/>
        </g>
      );
    case "ARCH":
      return (
        <g>
          <path className={s.cast} fill={tone} d="M42 216V105C42 49 112 8 200 8S358 49 358 105V216Z" stroke="var(--tone-shade)" strokeWidth="4"/>
          <path d="M53 210V105C53 54 117 17 200 17S347 54 347 105V210Z" fill="none" stroke={foil} strokeWidth="1.9"/>
          <path d="M60 203V110C60 61 120 23 200 23S340 61 340 110V203Z" fill="none" stroke="var(--stock)" strokeOpacity=".53"/>
          <g transform="translate(200 66)" fill="none" stroke="var(--light-foil)">
            {Array.from({ length: 19 }, (_, i) => (
              <path key={i} transform={`rotate(${(i - 9) * 10})`} d={i % 2 ? "M0 -20V-34" : "M0 -20V-28"} strokeWidth={i % 2 ? 1 : .65}/>
            ))}
            <path d="M-62 0H62M-17 0a17 17 0 0 1 34 0Z" strokeWidth="1.25"/>
            <path d="M-10 0a10 10 0 0 1 20 0Z" fill={foil}/>
          </g>
          <path d="M81 148H189M211 148H319" stroke="var(--light-foil)" opacity=".6"/>
          <path d="M193 148 200 145 207 148 200 151Z" fill="var(--light-foil)"/>
        </g>
      );
    case "BOTANICAL":
      return (
        <g>
          <path className={s.cast} d="M12 15 377 5 391 163 18 174Z" fill="var(--cotton-edge)"/>
          <path d="M9 10 390 10 390 168 9 168Z" fill={stock} stroke="var(--braid)" strokeWidth="1.5"/>
          <path d="M16 17H384V160H16Z" fill="none" stroke="var(--braid)" strokeWidth=".8" strokeDasharray=".7 2.8"/>
          <path d="M174 89H189M211 89H226" fill="none" stroke="var(--sprig)" strokeOpacity=".52"/>
          <Sprig transform="translate(62 153) rotate(-22) scale(.93)"/>
          <Sprig transform="translate(338 23) rotate(161) scale(.93)"/>
          <circle cx="200" cy="89" r="3" fill={foil}/>
        </g>
      );
    case "LETTER":
      return (
        <g>
          <path className={s.cast} d="M10 105 198 30Q200 27 203 30L390 105V202H10Z" fill={tone} stroke="var(--tone-shade)" strokeWidth="1.6"/>
          <path className={s.cast} d="M25 14 375 14V174H25Z" fill={stock} stroke="var(--braid)"/>
          <path d="M32 20H368V170H32Z" fill="none" stroke="var(--braid)" strokeWidth=".65"/>
          <path d="M52 29H168M228 29H345" stroke={foil} strokeWidth=".8"/>
          <path d="M200 25 205 29 200 33 195 29Z" fill={foil}/>
          <path d="M10 105 200 180 390 105V203H10Z" fill={tone} stroke="var(--tone-shade)"/>
          <path d="M10 203 177 155Q200 148 223 155L390 203Z" fill={tone} stroke={foil} strokeWidth=".9"/>
          <path d="M18 199 176 154M382 199 226 154" stroke="var(--light-foil)" strokeOpacity=".6"/>
          <circle className={s.cast} cx="200" cy="173" r="20" fill={paint("wax")} stroke="var(--tone-shade)" strokeWidth="1.3"/>
          <circle cx="200" cy="173" r="16" stroke={foil} fill="none"/>
          <path d="M200 181C179 168 197 161 200 170C203 161 221 168 200 181Z" fill="var(--light-foil)"/>
        </g>
      );
    case "RIBBON":
      return (
        <g>
          <path className={s.cast} d="M17 37Q37 45 63 18L86 103Q45 125 9 111L30 81ZM383 37Q363 45 337 18L314 103Q355 125 391 111L370 81Z" fill={tone}/>
          <path d="M45 95 86 103 63 18ZM355 95 314 103 337 18Z" fill="var(--tone-shade)"/>
          <path className={s.cast} d="M42 14Q200 23 358 14V99Q200 109 42 99Z" fill={tone} stroke="var(--tone-shade)" strokeWidth="1.4"/>
          <path d="M47 22Q200 31 353 22M47 92Q200 101 353 92" fill="none" stroke={foil} strokeWidth="1.2"/>
          <path d="M49 25Q200 34 351 25M49 89Q200 98 351 89" fill="none" stroke="var(--light-foil)" strokeOpacity=".56" strokeDasharray=".65 3"/>
          <g transform="translate(0 59)"><Lozenges points={[123,200,277]} paint="#e6c997"/></g>
        </g>
      );
    case "SEAL":
      return (
        <g>
          <path className={s.cast} d="M33 140H367L350 207H50Z" fill={stock} stroke="var(--braid)"/>
          <path d="M44 145H356L341 201H59Z" fill="none" stroke={foil}/>
          <path d="M35 88C92 54 115 131 203 99S314 66 367 99M35 88C96 81 118 109 203 99S313 93 367 99"
            fill="none" stroke={foil} strokeWidth="2"/>
          <path className={s.cast} fill={paint("wax")} stroke="var(--tone-shade)" strokeWidth="2.7"
            d="M131 60Q121 44 138 33Q148 27 153 18Q163 6 182 11Q190 15 200 9Q210 2 219 9Q229 16 237 15Q251 14 257 30Q259 40 270 47Q283 56 274 69Q267 78 275 88Q285 103 271 112Q260 120 261 130Q256 150 239 148Q225 144 218 151Q207 162 194 155Q176 147 165 150Q150 151 146 136Q141 127 129 123Q115 118 124 102Q130 91 123 82Q117 69 131 60Z"/>
          <circle cx="199" cy="81" r="58" fill={tone} stroke={foil} strokeWidth="1.9"/>
          <circle cx="199" cy="81" r="54" fill="none" stroke="var(--light-foil)" strokeOpacity=".7" strokeWidth=".85"/>
          <path d="M177 46Q198 37 220 46M177 117Q198 126 220 117" fill="none" stroke={foil} opacity=".7"/>
        </g>
      );
    case "PETALS":
      return (
        <g>
          <path className={s.cast} fill={stock} stroke="var(--braid)"
            d="M37 20Q53 3 72 8Q88 13 107 8H290Q311 11 333 8Q362 6 368 31Q370 47 381 58Q397 78 387 102Q381 114 386 130Q396 156 376 173Q368 180 368 188Q364 197 337 197L59 194Q31 193 28 174Q9 169 11 146Q17 132 10 114Q3 93 12 77Q26 57 23 41Q20 27 37 20Z"/>
          <path d="M43 32Q53 17 74 20H333Q351 19 358 37L369 67Q384 88 372 112L374 145Q373 172 353 183H57Q40 183 35 159L26 124Q24 108 25 88L34 55Z" fill="none" stroke={foil} strokeWidth="1.15"/>
          <path d="M191 101h18M200 93v16" stroke="var(--pollen)" strokeWidth=".85"/>
          <Sprig transform="translate(64 174) rotate(-17) scale(.7)"/>
          <Sprig transform="translate(331 41) rotate(161) scale(.74)"/>
          <Bloom transform="translate(46 152) rotate(-19) scale(.61)" paint={paint}/>
          <Bloom transform="translate(350 55) rotate(14) scale(.71)" paint={paint}/>
          <Bloom transform="translate(371 121) rotate(-19) scale(.28)" paint={paint}/>
        </g>
      );
    case "VOWS":
      return (
        <g>
          <path className={s.cast} d="M12 52C27 26 63 15 101 15H292C347 15 375 35 388 65V164Q372 180 319 180H81Q30 180 12 165Z" fill={stock} stroke="var(--braid)" strokeWidth="1.4"/>
          <path d="M228 70H354M228 111H354" fill="none" stroke={foil} strokeWidth=".8" opacity=".72"/>
          <g className={s.cast} fill="none">
            <ellipse cx="106" cy="105" rx="81" ry="51" transform="rotate(-17 106 105)" stroke={foil} strokeWidth="7.5"/>
            <ellipse cx="113" cy="92" rx="77" ry="55" transform="rotate(19 113 92)" stroke={foil} strokeWidth="5.3"/>
            <path d="M42 109a79 48 -17 0 1 96 -53M58 123a78 49 18 0 0 102 23" stroke="#fff4d8" strokeWidth="1.2"/>
          </g>
          <g transform="translate(154 38) rotate(24)">
            <path d="M0 11 -16 -3 -12 -12H12L16 -3Z" fill={paint("crystal")} stroke={foil} strokeWidth="1.9"/>
            <path d="M-16 -3H16M-6 -12 -6 -3 0 11 6 -3V-12" fill="none" stroke="#796a56" strokeWidth=".68"/>
            <path d="M21 -10 28 -15M18 -17 20 -24M22 -2h8" stroke="var(--foil)" fill="none"/>
          </g>
        </g>
      );
    case "PEARL":
      return (
        <g>
          <path className={s.cast} d="M16 29Q39 22 52 11H348Q361 22 384 29V114Q363 119 349 135H51Q38 119 16 114Z" fill={stock} stroke="var(--braid)"/>
          <path d="M29 36Q43 30 55 18H345Q356 29 371 36V106Q357 110 345 127H55Q42 111 29 106Z" fill="none" stroke={foil} strokeWidth="1.2"/>
          <path d="M72 21Q200 63 328 21M72 20Q200 60 328 20" fill="none" stroke={foil} strokeWidth="1.15"/>
          <path d="M72 22Q200 63 328 22" fill="none" stroke="var(--foil)" strokeDasharray=".65 4.1" strokeLinecap="round" strokeWidth="2"/>
          <circle cx="200" cy="45" r="13" fill={foil}/>
          <ellipse cx="200" cy="46" rx="10.9" ry="11" fill={paint("pearl")}/>
          <ellipse cx="197" cy="42" rx="2.7" ry="2.2" fill="#fffffff0"/>
          <g transform="translate(0 81)"><Lozenges points={[116,200,284]} paint={foil}/></g>
        </g>
      );
    case "TILES":
      return (
        <>
          {[0, 1, 2, 3].map(i => (
            <g key={i} transform={`translate(${15 + 94 * i} ${i % 2 ? 15 : 10})`}>
              <path className={s.cast} d="M0 22 18 4H62L84 21V118H0Z" fill="var(--cotton-edge)" stroke="var(--braid)"/>
              <path d="M0 18 19 0H63L84 18V113H0Z" fill={stock} stroke="var(--braid)"/>
              <path d="M6 22 22 7H60L78 22V107H6Z" fill="none" stroke={foil} strokeWidth=".72"/>
              <path d="M21 0Q35 13 48 0M30 3Q15 -4 17 6Q19 11 30 3Q35 -6 42 -3Q46 1 30 3Z"
                fill="none" stroke="var(--tone)" strokeWidth="1.4"/>
              <circle cx="42" cy="17" r="3.1" fill={foil}/>
            </g>
          ))}
        </>
      );
    case "CRYSTAL":
      return (
        <g>
          <path className={s.cast} d="M26 50 57 12H342L375 48 389 82 361 124 334 148H66L39 124 11 82Z" fill={paint("crystal")} stroke="#9bafb4" strokeWidth="2"/>
          <path d="M26 50 57 12 74 38H325L342 12 375 48 345 66 389 82 361 124 330 121 334 148H66L72 120 39 124 11 82 53 66Z" fill="var(--cotton-light)" opacity=".66"/>
          <path d="M74 31H326L352 57V107L324 130H76L48 106V57Z" fill={stock} stroke="#a9b8b8" strokeWidth="1.35"/>
          <path d="M57 12 74 31 11 82 48 106 39 124 76 130 66 148M342 12 326 31 389 82 352 107 361 124 324 130 334 148M74 31 106 12M326 31 294 12"
            fill="none" stroke="#718a96" strokeOpacity=".62" strokeWidth="1.1"/>
          <path d="M61 18Q62 38 76 40Q62 42 61 61Q60 43 47 40Q60 38 61 18ZM341 111Q341 126 351 128Q341 130 341 145Q339 130 330 128Q339 126 341 111Z" fill="#fffdf7"/>
        </g>
      );
    case "DIAL":
      return (
        <g>
          <path d="M32 104H123M276 104H368M45 110H123M276 110H355"
            stroke="var(--light-foil)" strokeWidth="1.2"/>
          <circle className={s.cast} cx="200" cy="106" r="95" fill={foil} stroke="#82603a" strokeWidth="1.5"/>
          <circle cx="200" cy="106" r="88" fill={stock} stroke="var(--cotton-light)" strokeWidth="1.1"/>
          <circle cx="200" cy="106" r="82" fill="none" stroke="var(--foil)" strokeWidth=".8"/>
          <g transform="translate(200 106)" stroke="var(--foil)" fill="none">
            {Array.from({length: 48}, (_, i) => (
              <path key={i} transform={`rotate(${i * 7.5})`} d={i % 4 ? "M0 -80v3" : "M0 -80v8"} opacity={i % 4 ? .6 : 1} strokeWidth={i % 4 ? .9 : 1.65}/>
            ))}
            <path d="M-25 -37H25M-42 6H42M-25 46H25" strokeWidth=".75" opacity=".6"/>
          </g>
          <path d="M189 10V4Q200 -2 211 4V10M193 4h14" fill={foil} stroke="#82603a" strokeWidth=".85"/>
          <path className={s.cast} d="M67 140H333L322 205H78Z" fill={stock} stroke="var(--braid)" strokeWidth="1.3"/>
          <path d="M81 146H319L311 198H89Z" fill="none" stroke={foil} strokeWidth="1.1"/>
        </g>
      );
  }
}

const Plate = memo(function Plate({ style, proof, height }: { style: AtelierStyle; proof: string; height: number }) {
  const paint = (ink: Ink) => `url(#${proof}-${ink})`;
  return (
    <svg className={s.illustration} aria-hidden="true" viewBox={`0 0 400 ${height}`} preserveAspectRatio="none">
      <Paint proof={proof}/>
      <ellipse cx="204" cy={height * .898} rx={style === "ARCH" ? 178 : 192} ry={height * .09} fill={paint("shadow")}/>
      <Illustration style={style} paint={paint}/>
    </svg>
  );
});

const units = ["days", "hours", "minutes", "seconds"] as const;

/** The print plate is decorative; the guest reads and copies real text. */
export function AtelierCountdown({ style, values, language, compact }: {
  style: AtelierStyle;
  values: readonly [number, number, number, number];
  language: LanguageCode;
  compact: boolean;
}) {
  const proof = "atelier-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const Container = compact ? "span" : "div";
  const [height, layout] = compositions[style];
  return (
    <Container className={s.atelier} style={{ "--plate-height": height } as CSSProperties}
      data-countdown-edition="atelier" data-countdown-art={style}
      data-countdown-layout={layout}
      data-countdown-style={compact ? undefined : style}
      data-countdown-sample={compact || undefined}
      aria-hidden={compact || undefined} role={compact ? undefined : "timer"} lang={language.toLowerCase()}>
      <Plate style={style} proof={proof} height={height}/>
      <span className={s.readings}>
        {units.map((unit, i) => {
          const value = String(values[i]).padStart(2, "0");
          return (
            <span className={s.unit} key={unit} data-countdown-unit={unit}>
              <span className={s.window}>
                <strong className={s.figure} style={{ "--places": value.length } as CSSProperties}
                  data-countdown-value={unit} data-digits={value.length} suppressHydrationWarning>{value}</strong>
              </span>
              <small className={s.unitLabel}>{weddingCopy[language][unit]}</small>
            </span>
          );
        })}
      </span>
    </Container>
  );
}
