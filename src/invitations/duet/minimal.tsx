import { designLayers } from "../layout-layers";
import type { Layout } from "../kadr/layout";
import Image from "next/image";
import type { Invitation, Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import s from "./duet.module.css";

export function MinimalCard({layout,first,second,photo}:{layout?:Layout;first:string;second:string;photo?:string|null}) {
  const {root,part,sheet,extras}=designLayers(layout,photo ? 1 : 0);
  const strip=part("HERO","strip");
  const names=part("HERO","names");
  return <span className={s.card+" "+root} {...sheet("HERO")} data-invitation-cover="in-frame">
    {photo && <Image {...strip} src={photo} alt="" width={500} height={625} unoptimized/>}
    <span {...names}><Names s={s} couple={[first,second]}/></span>
    {extras("HERO")}
  </span>;
}

function Frame({photo}:{photo:Portrait}) {
  return <Image alt="" src={photo.url} loading="eager" width={1000} height={1250} unoptimized
    style={{objectFit:photo.fit,objectPosition:photo.position,transformOrigin:photo.position,transform:"scale("+photo.zoom+")"}}/>;
}

export function MinimalCover({data,layout}:{data:Invitation;layout?:Layout}) {
  const {part,words}=designLayers(layout);
  const {portrait,mobilePortrait,thanks,couple}=data;
  return <div className={s.minimalCover}>
    {portrait && <div className={s.frame} {...part("HERO","strip")}>
      <Frame photo={portrait}/>
      {mobilePortrait && (mobilePortrait.url!==portrait.url || mobilePortrait.position!==portrait.position ||
        mobilePortrait.zoom!==portrait.zoom || mobilePortrait.fit!==portrait.fit) && <Frame photo={mobilePortrait}/>}
    </div>}
    {!thanks && <div className={s.caption}>
      <h1 {...part("HERO","names")}><Names s={s} couple={couple}/></h1>
      <p {...part("HERO","label")}>{words("HERO","label","Приглашение на свадьбу")}</p>
    </div>}
  </div>;
}
