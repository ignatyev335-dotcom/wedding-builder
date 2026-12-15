import { memo, type ReactNode } from "react";

import s from "./countdown-sculpture.module.css";

export type SculptureStyle = "MINIMAL" | "ARCH" | "BOTANICAL" | "LETTER" | "RIBBON" | "SEAL" |
  "PETALS" | "VOWS" | "PEARL" | "TILES" | "CRYSTAL" | "DIAL";

type Pt = readonly [number, number];
type Paint = (name: keyof typeof finishes) => string;

const finishes = {
  ground: ["#25120875", "#2a110b31", "#2a110b00"],
  gilt: ["#503318", "#d0a16c", "#fff4d2", "#976539", "#f7daa1", "#76502c"],
  silver: ["#625d57", "#c5bdb1", "#fff9ed", "#9d8e82", "#f0e2d6", "#71635b"],
  machined: ["#503e2b", "#a47c51", "#6e5031", "#f4d6a6", "#624423"],
  darkBrass: ["#442716", "#ad7945", "#59391d", "#321b15"],
  enamel: ["var(--tone-glint)", "var(--tone)", "var(--tone-shade)"],
  dark: ["#5d252c", "var(--tone-shade)", "#1c1414"],
  satin: ["var(--tone-shade)", "var(--tone-glint)", "var(--tone)", "var(--tone-shade)", "var(--tone)", "var(--tone-glint)"],
  stone: ["#fffaf0", "var(--stock)", "#d8bc9e"],
  warmSide: ["#b18c68", "#e7c4a0", "#937557", "#be9d7e"],
  rose: ["#fffcf3", "#f3d9d3", "#b68786", "#eeded1", "#8b5147"],
  pearl: ["#fffef3", "#efdee5", "#c5c6e2", "#b4959f", "#fff2d8"],
  glass: ["#ffffff", "#e6eef0", "#c1d9dd", "#8298ad", "#f9eeee"],
  facet: ["#fcffff", "#a5c4d2", "#e8d5e0", "#709aa7", "#d8f6fc"],
  wax: ["var(--tone-glint)", "var(--tone)", "var(--tone-shade)", "#281518"],
  jade: ["#cdd8b1", "#7c906b", "#48543e", "#c7d7ac", "#444535"],
} as const;

const radii = new Set(["ground", "wax", "pearl", "stone", "enamel"]);

const recipes = {
  MINIMAL: ["silver", "stone", "gilt"],
  ARCH: ["darkBrass", "machined", "gilt", "dark"],
  BOTANICAL: ["gilt", "darkBrass", "stone", "jade"],
  LETTER: ["darkBrass", "gilt", "dark", "warmSide", "stone", "enamel", "satin", "wax"],
  RIBBON: ["dark", "darkBrass", "satin", "gilt"],
  SEAL: ["gilt", "darkBrass", "stone", "machined", "dark", "wax"],
  PETALS: ["rose", "warmSide", "stone", "gilt", "jade"],
  VOWS: ["dark", "darkBrass", "enamel", "gilt", "stone", "glass", "facet"],
  PEARL: ["pearl", "rose", "stone", "gilt"],
  TILES: ["rose", "warmSide", "stone", "gilt", "darkBrass"],
  CRYSTAL: ["facet", "glass"],
  DIAL: ["gilt", "darkBrass", "machined", "stone"],
} as const satisfies Record<SculptureStyle, readonly (keyof typeof finishes)[]>;

function FinishDefs({ proof, style }: { proof: string; style: SculptureStyle }) {
  return (
    <defs>
      {(["ground", ...recipes[style]] as const).map((name) => {
        const colors = finishes[name];
        const id = proof + "-" + name;
        const stops = colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color}/>);
        if (name === "ground") return <radialGradient key={name} id={id}>{stops}</radialGradient>;
        return radii.has(name)
          ? <radialGradient key={name} id={id} cx=".31" cy=".2" r=".93">{stops}</radialGradient>
          : <linearGradient key={name} id={id} x1={name === "satin" ? ".11" : "0"} x2={name === "satin" ? ".5" : "1"} y1="0" y2="1">{stops}</linearGradient>;
      })}
      {style === "DIAL" && <pattern id={proof + "-knurl"} width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M1 0V4" stroke="#291b13" strokeOpacity=".2" strokeWidth="1"/>
        <path d="M2 0V4" stroke="#ffedc1" strokeOpacity=".4" strokeWidth=".75"/>
      </pattern>}
    </defs>
  );
}

