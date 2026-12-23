import { connection } from "next/server";
import { readWorkshop } from "@/features/admin/server/template-layout";
import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { showcase } from "@/features/onboarding/lib/demo-content";
import { editionForSlug } from "@/invitations/registry";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";

export async function DemoInvitation({theme,after=false}: {theme: EditorialTheme;after?:boolean}) {
  await connection();
  const state = (await readWorkshop(theme.slug).catch(()=>null))?.state;
  const layout = state?.releases[0]?.layout;
  const data = showcase(theme,state?.demo,after);
  if (theme.slug==="eshche-kadr") data.templateLayout=layout;
  else if (layout) data.templateLayouts = {[editionForSlug(theme.slug)]:layout};
  return <PublicInvitation initialData={data} personalizedGuest={!after && (theme.slug==="siniy-chas" || theme.slug==="limoni-amalfi") ? {
    id:"demo-couple", name:"Анна", partnerName:"Илья", isCouple:true,
    salutation:state?.demo?.greeting ?? "Дорогие Анна и Илья!", status:"PENDING", magicToken:"",
  } : null} />;
}
