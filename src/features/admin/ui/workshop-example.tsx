import { useLayoutEffect, useRef } from "react";
import type { WeddingBuilderData } from "@/entities/wedding/model";
import { demoGallery } from "@/features/onboarding/lib/demo-content";
import { DuetPresentation } from "@/features/constructor/ui/duet-presentation";
import { RsvpQuestionnaire } from "@/features/constructor/ui/rsvp-questionnaire";
import { attendanceDefaults } from "@/invitations/attendance";
import { events, type Art, type Layout } from "@/invitations/kadr/layout";
import { eventArt } from "@/invitations/program-art";
import { extendCoverArt } from "./paired-decor";
import { suggestPlacement } from "./suggest-placement";
import { layerTitle } from "./cover-layers";

export function schedule(data:WeddingBuilderData,all:boolean) {
  const list=data.timelineEvents.map(row=>({...row,icon:row.icon ?? eventArt(row.title)}));
  if (!all) return list;
  return list.concat(events.filter(id=>!list.some(row=>row.icon===id)).map((icon,i)=>({
    id:"extra-"+icon,icon,title:layerTitle("TIMELINE",icon),time:"21:"+String(i*5).padStart(2,"0"),
  })));
}
export function exampleValues(d:WeddingBuilderData) {
  const rows=schedule(d,true);
  return {
    date:d.weddingDate,message:d.invitationText,story:d.storyText ?? "",name:d.venueName,
    address:d.venueAddress,from:d.transferMeetingPoint,wishes:d.wishlistText,coordinator:d.coordinatorName,
    thanks:d.postWeddingThankYouText ?? "",times:rows.map(row=>row.time),events:rows.map(row=>row.title),
    questions:d.faqItems.map(row=>row.question),answers:d.faqItems.map(row=>row.answer),
  };
}
export type Sample = ReturnType<typeof exampleValues>;
export function WorkshopExample({data,desktop,layout,names,count,welcome,after,allEvents,sample,editing=true}:{
  data:WeddingBuilderData;desktop:boolean;sample:Sample;editing?:boolean;
  layout:Layout; names:[string,string]; count:number; welcome:boolean; after:boolean; allEvents:boolean;
}) {
  const value:WeddingBuilderData={
    ...data,partnerOneName:names[0],partnerTwoName:names[1],weddingDate:sample.date || data.weddingDate,
    invitationText:sample.message,storyText:sample.story,venueName:sample.name,venueAddress:sample.address,
    transferMeetingPoint:sample.from,wishlistText:sample.wishes,coordinatorName:sample.coordinator,
    postWeddingThankYouText:sample.thanks,postWeddingMode:after,templateLayout:layout,
    templateLayouts:{[data.photoComposer!.edition!]:layout},hiddenBlocks:welcome ? [] : ["WELCOME"],
    galleryPhotos:demoGallery(data.photoComposer?.edition,data.galleryPhotos,after),
    stripPhotos:data.stripPhotos?.slice(0,Math.max(0,count-1)),
    ...(!count && {coverPhoto:null,heroImageDesktop:null,heroImageMobile:null}),
    timelineEvents:schedule(data,allEvents).map((row,i)=>({...row,time:sample.times[i],title:sample.events[i]})),
    faqItems:data.faqItems.map((row,i)=>({...row,question:sample.questions[i],answer:sample.answers[i]})),
  };
  return <DuetPresentation data={value} after={after} editing={editing} prefix={desktop?"sample-desktop-":"sample-phone-"} question={attendanceDefaults(value.photoComposer?.edition)?.attendance ?? "Вы придёте?"}
    reply={<RsvpQuestionnaire languageOverride="RU" isPublic={false} personalizedGuest={null} onComplete={()=>{}}
      fallbackErrorText="Ответ не отправлен."/>}/>;
}

// Mount only for the copy action. The measurements use the actual cover, fonts and container queries.
export function CoverSamples({data,photoCounts,layout,art,names,sample,welcome,done}:{
  data:WeddingBuilderData; photoCounts:number[];
  layout:Layout; art:Art; names:[string,string]; sample:Sample; welcome:boolean; done:(value:Layout)=>void;
}) {
  const box=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const tick=requestAnimationFrame(()=>{
      if (!box.current) return;
      done(extendCoverArt(layout,art,(count,desktop,slot)=>{
        const host=box.current!.querySelector<HTMLElement>('[data-size="'+count+'-'+desktop+'"]');
        return suggestPlacement(host,"HERO",slot,desktop);
      },photoCounts));
    });
    return ()=>cancelAnimationFrame(tick);
  },[layout,art,done,photoCounts]);
  return <div ref={box} inert style={{position:"fixed",inset:0,visibility:"hidden",overflow:"hidden",pointerEvents:"none"}}>
    {photoCounts.flatMap(n=>[false,true].map(desktop=>
      <div key={n+"-"+desktop} data-size={n+"-"+desktop} style={{width:desktop?1440:390}}>
        <WorkshopExample {...{data,layout,names,sample,welcome,desktop}} count={n} after={false} allEvents={false}/>
      </div>
    ))}
  </div>;
}
