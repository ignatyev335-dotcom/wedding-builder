import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";

export function DemoInvitation({theme}: {theme: EditorialTheme}) {
  return <PublicInvitation initialData={makeEditorialDemo(theme)} personalizedGuest={["limoni-amalfi","krasny-uzor","zemlyanika"].includes(theme.slug) ? {
    id:"demo-couple", name:"Анна", partnerName:"Илья", isCouple:true,
    salutation:"Дорогие Анна и Илья!", status:"PENDING", magicToken:"",
  } : null} />;
}
