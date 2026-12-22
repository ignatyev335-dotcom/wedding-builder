import { useLayoutEffect, useRef } from "react";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { RsvpQuestionnaire } from "@/features/constructor/ui/rsvp-questionnaire";
import { InteractiveYandexMap } from "@/features/constructor/ui/theme/guest-experience";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { toInvitation } from "@/invitations/adapt";
import { KadrInvitation } from "@/invitations/kadr/invitation";
import { events, photoCounts, type Art, type Layout } from "@/invitations/kadr/layout";
import { Poster } from "@/invitations/kadr/card";
import sheet from "@/invitations/kadr/kadr.module.css";
import { extendCoverArt } from "./paired-decor";
import { suggestPlacement } from "./suggest-placement";
import { layerTitle } from "./cover-layers";

const data = makeEditorialDemo(getEditorialTheme("eshche-kadr")!);
const base = toInvitation(data,coverSources(data),null,"Вы придёте?",false,true);
const afterParty = toInvitation(data,coverSources(data),null,"",true,true);
const extras = events.slice(4).map((icon,i) => ({
  icon, title:layerTitle("TIMELINE",icon), time:(20+Math.floor(i/2))+":"+(i%2?"30":"00"),
}));

export const sampleValues = {
  date:base.date, message:base.message, story:base.storyText ?? "", name:base.venue.name,
  address:base.venue.address, from:base.travel.from, wishes:base.wishes.text, coordinator:base.contact.name,
  thanks:afterParty.thanks?.text ?? "",
  times:[...base.schedule,...extras].map(item=>item.time),
  events:[...base.schedule,...extras].map(item=>item.title),
  questions:base.faq.map(item=>item.question), answers:base.faq.map(item=>item.answer),
};
export type Sample = typeof sampleValues;
export function WorkshopExample({ desktop, layout, names, count, welcome, after, allEvents, sample }: {
  desktop:boolean; sample:Sample;
  layout:Layout; names:[string,string]; count:number; welcome:boolean; after:boolean; allEvents:boolean;
}) {
  const d = after ? afterParty : base;
  const invitation = {
    ...d, date:sample.date || base.date, message:sample.message, storyText:sample.story || " ",
    venue:{...d.venue, name:sample.name, address:sample.address},
    travel:{...d.travel, from:sample.from}, wishes:{...d.wishes,text:sample.wishes},
    contact:{...d.contact,name:sample.coordinator}, thanks:d.thanks && {...d.thanks,text:sample.thanks},
    couple:names, signature:undefined, strip:base.strip?.slice(0,count),
    portrait:after ? base.strip?.[0] : undefined,
    schedule:(allEvents ? [...base.schedule,...extras] : base.schedule).map((item,i)=>({
      ...item,time:sample.times[i],title:sample.events[i],
    })),
    faq:base.faq.map((_,i)=>({question:sample.questions[i],answer:sample.answers[i]})),
    chapters:d.chapters.filter(id=>welcome || id!=="WELCOME"),
  };
  return <KadrInvitation invitation={invitation} layout={layout} demo prefix={desktop?"sample-desktop-":"sample-phone-"} exampleAlbum={base.gallery}
    reply={<RsvpQuestionnaire languageOverride="RU" isPublic={false} personalizedGuest={null} onComplete={()=>{}}
      fallbackErrorText="Ответ не отправлен."/>}
    map={<InteractiveYandexMap address={sample.address} language="RU" latitude={null} longitude={null}/>}/>;
}

// Mount only for the copy action. The measurements use the actual cover, fonts and container queries.
export function CoverSamples({layout,art,names,sample,welcome,done}:{
  layout:Layout; art:Art; names:[string,string]; sample:Sample; welcome:boolean; done:(value:Layout)=>void;
}) {
  const box=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const tick=requestAnimationFrame(()=>{
      if (!box.current) return;
      done(extendCoverArt(layout,art,(count,desktop,slot)=>{
        const host=box.current!.querySelector<HTMLElement>('[data-size="'+count+'-'+desktop+'"]');
        return suggestPlacement(host,"HERO",slot,desktop);
      }));
    });
    return ()=>cancelAnimationFrame(tick);
  },[layout,art,done]);
  return <div ref={box} inert style={{position:"fixed",inset:0,visibility:"hidden",overflow:"hidden",pointerEvents:"none"}}>
    {photoCounts.flatMap(n=>[false,true].map(desktop=>
      <div key={n+"-"+desktop} data-size={n+"-"+desktop} style={{width:desktop?1440:390}}>
        <article className={sheet.page} data-edition="kadr">
          <section className={sheet.hero} data-vowly-block="HERO" data-photo={n>0}>
            <Poster layout={layout} couple={names} date={sample.date || base.date} frames={base.strip?.slice(0,n) ?? []}/>
          </section>
          {welcome && <section data-vowly-block="WELCOME"/>}
        </article>
      </div>
    ))}
  </div>;
}
