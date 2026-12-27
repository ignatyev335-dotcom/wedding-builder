"use client";

import Image from "next/image";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./emboss.module.css";

export function Monogram({couple}:{couple:[string,string]}) {
  const [first,second]=couple.map(name=>Array.from(name.trim())[0]?.toUpperCase());
  return <><span>{first}</span><i>{second}</i></>;
}

function Photo({frame,card}:{frame:Portrait;card:boolean}) {
  const sample=frame.url==="/invitations/emboss/couple.webp";
  return <Image alt={card?"":"Фото пары"} unoptimized width={800} height={946} loading={card?"lazy":"eager"}
    src={frame.url} style={{objectFit:frame.fit,objectPosition:sample?"50% 45%":frame.position,
      transformOrigin:sample?"53% 24%":frame.position,transform:"scale("+(sample?1.225:frame.zoom)+")"}}/>;
}

export function Cameo({couple,photo,phone,layout,card=false}:{
  couple:[string,string];photo?:Portrait;phone?:Portrait;layout?:Layout;card?:boolean;
}) {
  const {part,extras}=designLayers(layout,photo ? 1 : 0);
  const Title=card?"span":"h1";
  const variant=photo && phone && (phone.url!==photo.url || phone.position!==photo.position || phone.zoom!==photo.zoom || phone.fit!==photo.fit);
  return <>
    <span className={s.window} {...part("HERO","strip")}>
      {photo ? <span className={s.picture}>
        <Photo frame={photo} card={card}/>
        {variant && <Photo frame={phone} card={card}/>}
      </span> : <span className={s.initials} aria-hidden="true"><Monogram couple={couple}/></span>}
    </span>
    <Title className={s.sign} {...part("HERO","names")}>
      <Names s={s} couple={couple}/><span className={s.bow}/>
    </Title>
    {extras("HERO")}
  </>;
}

export function EmbossCard({layout,first,second,photo}:{layout?:Layout;first:string;second:string;photo?:string|null}) {
  const {root,sheet}=designLayers(layout,photo ? 1 : 0);
  return <span data-invitation-cover="emboss" className={s.card+" "+root}>
    <span className={s.cover} {...sheet("HERO")}>
      <Cameo card layout={layout} couple={[first,second]} photo={photo ? {url:photo,fit:"cover",position:"center",zoom:1} : undefined}/>
    </span>
  </span>;
}
