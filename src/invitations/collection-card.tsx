import type { DemoCover } from "@/features/onboarding/lib/demo-content";
import { MinimalCard } from "./duet/minimal";
import { LunaCard } from "./luna/card";
import { BloomCard } from "./bloom/card";
import { LakeCard } from "./lake/card";
import { KissCard } from "./kiss/card";
import { WindowsCard } from "./windows/card";
import { TableCard } from "./table/card";
import { VowCard } from "./vow/card";
import { KadrCard } from "./kadr/card";
import { KeepsakeCard } from "./keepsakes/cover";
import { HydrangeaCard } from "./hydrangea/card";
import { ScarfCard } from "./scarf/card";
import { EmbossCard } from "./emboss/card";
import { PartyCard } from "./party/card";
import { LilacCard } from "./lilac/card";
import { RivieraCard } from "./riviera/card";
import { SweetCard } from "./sweet/card";
import { SvetCard } from "./svet/card";
import { FlashCard } from "./flash/card";
import { IrisCard } from "./iris/cover";
import { SeaCard } from "./sea/card";
import s from "./collection-card.module.css";

type Props = {
  slug: string;
  cover: Pick<DemoCover, "first" | "second" | "date">;
  miniature?: boolean;
};

// A catalogue print deliberately accepts no demonstration or portrait photos.
export function CollectionCard({slug, cover, miniature}: Props) {
  return <span className={s.sheet} data-print={slug} data-mini={miniature || undefined} aria-hidden="true">
    {miniature && !["do-vstrechi","vashe-mesto","okna-naprotiv","gorko","dva-lebedya","v-tsvetu","do-luny-i-obratno"].includes(slug) ? <span className={s.face}><span className={s.art}/></span> :
      <span className={s.mount}><Print slug={slug} cover={cover}/></span>}
  </span>;
}

function Print({slug,cover}: Props) {
  const props = {first:cover.first, second:cover.second};
  switch (slug) {
    case "do-luny-i-obratno":return <LunaCard {...props}/>;
    case "v-tsvetu":return <BloomCard {...props}/>;
    case "dva-lebedya":return <LakeCard {...props}/>;
    case "gorko":return <KissCard {...props}/>;
    case "okna-naprotiv":return <WindowsCard {...props}/>;
    case "vashe-mesto":return <TableCard {...props}/>;
    case "do-vstrechi":return <VowCard {...props}/>;
    case "eshche-kadr":return <KadrCard {...props} date={cover.date} photos={["/invitations/kadr/camera.webp"]}/>;
    case "siniy-chas":return <KeepsakeCard theme="volga" photo="/invitations/volga/river.webp" {...props}/>;
    case "golubaya-gortenziya":return <HydrangeaCard {...props}/>;
    case "alyy-platok":return <ScarfCard photo="/invitations/scarf/volga.webp" {...props}/>;
    case "beloe-tisnenie":return <EmbossCard {...props}/>;
    case "svadebnaya-vecherinka":return <PartyCard {...props}/>;
    case "mayskaya-siren":return <LilacCard {...props}/>;
    case "barhatny-sezon":return <RivieraCard {...props}/>;
    case "sladko":return <SweetCard {...props}/>;
    case "na-povtore":return <KeepsakeCard theme="record" {...props}/>;
    case "svet":return <SvetCard {...props}/>;
    case "vspyshka":return <FlashCard colorPhotos {...props}/>;
    case "oranzhereya":return <IrisCard {...props}/>;
    case "more-na-dvoih":return <SeaCard {...props}/>;
    default:return <MinimalCard photo="/invitations/duet/bands.webp" {...props}/>;
  }
}
