import { connection } from "next/server";
import { publishedLayout } from "@/features/admin/server/template-layout";
import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";

export async function DemoInvitation({theme}: {theme: EditorialTheme}) {
  const data = makeEditorialDemo(theme);
  if (theme.slug === "eshche-kadr") {
    await connection();
    data.templateLayout = await publishedLayout().catch(() => undefined);
  }
  return <PublicInvitation initialData={data} personalizedGuest={theme.slug==="limoni-amalfi" ? {
    id:"demo-couple", name:"Анна", partnerName:"Илья", isCouple:true,
    salutation:"Дорогие Анна и Илья!", status:"PENDING", magicToken:"",
  } : null} />;
}