const pathOf = (points: readonly Pt[]) => points.map(([x, y], i) => (i ? "L" : "M") + x + " " + y).join(" ") + "Z";
const cuboid = (x1: number, x2: number, y1: number, y2: number, corner: number): Pt[] => [
  [x1 + corner, y1], [x2 - corner, y1], [x2, y1 + corner], [x2, y2 - corner],
  [x2 - corner, y2], [x1 + corner, y2], [x1, y2 - corner], [x1, y1 + corner],
];

// Orthographic projections of volume, not drawn-on borders. The connector
// faces close the front and back outlines on the visible side of the solid.
function FacetedSolid({ silhouette, depth, skin, side, edge }: {
  silhouette: readonly Pt[];
  depth: Pt;
  skin: string;
  side: string;
  edge: string;
}) {
  const [dx, dy] = depth;
  const rear = silhouette.map(([x,y]) => [x + dx, y + dy] as const);
  return (
    <g data-clock-volume="prism">
      <path d={pathOf(rear)} fill={side} stroke={edge} strokeWidth="1.25"/>
      {silhouette.map(([x, y], i) => {
        const j = (i + 1) % silhouette.length;
        const [u, v] = silhouette[j];
        const normal = (v - y) * dx - (u - x) * dy;
        return normal > 0 ? <path key={i} data-clock-facet="side" d={pathOf([[x, y], [u, v], rear[j], rear[i]])}
          fill={side} stroke={edge} strokeWidth="1.05" /> : null;
      })}
      <path d={pathOf(silhouette)} fill={skin} stroke={edge} strokeWidth="1.1"/>
    </g>
  );
}

function RoundSolid({ x, y, rx, ry, depth = 14, dx = 6, face, edge, rim }: {
  x: number; y: number; rx: number; ry: number; depth?: number; dx?: number; face: string; edge: string; rim: string;
}) {
  return (
    <g data-clock-volume="barrel">
      <ellipse cx={x + dx} cy={y + depth} rx={rx} ry={ry} fill={edge} stroke="#503520" strokeWidth="1.25"/>
      <path data-clock-facet="curved-flank" d={`M${x-rx} ${y}a${rx} ${ry} 0 0 0 ${rx*2} 0l${dx} ${depth}
        a${rx} ${ry} 0 0 1 ${-rx*2} 0Z`} fill={edge}/>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={face} stroke={rim} strokeWidth="2"/>
    </g>
  );
}

function RaisedRing({ cx, cy, rx, ry, angle, paint }: {
  cx: number; cy: number; rx: number; ry: number; angle: number; paint: Paint;
}) {
  return (
    <g transform={`rotate(${angle} ${cx} ${cy})`} data-clock-volume="ring">
      <ellipse data-clock-facet="polished-side" cx={cx + 2} cy={cy + 7} rx={rx} ry={ry} fill="none" stroke={paint("darkBrass")} strokeWidth="15"/>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={paint("gilt")} strokeWidth="13"/>
      <ellipse cx={cx} cy={cy} rx={rx - 4.1} ry={ry - 4.1} fill="none" stroke="#fff4cc" strokeOpacity=".72" strokeWidth="1"/>
      <ellipse cx={cx} cy={cy} rx={rx + 4.3} ry={ry + 4.3} fill="none" stroke="#ffe0a6" strokeOpacity=".52" strokeWidth="1.2"/>
    </g>
  );
}

