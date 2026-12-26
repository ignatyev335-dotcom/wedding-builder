import Link from "next/link";
import styles from "./page.module.css";
import { connection } from "next/server";
import { readWorkshop } from "@/features/admin/server/template-layout";
import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { showcase } from "@/features/onboarding/lib/demo-content";
import { designPreset } from "@/invitations/presets";
import { archivedDesign, editionForSlug, isCanvas } from "@/invitations/registry";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";

export async function DemoInvitation({theme,after=false,coverOptions}: {
  theme: EditorialTheme;after?:boolean;coverOptions?:Promise<{cover?:string|string[]}>;
}) {
  await connection();
  const state = (await readWorkshop(theme.slug).catch(()=>null))?.state;
  const layout = state?.releases[0]?.layout;
  const party = theme.slug==="svadebnaya-vecherinka";
  const edition = editionForSlug(theme.slug);
  const preset = designPreset(edition);
  const active = theme.code==="EDITORIAL" && !archivedDesign(theme.slug) && !isCanvas(theme.slug);
  const showChoices = active && coverOptions && !after;
  const cover = showChoices && preset.optionalPhoto ? (await coverOptions)?.cover : undefined;
  const demo = state?.demo;
  const data = showcase(theme,(cover==="plain" || cover==="photo")
    ? {...demo,count:cover==="plain" ? 0 : preset.coverLimit} : demo,after);
  if (theme.slug==="eshche-kadr") data.templateLayout=layout;
  else if (layout) data.templateLayouts = {[edition]:layout};
  return <>
    {showChoices && <nav className={styles.whisperChoices} aria-label="Варианты приглашения">
      {preset.optionalPhoto ? <>
        <Link aria-current={data.coverPhoto ? "page" : undefined} href={`/demo/${theme.slug}?cover=photo`}>С фото</Link>
        <Link aria-current={!data.coverPhoto ? "page" : undefined} href={`/demo/${theme.slug}?cover=plain`}>Без фото</Link>
      </> : <Link aria-current="page" href={`/demo/${theme.slug}`}>Приглашение</Link>}
      <Link href={`/demo/${theme.slug}/after-wedding`}>После свадьбы</Link>
    </nav>}
    <PublicInvitation initialData={data} personalizedGuest={!after && (active || theme.slug==="limoni-amalfi") ? {
      id:"demo-couple", name:party ? "Аня" : "Анна", partnerName:party ? "Лёша" : "Илья", isCouple:true,
      salutation:state?.demo?.greeting ?? (party ? data.blockHeadings?.WELCOME : undefined) ?? "Дорогие Анна и Илья!", status:"PENDING", magicToken:"",
    } : null} />
  </>;
}
