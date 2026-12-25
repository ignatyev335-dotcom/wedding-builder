import Link from "next/link";
import styles from "./page.module.css";
import { connection } from "next/server";
import { readWorkshop } from "@/features/admin/server/template-layout";
import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { showcase } from "@/features/onboarding/lib/demo-content";
import { editionForSlug } from "@/invitations/registry";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";

export async function DemoInvitation({theme,after=false,coverOptions}: {
  theme: EditorialTheme;after?:boolean;coverOptions?:Promise<{cover?:string|string[]}>;
}) {
  await connection();
  const state = (await readWorkshop(theme.slug).catch(()=>null))?.state;
  const layout = state?.releases[0]?.layout;
  const party = theme.slug==="svadebnaya-vecherinka";
  const switchable = (party || theme.slug==="svet" || theme.slug==="golubaya-gortenziya" || theme.slug==="mayskaya-siren") && coverOptions && !after;
  const cover = switchable ? (await coverOptions)?.cover : undefined;
  const demo = state?.demo;
  const data = showcase(theme,switchable && (cover==="plain" || cover==="photo")
    ? {...demo,count:cover==="plain" ? 0 : 1} : demo,after);
  if (theme.slug==="eshche-kadr") data.templateLayout=layout;
  else if (layout) data.templateLayouts = {[editionForSlug(theme.slug)]:layout};
  return <>
    {switchable && <nav className={styles.whisperChoices} aria-label="Варианты приглашения">
      <Link aria-current={data.coverPhoto ? "page" : undefined} href={`/demo/${theme.slug}?cover=photo`}>С фото</Link>
      <Link aria-current={!data.coverPhoto ? "page" : undefined} href={`/demo/${theme.slug}?cover=plain`}>Без фото</Link>
      <Link href={`/demo/${theme.slug}/after-wedding`}>После свадьбы</Link>
    </nav>}
    <PublicInvitation initialData={data} personalizedGuest={!after && (party || theme.slug==="svet" || theme.slug==="mayskaya-siren" || theme.slug==="golubaya-gortenziya" || theme.slug==="siniy-chas" || theme.slug==="limoni-amalfi") ? {
      id:"demo-couple", name:party ? "Аня" : "Анна", partnerName:party ? "Лёша" : "Илья", isCouple:true,
      salutation:state?.demo?.greeting ?? (party ? data.blockHeadings?.WELCOME : undefined) ?? "Дорогие Анна и Илья!", status:"PENDING", magicToken:"",
    } : null} />
  </>;
}
