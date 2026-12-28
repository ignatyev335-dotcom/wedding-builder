import type { CSSProperties } from "react";
import { centeredCrop, cropFit, cropPosition, cropZoom } from "@/features/constructor/lib/photo-composer";
import { displayDate } from "@/features/landing/try-on";
import type { GalleryProof } from "./design-proof";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { Poster } from "@/invitations/kadr/card";
import kadr from "@/invitations/kadr/kadr.module.css";
import d from "./studio-design.module.css";

export function DesignThumbnail({ proof, print = false }: { proof: GalleryProof; print?: boolean }) {
  const { card, frames, sample } = proof;
  const date = print && card.photoComposer.edition === "MINIMAL" && displayDate(card.weddingDate, "");
  const strip = card.photoComposer.edition === "KADR";
  const crop = !strip && card.photo && !sample ? card.photoComposer.cropMobile ?? centeredCrop : undefined;
  // The unwrapped photo in a minimal card must not grow over the names below it.
  const inset = (fraction: number) => fraction * (1 - 1 / cropZoom(crop)) * 100 + "%";
  const style = crop && {
    "--photo-position": cropPosition(crop),
    "--photo-fit": cropFit(crop),
    "--photo-zoom": cropZoom(crop),
    "--photo-clip": `inset(${inset(crop.y)} ${inset(1 - crop.x)} ${inset(1 - crop.y)} ${inset(crop.x)})`,
  } as CSSProperties;

  return <span className={d.thumb} data-print={print || undefined} data-dated={!!date || undefined} data-framed={crop ? true : undefined} style={style}>
    <span className={d.art} aria-hidden="true">
      {strip ? <span className={kadr.card} data-invitation-cover="kadr">
        <Poster card layout={card.templateLayout} frames={frames}
          couple={[card.partnerOneName, card.partnerTwoName]} date={card.weddingDate}/>
      </span> : <InvitationCover compact {...card}/>}
    </span>
    {date && <time dateTime={card.weddingDate}>{date}</time>}
    {sample && !print && <span className={d.sample}>Демо-фото</span>}
  </span>;
}
