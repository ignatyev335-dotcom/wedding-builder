import Image from "next/image";
import { useId, type CSSProperties } from "react";
import s from "./svet.module.css";

const clamp = (v:number) => Math.max(0, Math.min(1,v));

// The glass has a pale centre. Map it to the selected colour, preserving white reflections.
function transmission(channel:number) {
  return Array.from({length:65}, (_,i) => {
    const t=i/64;
    const body=channel*(.16+.84*clamp(t/.79)**2);
    const highlight=clamp((t-.79)/.195)**1.6;
    return clamp(body+(1-body)*highlight).toFixed(4);
  }).join(" ");
}

function Glass({color}:{color:string}) {
  const id = "facet"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const rgb = [1,3,5].map(k=>parseInt(color.slice(k,k+2),16)/255);
  const lum = rgb[0]*.213+rgb[1]*.715+rgb[2]*.072;
  const spill = "rgba("+rgb.map(v=>Math.round(v*166+30)).join(",")+","+(.32-.14*lum)+")";
  return <span className={s.tile} style={{"--spill":spill} as CSSProperties}>
    <svg aria-hidden="true" width="0" height="0" style={{position:"absolute"}}>
      <defs><filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
        <feColorMatrix type="matrix" values="0.213 0.715 0.072 0 0  0.213 0.715 0.072 0 0  0.213 0.715 0.072 0 0  0 0 0 1 0"/>
        <feComponentTransfer>
          <feFuncR type="table" tableValues={transmission(rgb[0])}/>
          <feFuncG type="table" tableValues={transmission(rgb[1])}/>
          <feFuncB type="table" tableValues={transmission(rgb[2])}/>
          <feFuncA type="linear" slope={.988-.059*lum}/>
        </feComponentTransfer>
      </filter></defs>
    </svg>
    <Image unoptimized width={338} height={515} alt="" src="/invitations/svet/facet.webp" style={{filter:"url(#"+id+")"}}/>
  </span>;
}

export function Palette({colors,layer}:{colors:string[];layer?:React.HTMLAttributes<HTMLDivElement>}) {
  const cols=colors.length;
  const narrow=cols>5 ? Math.ceil(cols/2) : cols;
  const side=(n:number)=>((94-(n-1)*1.6)/n)+"%";
  return <div {...layer} className={s.tiles} role="img" aria-label="Палитра дресс-кода"
    style={{...layer?.style,"--wide":side(cols),"--small":side(narrow)} as CSSProperties}>
    {colors.map((color,i)=><Glass key={i} color={color}/>)}
  </div>;
}
