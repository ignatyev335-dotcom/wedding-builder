import Image from "next/image";
import type { EventIconCode } from "@/entities/wedding/model";

export type Artwork = "volga" | "record";
const dimensions = {
  "volga/book": [626,540],
  "volga/calendar": [1488,1648],
  "volga/compass": [416,416],
  "volga/dawn": [586,370],
  "volga/eyelet": [172,172],
  "volga/filigree": [785,311],
  "volga/gilt": [260,260],
  "volga/pen": [1116,143],
  "volga/pin": [586,586],
  "volga/portrait": [625,625],
  "volga/silk": [260,830],
  "volga/wax": [528,528],
  "volga/river": [1254,1254],
  "volga/station": [1536,1024],
  "record/arm": [820,1540],
  "record/bands": [880,680],
  "record/cable": [1250,970],
  "record/clip": [430,650],
  "record/enamel": [480,480],
  "record/grommet": [160,160],
  "record/headset": [990,779],
  "record/knob": [260,260],
  "record/lacquer": [1872,1860],
  "record/mic": [517,900],
  "record/pen": [1070,141],
  "record/portrait": [1920,1984],
  "record/wheel": [1480,1480],
} as const;

export function Art({src,className,eager=false}:{src:keyof typeof dimensions;className?:string;eager?:boolean}) {
  const [width,height]=dimensions[src];
  return <Image alt="" unoptimized className={className} loading={eager?"eager":"lazy"}
    width={width} height={height} src={"/invitations/"+src+".webp"}/>;
}

const paths = {
  welcome: {
    record:"M5 10 3 3h7l-1 7q-2 4-4 0M7 12v8M4 20h6 M15 10l-2-7h7l-1 7q-2 4-4 0M17 12v8M14 20h6",
    volga:"M2 5l8-2 1 4q.8 4-2.9 5t-5-3ZM8 12l2 8M7 21l6-1.6M14 4l8 2-1 4q-1 4-5 3t-3-5ZM16 13l-2 7m-2.5-.6 6 1.7M4 8l6-1m4 0 6 2",
  },
  vows: {
    record:"M15 14a6 6 0 1 1-12 0 6 6 0 1 1 12 0M21 14a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 6l-2-3h4Z",
    volga:"M15 14A6.2 6.2 0 1 1 2.6 14 6.2 6.2 0 1 1 15 14M21.4 14A6.2 6.2 0 1 1 9 14 6.2 6.2 0 1 1 21.4 14M12 1v4M10 3h4M5 4l1 1M18 5l1-1",
  },
  dinner: {
    record:"M3 16a9 9 0 0 1 18 0ZM2 19h20M12 6V4M10 4h4M7 13l1-2",
    volga:"M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 4v16M1 4v5q2 3 4 0V4M21 20V4q-3 3-2 8h2M8 5a8 8 0 0 1 8 0M8 19q4 2 8 0",
  },
  dance: {
    record:"M10 17V6L21 3V15M10 9l11-3M10 17a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0 M21 15a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0",
    volga:"M9 17V6L21 2v13M9 9l12-4M9 17q-1-3-5 0t0 4q5 0 5-4M21 15q-1-3-5 0t0 4q5 0 5-4M4 3v6M1.5 6h5",
  },
  cake: {
    record:"M3 20h18V11H3ZM7 11V7h10v4M12 6V4M3 14q3 4 6 0 3 4 6 0 3 4 6 0M12 3l1-1",
    volga:"M2 21h20M4 20v-7h16v7M7 13V8h10v5M12 5l-1-2 1-2 1 2Z M4 15q2.6 4 5.3 0 2.7 4 5.4 0 2.7 4 5.3 0",
  },
  photo: "M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  flowers: {
    record:"M12 12C-1 16 4 2 9 6 8 0 16 0 15 6 20 2 25 16 12 12v10M12 21q0-5-7-5 0 5 7 5M12 20q0-5 7-5 0 5-7 5M12 12 9 9M12 12l3-3",
    volga:"M12 22V11C2 12 3 6 4 3q4 0 5 2l3-3 3 3q2-2 5-2c1 6-1 8-8 8M8 5l4 6 4-6M12 19q0-5-8-5 1 5 8 5ZM12 21q0-6 8-6-2 6-8 6",
  },
  party: "M3 21 7 8l9 9Z M9 10l5 5M13 8l6-6M16 10q5-4 5 1M9 5q0-3-3-2M19 15h1M14 2v1M6 14l4 4",
  heart: {
    record:"M12 20.5 3.8 12C-1 6 6 0 12 6.7 18 0 25 6 20.2 12Z",
    volga:"M12 21C9 18 2 13 2 8c0-6 7-7 10-1 4-6 10-4 10 1 0 5-6 9-10 13ZM6 7l-.5 2",
  },
  neutral: "M10 3Q10 11 2 12 10 13 10 21 11 13 18 12 11 11 10 3ZM18 2v6m-3-3h6M18 16v5m-2.5-2.5h5",
  travel: {
    record:"M4 17v-6l3-6h10l3 6v6ZM4 11h16M6 18v2h2v-2m8 0v2h2v-2M7 14h1m8 0h1",
    volga:"M4 17V7q0-4 4-4h8q4 0 4 4v10q0 2-3 2H7q-3 0-3-2ZM4 12h16M4 6h16M6 19v2h2m8 0h2v-2M7 15h1m8 0h1",
  },
  prev: "M14 5 7 12l7 7M7 12h13",
  next: "M10 5 17 12l-7 7M4 12h13",
};

