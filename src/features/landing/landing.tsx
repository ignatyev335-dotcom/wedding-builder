import { showcase, type Catalogue } from "@/features/onboarding/lib/demo-content";
import { themesFor } from "@/features/onboarding/lib/editorial-themes";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import {Atelier} from "./atelier";

type Copy = Partial<Omit<ProductVisualConfig["landing"], "sections">>;
const featured = ["do-luny-i-obratno","v-tsvetu","dva-lebedya","gorko","okna-naprotiv","vashe-mesto","do-vstrechi","vspyshka","golubaya-gortenziya","more-na-dvoih","oranzhereya","in-frame","svet","eshche-kadr","na-povtore","sladko","barhatny-sezon","siniy-chas"];

export function Landing({ copy = {}, catalogue = {} }: { copy?: Copy; catalogue?: Catalogue }) {
  const covers = themesFor(catalogue).map(theme => {
    const {slug,name} = theme;
    const demo = catalogue[slug]?.demo;
    const rank = featured.indexOf(slug);
    const {partnerOneName:first,partnerTwoName:second,weddingDate:date} = showcase(theme,demo);
    const cover = {first,second,date};
    return {slug,name,cover,rank:rank < 0 ? featured.length : rank};
  }).sort((a,b)=>a.rank-b.rank);
  return <>
    <ProductPreviewBridge screen="landing"/>
    <Atelier covers={covers} copy={copy}/>
  </>;
}
