import type { DemoCover } from "@/features/onboarding/lib/demo-content";
import { LemonCard } from "./limonaia/card";
import { MinimalCard } from "./duet/minimal";
import { KadrCard } from "./kadr/card";
import { KeepsakeCard } from "./keepsakes/cover";
import { HydrangeaCard } from "./hydrangea/card";
import { TeremCard } from "./terem/card";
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

export function CollectionCard({slug,cover,wide=false}:{slug:string;cover:DemoCover;wide?:boolean}) {
  if (slug==="eshche-kadr") return <KadrCard {...cover}/>;
  const props={first:cover.first,second:cover.second,photo:cover.photos[0],layout:cover.layout};
  switch (slug) {
    case "siniy-chas":return <KeepsakeCard theme="volga" {...props}/>;
    case "golubaya-gortenziya":return <HydrangeaCard {...props}/>;
    case "reznoy-terem":return <TeremCard {...props}/>;
    case "alyy-platok":return <ScarfCard {...props}/>;
    case "beloe-tisnenie":return <EmbossCard {...props}/>;
    case "svadebnaya-vecherinka":return <PartyCard {...props}/>;
    case "mayskaya-siren":return <LilacCard {...props}/>;
    case "barhatny-sezon":return <RivieraCard {...props}/>;
    case "sladko":return <SweetCard {...props}/>;
    case "na-povtore":return <KeepsakeCard theme="record" {...props}/>;
    case "svet":return <SvetCard {...props}/>;
    case "vspyshka":return <FlashCard {...props}/>;
    case "oranzhereya":return <IrisCard {...props}/>;
    case "limoni-amalfi":return <LemonCard {...props}/>;
    case "more-na-dvoih":return <SeaCard wide={wide} {...props}/>;
    default:return <MinimalCard {...props}/>;
  }
}