function Stem({ transform, paint }: { transform: string; paint: Paint }) {
  return (
    <g transform={transform}>
      <path d="M1 4C15 -16 33 -59 17 -113" fill="none" stroke="#596843" strokeWidth="2.8"/>
      <path d="M11 -14Q-9 -24 -11 -46Q10 -38 11 -14ZM19 -33Q30 -56 49 -52Q39 -37 19 -33ZM21 -52Q5 -59 3 -77Q19 -74 21 -52ZM22 -69Q27 -86 44 -92Q43 -75 22 -69ZM21 -83Q8 -91 6 -108Q18 -102 21 -83ZM18 -103Q19 -119 28 -126Q33 -112 18 -103Z"
        fill={paint("jade")} stroke="#586b4d" strokeWidth=".6"/>
      <path d="M1 6C15 -16 33 -59 17 -113M10 -16 -8 -40M22 -34 44 -50M20 -54 7 -73M23 -71 41 -88"
        fill="none" stroke="#e8e8bd" strokeOpacity=".7" strokeWidth=".9"/>
      <g fill={paint("gilt")}>
        <circle cx="7" cy="-19" r="3.2"/><circle cx="35" cy="-44" r="2.9"/><circle cx="16" cy="-66" r="2.7"/>
      </g>
    </g>
  );
}

function PorcelainRose({ transform, paint }: { transform: string; paint: Paint }) {
  return (
    <g transform={transform} data-clock-facet="embossed-bloom">
      <circle r="35" fill="#61383a" opacity=".27" transform="translate(4 5)"/>
      {Array.from({ length: 8 }, (_, i) => <path key={i} transform={`rotate(${i * 45})`}
        d="M0 0C-22 -8 -32 -28 -14 -40C-1 -48 15 -42 22 -33C30 -21 19 -5 0 0Z"
        fill={paint("rose")} stroke="#fdf2d9" strokeWidth="1"/>)}
      {Array.from({ length: 6 }, (_, i) => <path key={i} transform={`rotate(${i * 60 + 20})`}
        d="M0 0C-17 -5 -21 -16 -11 -26C-3 -32 11 -29 17 -20Q19 -7 0 0Z"
        fill={paint("rose")} stroke="#f9e6d3" strokeWidth=".85"/>)}
      <circle r="6" fill={paint("gilt")} stroke="#faf0cc" strokeWidth=".8"/>
    </g>
  );
}

