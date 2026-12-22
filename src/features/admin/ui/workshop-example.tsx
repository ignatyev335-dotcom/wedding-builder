import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { RsvpQuestionnaire } from "@/features/constructor/ui/rsvp-questionnaire";
import { InteractiveYandexMap } from "@/features/constructor/ui/theme/guest-experience";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { toInvitation } from "@/invitations/adapt";
import { KadrInvitation } from "@/invitations/kadr/invitation";
import { events, type Layout } from "@/invitations/kadr/layout";
import { layerTitle } from "./cover-layers";

const data = makeEditorialDemo(getEditorialTheme("eshche-kadr")!);
const base = toInvitation(data,coverSources(data),null,"Вы придёте?",false,true);
const afterParty = toInvitation(data,coverSources(data),null,"",true,true);
const extras = events.slice(4).map((icon,i) => ({
  icon, title:layerTitle("TIMELINE",icon), time:(20+Math.floor(i/2))+":"+(i%2?"30":"00"),
}));

export function WorkshopExample({ layout, names, count, welcome, after, allEvents }: {
  layout:Layout; names:[string,string]; count:number; welcome:boolean; after:boolean; allEvents:boolean;
}) {
  const d = after ? afterParty : base;
  const invitation = {
    ...d, couple:names, signature:undefined, strip:base.strip?.slice(0,count),
    portrait:after ? base.strip?.[0] : undefined,
    schedule:allEvents ? [...base.schedule,...extras] : base.schedule,
    chapters:d.chapters.filter(id=>welcome || id!=="WELCOME"),
  };
  return <KadrInvitation invitation={invitation} layout={layout} demo prefix="sample-" exampleAlbum={base.gallery}
    reply={<RsvpQuestionnaire languageOverride="RU" isPublic={false} personalizedGuest={null} onComplete={()=>{}}
      fallbackErrorText="Ответ не отправлен."/>}
    map={<InteractiveYandexMap address={d.venue.address} language="RU" latitude={null} longitude={null}/>}/>;
}