export function Icon({theme,name,className,size}:{theme:Artwork;name:EventIconCode|"prev"|"next";className?:string;size?:number}) {
  if(name==="none") return null;
  const path=paths[name];
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" width={size} height={size}
    stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={typeof path==="string"?path:path[theme]}/>
  </svg>;
}

export function Stars({s}:{s:Record<string,string>}) {
  return <span aria-hidden="true" className={s.stars}>{Array.from({length:10},(_,i)=>
    <svg key={i} className={s.star} viewBox="0 0 40 40"><path fill="currentColor"
      d="M20 0C22 17 23 18 40 20 23 22 22 23 20 40 18 23 17 22 0 20 17 18 18 17 20 0"/></svg>)}</span>;
}

export function Wake({className}:{className:string}) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 170 18" fill="none">
    {[0,1,2].map(i=><path key={i} d={"M"+(8+i*6)+" "+(3+i*5)+"q 10 -4 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0"}/>)}
  </svg>;
}

export function Underline({className}:{className:string}) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 210 18">
    <path stroke="currentColor" strokeWidth="2.7" fill="none" d="M3 14 Q48 0 194 5 Q214 5 186 7 Q80 8 52 15"/>
  </svg>;
}

export function TourBus({className}:{className:string}) {
  return <svg className={className} viewBox="0 0 240 136" fill="none" aria-hidden="true">
    <g stroke="#1e1b19" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M25 51h19M7 63h30M18 75h14M4 92h29" stroke="currentColor"/>
      <path d="M72 33V21h84v12M66 21h97"/>
      <rect x="84" y="6" width="62" height="15" rx="5" fill="#fff8e6"/>
      <path d="M96 7v13m38-13v13M110 8V3h10v5"/>
      <path d="M46 101V47q0-16 17-16h118q13 0 18 12l12 27q6 4 6 15v20H46Z" fill="#fff8e6"/>
      <path d="M46 69h163q8 4 8 16v20H46Z" fill="currentColor"/>
      <path d="M57 44h28v17H57zM96 44h28v17H96zM135 44h23v17h-23zM169 44h20l8 17h-28Z" fill="#1e1b19"/>
      <path d="m67 47-6 10m45-10-6 10m45-10-6 10m42-10-6 10" stroke="#c6def9"/>
      <path d="M47 77h143M52 87h11m-11 6h9" stroke="#fff8e6"/>
      <path d="M217 85h-5a5 5 0 0 0 0 10h5M42 101h181v7H42Z" fill="#fff8e6"/>
      <path d="M132 100q-16-10-8-16 4-3 8 2 4-5 8-2 8 6-8 16" stroke="none" fill="#fff8e6"/>
    </g>
    {[85,178].map(x=><g key={x} transform={"translate("+x+" 108)"}>
      <circle r="22" fill="#1e1b19" stroke="#fff8e6" strokeWidth="3"/>
      <path d="M-17 0a17 17 0 0 1 17-17M-13 0A13 13 0 0 1 0-13M17 0A17 17 0 0 1 0 17M13 0A13 13 0 0 1 0 13" stroke="#fff8e6"/>
      <circle r="8" fill="currentColor"/><circle r="2" fill="#fff8e6"/>
    </g>)}
  </svg>;
}