function Hardware({ style, paint, proof }: { style:SculptureStyle; paint:Paint; proof:string }) {
  const side = paint("darkBrass");
  const metal = paint("gilt");
  const machined = paint("machined");
  const porcelain = paint("stone");
  const ruby = paint("enamel");
  switch (style) {
    case "MINIMAL":
      return (
        <g>
          <FacetedSolid silhouette={cuboid(15, 375, 13, 105, 13)} depth={[9, 17]} skin={paint("silver")} side={paint("silver")} edge="#917865"/>
          <path d="M33 21H358L370 32V91L357 101H34L22 91V32Z" fill={porcelain} stroke="#fff1d2" strokeWidth="1.8"/>
          <path d="M29 36 34 31H357L364 39M29 78V87L35 94H357L364 86" fill="none" stroke="#ad8057" strokeWidth=".9"/>
          <path d="M30 109H362L381 94M32 113H361L380 99" stroke="#ecd5ac" strokeWidth="1.2" strokeOpacity=".55" fill="none"/>
        </g>
      );
    case "ARCH":
      return (
        <g data-clock-volume="architectural">
          <path data-clock-facet="arch-side" d="M39 219V107C39 48 110 9 198 9S355 48 355 107V219L373 206V96C373 36 300 2 212 2S56 44 56 96V207Z" fill={side} stroke={metal} strokeWidth="1.4"/>
          <path d="M38 211V108C38 53 109 10 198 10S357 53 357 108V211Z" fill={metal} stroke="#c19866" strokeWidth="1.8"/>
          <path d="M48 204V108C48 58 115 20 198 20S346 58 346 108V204Z" fill={paint("dark")} stroke="#fff3cd" strokeOpacity=".66" strokeWidth="1.7"/>
          <path d="M22 201H371V226H22Z" fill={machined} stroke={metal} strokeWidth="1.1"/>
          <path d="M22 201H371L381 192H33Z" fill={metal}/>
          <path d="M371 201 381 192V215L371 226Z" fill={side}/>
        </g>
      );
    case "BOTANICAL":
      return (
        <g>
          <FacetedSolid silhouette={cuboid(12, 376, 12, 159, 15)} depth={[10, 17]} skin={metal} side={side} edge="#66533a"/>
          <path d="M29 25H360L369 35V139L359 151H29L21 139V35Z" fill="#557053" stroke={metal} strokeWidth="2"/>
          <path d="M45 28H347L359 41V133L347 147H45L29 135V41Z" fill={porcelain} stroke={metal} strokeWidth="1.82"/>
          <path d="M17 140 33 158H355L373 142M20 145 33 161H354L375 144" stroke="#e1c898" fill="none" strokeOpacity=".32"/>
        </g>
      );
    case "LETTER":
      return (
        <g data-clock-volume="sealed-stack">
          <path data-clock-facet="envelope-edge" d="M12 107 29 92 390 99V185L377 205H20L12 198Z" fill={side} stroke={metal} strokeWidth="1.6"/>
          <path d="M17 102 199 34 383 103V187H17Z" fill={paint("dark")} stroke="#a27c54" strokeWidth="1.8"/>
          {[8, 4, 0].map((offset) => <path key={offset} transform={`translate(${offset} ${offset})`}
            d="M28 11 372 14 373 173 29 169Z" fill={offset ? paint("warmSide") : porcelain} stroke="#9c7e59" strokeWidth="1.1"/>)}
          <path d="M17 102 200 174 382 102V184L377 197H17Z" fill={ruby} stroke={metal} strokeWidth="1.25"/>
          <path d="M17 197 167 152Q200 141 233 152L377 197Z" fill={paint("satin")} stroke={metal} strokeWidth="1.5"/>
          <path d="M17 197H377L387 188V202H27L17 197Z" fill={side} stroke={metal} strokeWidth=".9"/>
        </g>
      );
    case "RIBBON":
      return (
        <g data-clock-volume="silk-roll">
          <path data-clock-facet="rolled-underside" d="M34 34Q4 44 8 68L12 112Q33 115 68 103L82 81 59 31ZM366 34Q396 44 392 68L388 111Q365 115 331 103L319 81 341 31Z" fill={paint("dark")} stroke={side}/>
          <path d="M13 109Q32 109 45 100V24Q32 27 34 34L22 50 32 68Z" fill={paint("satin")} stroke="#ab866a" strokeOpacity=".75"/>
          <path d="M387 109Q368 109 355 100V24Q368 27 366 34L378 50 368 68Z" fill={paint("satin")} stroke="#ab866a" strokeOpacity=".75"/>
          <path d="M45 100Q200 114 355 100L366 114Q200 132 34 114Z" fill={paint("dark")} stroke={side} strokeWidth="1.9"/>
          <path d="M43 18Q200 36 357 18Q367 63 355 105Q200 118 45 105Q33 63 43 18Z" fill={paint("satin")} stroke={side} strokeWidth="1.4"/>
          <path d="M45 25Q200 43 355 25M49 99Q200 111 351 99" fill="none" stroke={metal} strokeWidth="1.2"/>
        </g>
      );
    case "SEAL":
      return (
        <g>
          <FacetedSolid silhouette={cuboid(56, 338, 168, 226, 13)} depth={[8, 12]} skin={metal} side={side} edge="#7d4d2b"/>
          <path d="M71 173H329L334 222H63Z" fill={porcelain} stroke={metal} strokeWidth="1.8"/>
          <RoundSolid x={196} y={85} rx={88} ry={73} depth={16} dx={9} face={metal} edge={machined} rim={side}/>
          <ellipse cx="196" cy="84" rx="76" ry="63" fill={paint("dark")} stroke="#523318" strokeWidth="3"/>
          <ellipse cx="196" cy="83" rx="72" ry="60" fill={paint("wax")} stroke={metal} strokeWidth="2"/>
          <path d="M109 92Q92 86 79 92L64 103 83 105 109 101M284 92Q301 86 314 92L329 103 310 105 284 101" fill={metal} stroke={side}/>
        </g>
      );
    case "PETALS":
      return (
        <g>
          <FacetedSolid silhouette={[[38,14],[346,13],[365,26],[381,54],[383,137],[371,157],[344,172],[50,174],[26,161],[13,136],[12,56],[24,31]]}
            depth={[6, 16]} skin={paint("rose")} side={paint("warmSide")} edge="#895f5c"/>
          <path d="M29 54Q31 28 62 25H324Q360 23 367 54L374 126Q373 152 344 161L58 162Q26 155 26 132Z"
            fill={porcelain} stroke={metal} strokeWidth="2"/>
          <path d="M38 60Q40 35 65 34H325Q351 33 358 59L365 125Q364 145 339 151H61Q37 144 36 127Z"
            stroke="#bd9683" strokeWidth="1.5" fill="none"/>
        </g>
      );
    case "VOWS":
      return (
        <g>
          <FacetedSolid silhouette={cuboid(15, 375, 17, 166, 18)} depth={[9, 14]} skin={paint("dark")} side={side} edge="#7b5036"/>
          <path d="M31 35H354L363 44V145L354 155H32L24 144V45Z" fill={ruby} stroke={metal} strokeWidth="2"/>
          <path d="M218 47H343L354 61V135L344 146H217L207 134V58Z" fill={porcelain} stroke={metal} strokeWidth="1.7"/>
          <RaisedRing cx={109} cy={88} rx={72} ry={46} angle={-17} paint={paint}/>
          <RaisedRing cx={116} cy={83} rx={69} ry={45} angle={20} paint={paint}/>
        </g>
      );
    case "PEARL":
      return (
        <g>
          <RoundSolid x={196} y={70} rx={184} ry={62} depth={16} dx={7} face={paint("pearl")} edge={paint("rose")} rim={metal}/>
          <ellipse cx="196" cy="68" rx="170" ry="51" fill={porcelain} stroke={metal} strokeWidth="3.9"/>
          <ellipse cx="196" cy="68" rx="164" ry="46" fill="none" stroke="#fff8e9" strokeWidth="1.5"/>
          <path d="M38 25Q69 19 96 24M302 24Q337 25 357 35M28 106Q77 145 186 146" stroke="#fffff4" strokeOpacity=".65" strokeWidth="2.3" fill="none"/>
        </g>
      );
    case "TILES":
      return (
        <>
          {[0, 1, 2, 3].map(i => {
            const x = 14 + i * 95;
            const y = i % 2 ? 19 : 10;
            return (
              <g key={i}>
                <FacetedSolid silhouette={cuboid(x, x + 80, y, y + 100, 8)} depth={[7, 14]} skin={paint("rose")} side={paint("warmSide")} edge="#887061"/>
                <path d={pathOf(cuboid(x + 5, x + 75, y + 6, y + 93, 6))} fill={porcelain} stroke="#fff6d8" strokeWidth="1.2"/>
                <path d={`M${x+4} ${y+106}h73l8 -8`} stroke="#fff1c8" strokeOpacity=".65" strokeWidth="1.6" fill="none"/>
                <ellipse cx={x+40} cy={y+16} rx="3.4" ry="3" fill={paint("darkBrass")} stroke={metal} strokeWidth="1.15"/>
              </g>
            );
          })}
        </>
      );
    case "CRYSTAL": {
      const corners = [[56,16],[334,16],[371,42],[388,72],[369,109],[340,129],[59,129],[31,111],[12,74],[29,42]] as const;
      const table = [[81,41],[309,41],[344,52],[354,73],[341,100],[314,111],[85,111],[55,99],[46,74],[57,53]] as const;
      return (
        <g>
          <FacetedSolid silhouette={corners} depth={[9, 21]} skin={paint("facet")} side={paint("facet")} edge="#6c8a93"/>
          {corners.map(([x, y], i) => {
            const next = (i + 1) % corners.length;
            return (
              <g key={i} data-clock-facet="bevel">
                <path d={pathOf([[x, y],corners[next],table[i]])} fill={i % 3 === 0 ? "#fff5fb" : paint("glass")} stroke="#adc5c8" strokeWidth=".6"/>
                <path d={pathOf([corners[next],table[next],table[i]])} fill={i % 2 === 0 ? "#f8ffffb3" : "#6e9ead8d"} stroke="#edf9f7" strokeWidth=".67"/>
              </g>
            );
          })}
          <path d={pathOf(table)} fill="#f3faf9" stroke="#7ea2ae" strokeWidth="1.45"/>
          <path d="M37 118 63 143H334L363 127 382 96M42 129 65 148H333L364 132 377 115" stroke="#fdffff" strokeOpacity=".73" strokeWidth="1.7" fill="none"/>
        </g>
      );
    }
    case "DIAL":
      return (
        <g>
          <path data-clock-facet="crown" d="M180 31V18H211V31M183 18 179 9 184 4H207L213 9 208 18Z" fill={machined} stroke={side} strokeWidth="1.6"/>
          <RoundSolid x={195} y={111} rx={114} ry={95} depth={18} dx={10} face={metal} edge={machined} rim="#66451f"/>
          <path d="M87 129Q116 198 194 204Q273 205 308 137L313 151Q275 224 202 225Q134 219 93 152Z" fill={`url(#${proof}-knurl)`}/>
          <ellipse cx="195" cy="109" rx="102" ry="85" fill="#543721" stroke="#fff0b7" strokeWidth="2.8"/>
          <ellipse cx="195" cy="107" rx="97" ry="80" fill={porcelain} stroke={metal} strokeWidth="3.4"/>
          <path d="M91 141Q114 203 194 211Q278 203 305 140" stroke="#f9e9b9" strokeWidth="2" fill="none" strokeOpacity=".9"/>
          <ellipse cx="195" cy="107" rx="91" ry="74" fill="none" stroke="#9a744e" strokeWidth=".9"/>
          <path d="M308 108Q340 116 358 137Q375 159 354 180Q340 197 296 192" fill="none" stroke="#37251b" strokeWidth="6"/>
          <path d="M308 106Q340 114 358 135Q375 158 353 177Q338 194 296 190" fill="none" stroke={metal} strokeWidth="3.8" strokeDasharray="4.6 2.4" strokeLinecap="round"/>
        </g>
      );
  }
}

