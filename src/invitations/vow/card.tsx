"use client";

import Image from "next/image";
import type { CoverCrop } from "@/features/constructor/lib/photo-composer";
import { coverPortrait } from "../cover-frame";
import { Names } from "../interactive-scenes";
import type { Layout } from "../kadr/layout";
import { designLayers } from "../layout-layers";
import "./fonts.css";
import s from "./card.module.css";

type Props = {
  first: string;
  second: string;
  photos?: (string | null | undefined)[];
  crops?: CoverCrop[];
  layout?: Layout;
};

export function VowCard({ first, second, photos = [], crops, layout }: Props) {
  const count = photos.filter(Boolean).length;
  const { root, sheet, part, words, extras } = designLayers(layout, count);
  const index = photos.findIndex(Boolean);
  const src = photos[index];
  const photo = src && coverPortrait("VOW", src, crops?.[index], true, false, false);
  return <span data-invitation-cover="vow" className={s.card + " " + root}>
    <span className={s.letter} data-photo={!!photo} {...sheet("HERO")}>
      {photo && <span className={s.print} {...part("HERO","strip")}>
        <Image alt="" src={photo.url} fill unoptimized style={{
          objectFit:photo.fit, objectPosition:photo.position, transformOrigin:photo.position, transform:"scale("+photo.zoom+")",
        }}/>
      </span>}
      <span className={s.text}>
        <span className={s.label} {...part("HERO","label")}>{words("HERO","label","Мы женимся")}</span>
        <Names s={s} couple={[first,second]} layer={part("HERO","names")}/>
      </span>
      {extras("HERO")}
    </span>
  </span>;
}
