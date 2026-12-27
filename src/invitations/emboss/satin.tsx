import { useId } from "react";
import s from "./emboss.module.css";

// Rendered grey around 55% is the base dye; bright specular folds reflect the light.
function dye(value:number) {
  return [.22*value, .46*value, .65*value, .81*value, .96*value,
    value+.11*(1-value), value+.38*(1-value), value+.72*(1-value), 1].join(" ");
}

export function Satin({color,index}:{color:string;index:number}) {
  const id="satin"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const [r,g,b]=[1,3,5].map(k=>parseInt(color.slice(k,k+2),16)/255);
  return <span className={s.swatch} role="img" aria-label={"Оттенок "+(index+1)+": "+color}>
    <svg aria-hidden="true" width="0" height="0">
      <defs><filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
        <feComponentTransfer>
          <feFuncR type="table" tableValues={dye(r)}/>
          <feFuncG type="table" tableValues={dye(g)}/>
          <feFuncB type="table" tableValues={dye(b)}/>
        </feComponentTransfer>
      </filter></defs>
    </svg>
    <span style={{filter:"url(#"+id+")",backgroundPosition:(index%8)*100/7+"% 0"}}/>
  </span>;
}