function Ornament({ style, paint }: { style: SculptureStyle; paint: Paint }) {
  const metal = paint("gilt");
  const rim = "#d8ad67";
  switch (style) {
    case "MINIMAL":
      return <path d="M37 31H169M231 31H359M37 91H169M231 91H359M180 31 200 27 220 31M180 91 200 95 220 91" fill="none" stroke={metal} strokeWidth="1.25"/>;
    case "ARCH":
      return (
        <g transform="translate(198 63)" stroke="#ffde9a" strokeWidth="1.6" fill="none">
          {Array.from({ length: 13 }, (_, i) => <path key={i} transform={`rotate(${(i - 6)*14})`} d={i % 2 ? "M0 -21V-31" : "M0 -21V-37"} />)}
          <path d="M-67 0H67M-16 0a16 16 0 0 1 32 0Z" fill={metal}/>
          <path d="M-73 77H73" stroke={metal}/>
        </g>
      );
    case "BOTANICAL":
      return (
        <g>
          <Stem transform="translate(50 133) rotate(-17) scale(.83)" paint={paint}/>
          <Stem transform="translate(347 38) rotate(161) scale(.83)" paint={paint}/>
          <path d="M149 81H186M212 81H249M191 81 199 77 207 81 199 85Z" fill="none" stroke={metal} strokeWidth="1.25"/>
          <path d="M29 44 46 28H345M349 137 365 123" stroke="#fffff5" strokeOpacity=".65" strokeWidth="3" fill="none"/>
        </g>
      );
    case "LETTER":
      return (
        <g>
          <path d="M40 23H185M215 23H360M194 23 200 19 206 23 200 27Z" fill="none" stroke={metal}/>
          <RoundSolid x={199} y={170} rx={22} ry={18} depth={4} dx={2} face={paint("wax")} edge={paint("dark")} rim={metal}/>
          <path d="M200 178C179 165 195 157 200 166C203 157 221 165 200 178Z" fill={metal}/>
        </g>
      );
    case "RIBBON":
      return (
        <g stroke={rim} strokeWidth=".8" fill="none">
          <path d="M46 30Q200 45 354 30M47 93Q200 105 353 93" strokeDasharray="1 3"/>
          <path d="M41 25Q44 47 42 79M358 25Q356 53 358 83" stroke="#fff8df" strokeOpacity=".48"/>
        </g>
      );
    case "SEAL":
      return (
        <g fill="none" stroke={metal}>
          <ellipse cx="196" cy="83" rx="62" ry="52" strokeWidth="1.55"/>
          <ellipse cx="196" cy="83" rx="59" ry="49" strokeWidth=".95" strokeDasharray=".6 3.8"/>
          <path d="M159 53Q196 28 231 53M160 113Q196 132 232 113" strokeWidth="1.25"/>
          <path d="M188 16Q196 5 205 16L202 25H191Z" fill={metal}/>
        </g>
      );
    case "PETALS":
      return (
        <g>
          <Stem transform="translate(52 156) rotate(-36) scale(.59)" paint={paint}/>
          <Stem transform="translate(347 42) rotate(157) scale(.63)" paint={paint}/>
          <PorcelainRose transform="translate(49 136) rotate(-20) scale(.78)" paint={paint}/>
          <PorcelainRose transform="translate(347 48) rotate(26) scale(.72)" paint={paint}/>
          <path d="M192 88H205M198 82V94" stroke={metal} strokeWidth="1.15"/>
        </g>
      );
    case "VOWS":
      return (
        <>
          <FacetedSolid silhouette={[[134,40],[143,27],[162,25],[172,37],[154,53]]} depth={[4,5]} skin={paint("glass")} side={paint("facet")} edge="#d5aa6e"/>
          <path d="M134 40 172 37M143 27 146 40 154 53 160 38 162 25" stroke="#839697" fill="none" strokeWidth=".85"/>
          <path d="M222 76H340M222 112H340" fill="none" stroke={metal}/>
        </>
      );
    case "PEARL":
      return (
        <g>
          <path d="M65 39Q200 66 334 39" stroke={metal} strokeWidth="1.9" fill="none"/>
          {[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17].map((i) => {
            const x = 73 + i * 14.8;
            const y = 53 - ((x - 200)/127) ** 2 * 13.8;
            return <circle key={i} cx={x} cy={y} r={i === 8 || i === 9 ? 4.7 : 3.25} fill={paint("pearl")} stroke={metal} strokeWidth=".75"/>;
          })}
          <ellipse cx="200" cy="50" rx="10" ry="9.4" fill={paint("pearl")} stroke={metal} strokeWidth="1.4"/>
        </g>
      );
    case "TILES":
      return [0,1,2,3].map(i => <path key={i} d={`M${35+i*95} ${21+(i%2 ? 9 : 0)}q10 -13 21 -5q4 5 -2 9`} fill="none" stroke={metal} strokeWidth="2.6" strokeLinecap="round"/>);
    case "CRYSTAL":
      return <path d="M69 40 82 32H315L332 40M62 105 82 115H315L335 103" fill="none" stroke="#fff" strokeWidth="2.1"/>;
    case "DIAL":
      return (
        <g transform="translate(195 107)" fill="none" stroke="#977342">
          {Array.from({ length: 48 }, (_, i) => (
            <path key={i} transform={`rotate(${i*7.5})`} d={i % 4 ? "M0 -73v3" : "M0 -73v7"} strokeWidth={i%4 ? .8 : 1.8} opacity={i%4 ? .6 : 1}/>
          ))}
          <path d="M-31 -53H31M-45 16H45M-31 56H31" stroke={metal} strokeWidth="1"/>
        </g>
      );
  }
}

