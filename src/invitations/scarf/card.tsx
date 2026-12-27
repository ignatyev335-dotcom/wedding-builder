"use client";

import Image from "next/image";
import type { Portrait } from "../contract";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import s from "./scarf.module.css";

function Photo({ portrait, small }: { portrait: Portrait; small?: boolean }) {
  const { url, position, zoom, fit } = portrait;
  return <Image alt={small ? "" : "Портрет пары"} unoptimized width={1000} height={1000}
    loading={small ? "lazy" : "eager"} src={url} style={{ objectPosition: position, objectFit: fit,
      transformOrigin: position, transform: "scale(" + zoom + ")" }}/>;
}

type CoverProps = { couple: [string, string]; portrait?: Portrait; phone?: Portrait; layout?: Layout; small?: boolean };

export function ScarfCover({ couple, portrait, phone, layout, small }: CoverProps) {
  const { part, extras, words } = designLayers(layout, portrait ? 1 : 0);
  const Title = small ? "span" : "h1";
  const variant = phone && portrait && (phone.url !== portrait.url || phone.zoom !== portrait.zoom ||
    phone.position !== portrait.position || phone.fit !== portrait.fit);
  return <>
    {portrait && <span className={s.portrait} {...part("HERO", "strip")}>
      <Photo portrait={portrait} small={small}/>
      {variant && <Photo portrait={phone} small={small}/>}
    </span>}
    <span className={s.shawl}>
      <span className={s.lettering}>
        <span className={s.kicker} {...part("HERO","title")}>{words("HERO","title","Приглашение на свадьбу")}</span>
        <Title className={s.sign} {...part("HERO","names")}>
          <Names s={s} couple={couple} fluid/>
        </Title>
      </span>
    </span>
    {extras("HERO")}
  </>;
}

export function ScarfCard({ first, second, photo, layout }: {
  first: string; second: string; photo?: string | null; layout?: Layout;
}) {
  const { sheet, root } = designLayers(layout, photo ? 1 : 0);
  return <span data-invitation-cover="scarf" className={s.card + " " + root}>
    <span className={s.cover} {...sheet("HERO")}>
      <ScarfCover small couple={[first, second]} layout={layout}
        portrait={photo ? { url:photo, fit:"cover", zoom:1, position:"center" } : undefined}/>
    </span>
  </span>;
}
