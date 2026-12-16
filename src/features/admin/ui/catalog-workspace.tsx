"use client";

import { useState } from "react";

import type { InvitationTemplateOption } from "@/entities/wedding/model";
import { CatalogDesigns, CatalogLayout, type CatalogSection } from "./catalog-layout";
import { ContentCatalogPanel } from "./content-catalog-panel";

export function CatalogWorkspace({ templates }: { templates: InvitationTemplateOption[] }) {
  const [active, setActive] = useState<CatalogSection>("texts");

  return <CatalogLayout active={active} onChange={setActive}>
    <div hidden={active !== "texts"}>
      <ContentCatalogPanel initialTemplates={templates}/>
    </div>
    {active === "designs" ? <CatalogDesigns mode="live"/> : <div id="catalog-designs" hidden/>}
  </CatalogLayout>;
}