function Glints({ style }: { style: SculptureStyle }) {
  switch (style) {
    case "CRYSTAL":
      return <path d="M63 16Q66 39 85 43Q66 47 63 70Q60 47 41 43Q60 39 63 16ZM341 107Q344 123 357 126Q344 128 341 146Q339 128 325 126Q338 123 341 107Z" fill="#fffdf5"/>;
    case "DIAL":
      return <path d="M114 65Q153 18 211 32M269 153Q254 170 235 176M186 8H205" fill="none" stroke="#fdf3d6" strokeOpacity=".88" strokeWidth="2.1" strokeLinecap="round"/>;
    case "VOWS":
      return <path d="M166 29 167 18 174 27 184 30 175 36 169 44 166 36 159 33Z" fill="#fafff5"/>;
    case "BOTANICAL":
      return <path d="M33 90 61 38 121 32 42 121ZM305 131 349 55 360 44V93L338 133Z" fill="#fafffa40"/>;
    case "ARCH":
      return <path d="M49 93Q69 47 111 31Q174 10 218 19M351 192h20" fill="none" stroke="#fff5cb" strokeOpacity=".75" strokeWidth="2.5" strokeLinecap="round"/>;
    case "SEAL":
      return <path d="M132 68Q145 37 178 31M243 125 255 110" fill="none" stroke="#ffd99b" strokeWidth="2.4" strokeOpacity=".68" strokeLinecap="round"/>;
    case "PEARL":
      return <path d="M54 33Q77 22 107 24M193 48Q194 44 198 44M279 109Q327 97 350 73" fill="none" stroke="#fff9f5" strokeWidth="2.4" strokeLinecap="round"/>;
    case "LETTER":
      return <path d="M35 14 167 16M28 194l68-20M186 163q4-6 10-7" fill="none" stroke="#fff6e3" strokeWidth="1.8" strokeOpacity=".72" strokeLinecap="round"/>;
    case "PETALS":
      return <path d="M80 27H302M34 45l7 -6M357 144l8 -7" fill="none" stroke="#fffdf4" strokeWidth="2" strokeLinecap="round"/>;
    case "TILES":
      return [0,1,2,3].map(i => <path key={i} d={`M${23+i*95} ${13+(i%2 ? 9 : 0)}h54`} stroke="#fff7d6" strokeWidth="1.5" strokeLinecap="round"/>);
    case "RIBBON":
      return <path d="M59 39Q182 58 333 39M40 99l5 -15M355 88l4 14" stroke="#ffe6cb" strokeOpacity=".62" strokeWidth="1.65" fill="none" strokeLinecap="round"/>;
    case "MINIMAL":
      return <path d="M41 20H188M287 20H351M29 31V43" stroke="#fffbed" strokeWidth="1.9" fill="none" strokeLinecap="round"/>;
  }
}

function Plane({ plane, height, children }: { plane: "base" | "body" | "bezel" | "glint"; height: number; children:ReactNode }) {
  return (
    <svg className={s.plane} data-clock-plane={plane} aria-hidden="true" focusable="false"
      viewBox={`0 0 400 ${height}`} preserveAspectRatio="none">{children}</svg>
  );
}

export const Sculpture = memo(function Sculpture({ style, proof, height, compact }: {
  style: SculptureStyle; proof: string; height: number; compact: boolean;
}) {
  const paint: Paint = (tone) => `url(#${proof}-${tone})`;
  const base = <>
    <FinishDefs proof={proof} style={style}/>
    <ellipse cx="202" cy={height * .905} rx={style === "DIAL" ? 140 : 190} ry={height*.083} fill={paint("ground")}/>
  </>;
  const body = <Hardware style={style} paint={paint} proof={proof}/>;
  const bezel = <Ornament style={style} paint={paint}/>;
  const glint = <Glints style={style}/>;
  if (compact) return (
    <svg className={s.plane} data-clock-plane="specimen" aria-hidden="true" focusable="false"
      viewBox={`0 0 400 ${height}`} preserveAspectRatio="none">
      <g data-clock-plane="base">{base}</g>
      <g data-clock-plane="body">{body}</g>
      <g data-clock-plane="bezel">{bezel}</g>
      <g data-clock-plane="glint">{glint}</g>
    </svg>
  );
  return (
    <>
      <Plane plane="base" height={height}>{base}</Plane>
      <Plane plane="body" height={height}>{body}</Plane>
      <Plane plane="bezel" height={height}>{bezel}</Plane>
      <Plane plane="glint" height={height}>{glint}</Plane>
    </>
  );
});
